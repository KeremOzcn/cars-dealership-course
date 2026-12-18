from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path
from django.views.generic import TemplateView


def health(_request):
    return JsonResponse({"status": "ok"})


spa = TemplateView.as_view(template_name="index.html")
urlpatterns = [
    path("admin/", admin.site.urls),
    path("healthz", health),
    path("djangoapp/", include("djangoapp.urls")),
    path("about", TemplateView.as_view(template_name="About.html"), name="about"),
    path("contact", TemplateView.as_view(template_name="Contact.html"), name="contact"),
    path("", spa, name="home"),
    path("dealers", spa, name="dealers"),
    path("dealer/<int:dealer_id>", spa, name="dealer"),
    path("postreview/<int:dealer_id>", spa, name="post-review"),
    path("login", spa, name="login"),
    path("register", spa, name="register"),
]
