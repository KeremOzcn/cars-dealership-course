import json
import logging
from datetime import date

from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.forms import UserCreationForm
from django.contrib.auth.models import User
from django.core.exceptions import RequestDataTooBig, ValidationError
from django.core.validators import validate_email
from django.db import IntegrityError, transaction
from django.http import JsonResponse
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST

from .models import CarMake, CarModel
from .restapis import (
    ServiceUnavailable,
    analyze_review_sentiments,
    get_request,
    post_review,
)

logger = logging.getLogger(__name__)


def error(message, status):
    return JsonResponse({"status": status, "error": message}, status=status)


def unavailable(exc):
    logger.warning("Backend request did not complete: %s", exc)
    return error("A backend service is temporarily unavailable. Try again shortly.", 502)


def body_fields(request, *names):
    if request.content_type != "application/json":
        raise ValueError
    data = json.loads(request.body)
    if not isinstance(data, dict) or not all(isinstance(data.get(name), str) for name in names):
        raise ValueError
    return [data[name] for name in names]


def session_data(user):
    if not user.is_authenticated:
        return {"status": "Anonymous", "userName": None}
    return {
        "status": "Authenticated",
        "userName": user.username,
        "firstName": user.first_name,
        "lastName": user.last_name,
    }


@require_GET
@ensure_csrf_cookie
def session(request):
    return JsonResponse(session_data(request.user))


@require_POST
def login_user(request):
    try:
        username, password = body_fields(request, "userName", "password")
    except (ValueError, RequestDataTooBig):
        return error("Enter a username and password.", 400)
    user = authenticate(request, username=username.strip(), password=password)
    if user is None:
        return error("Username or password is incorrect.", 401)
    login(request, user)
    return JsonResponse(session_data(user))


@require_POST
def logout_request(request):
    logout(request)
    return JsonResponse({"status": "Logged out", "userName": None})


@require_POST
def registration(request):
    try:
        username, first, last, email, password = body_fields(
            request, "userName", "firstName", "lastName", "email", "password",
        )
        first, last, email = first.strip(), last.strip(), email.strip()
        if not (0 < len(first) <= 150 and 0 < len(last) <= 150 and len(email) <= 254):
            raise ValueError
        validate_email(email)
    except (ValueError, ValidationError, RequestDataTooBig):
        return error("Enter a valid name and email address.", 400)

    form = UserCreationForm({
        "username": username.strip(), "password1": password, "password2": password,
    })
    form.instance.first_name = first
    form.instance.last_name = last
    form.instance.email = User.objects.normalize_email(email)
    if not form.is_valid():
        messages = [message for errors in form.errors.values() for message in errors]
        return error(" ".join(messages), 400)
    try:
        with transaction.atomic():
            user = form.save()
    except IntegrityError:
        return error("That username is already registered.", 409)
    login(request, user)
    return JsonResponse(session_data(user), status=201)


@require_GET
def get_dealerships(request, state=None):
    parts = () if not state or state.casefold() == "all" else (state,)
    try:
        dealers = get_request("fetchDealers", *parts)
    except ServiceUnavailable as exc:
        return unavailable(exc)
    return JsonResponse({"status": 200, "dealers": dealers})


@require_GET
def get_dealer_details(request, dealer_id):
    try:
        dealer = get_request("fetchDealer", dealer_id)
    except ServiceUnavailable as exc:
        return unavailable(exc)
    if not dealer:
        return error("Dealership not found.", 404)
    return JsonResponse({"status": 200, "dealer": dealer})


@require_GET
def get_dealer_reviews(request, dealer_id):
    try:
        reviews = get_request("fetchReviews", "dealer", dealer_id)
    except ServiceUnavailable as exc:
        return unavailable(exc)
    for review in reviews:
        if not review.get("sentiment"):
            try:
                review["sentiment"] = analyze_review_sentiments(review["review"])
            except ServiceUnavailable as exc:
                logger.warning("Review sentiment temporarily unavailable: %s", exc)
                break
    return JsonResponse({"status": 200, "reviews": reviews})


@require_GET
def get_cars(request):
    models = CarModel.objects.select_related("make").order_by("make__name", "name", "year")
    return JsonResponse({
        "CarMakes": list(CarMake.objects.order_by("name").values("id", "name", "description")),
        "CarModels": [
            {
                "id": model.pk, "CarMake": model.make.name, "CarModel": model.name,
                "CarYear": model.year, "CarType": model.body_type,
            }
            for model in models
        ],
    })


@require_POST
def add_review(request):
    if not request.user.is_authenticated:
        return error("Sign in to post a review.", 401)
    try:
        review, model_id, purchased_on, dealership = body_fields(
            request, "review", "modelId", "purchase_date", "dealership",
        )
        model = CarModel.objects.select_related("make").get(pk=int(model_id))
        dealer_id = int(dealership)
        purchase_date = date.fromisoformat(purchased_on)
        if not 0 < len(review.strip()) <= 1500 or not 0 < dealer_id <= 2147483647:
            raise ValueError
        if purchase_date > date.today():
            raise ValueError
    except (ValueError, OverflowError, CarModel.DoesNotExist, RequestDataTooBig):
        return error("Choose a car, enter a valid purchase date, and write a review.", 400)
    try:
        if not get_request("fetchDealer", dealer_id):
            return error("Dealership not found.", 404)
        saved = post_review({
            "name": request.user.get_full_name() or request.user.username,
            "dealership": dealer_id,
            "review": review.strip(),
            "purchase": True,
            "purchase_date": purchase_date.isoformat(),
            "car_make": model.make.name,
            "car_model": model.name,
            "car_year": model.year,
            "sentiment": analyze_review_sentiments(review.strip()),
        })
    except ServiceUnavailable as exc:
        return unavailable(exc)
    return JsonResponse({"status": 200, "review": saved}, status=201)
