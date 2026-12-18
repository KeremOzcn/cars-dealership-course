# Cars Dealership

**Repository:** `cars-dealership-course`

Cars Dealership is an IBM Full Stack Application Development Capstone project. Browse dealers by state, see customer feedback, and register or sign in to post a review. The directory and reviews use the course's sample records.

React provides the browser interface. Django serves it, owns accounts and the car catalog in SQLite, and proxies the Express/MongoDB dealer API and the Flask/VADER sentiment service.

## Run locally

Use Docker with Compose. Generate an app secret before starting the stack.

```sh
export DJANGO_SECRET_KEY="$(python3 -c 'import secrets; print(secrets.token_urlsafe(48))')"
docker compose up --build --wait
```

Open [Cars Dealership](http://localhost:18080), then register an account to post a review. Set `WEB_PORT` if port 18080 is in use. The APIs bind to localhost on ports 13030 and 15050 by default. Docker volumes retain accounts and reviews after a restart. To create a local administrator, run `docker compose exec web python manage.py createsuperuser`.

## Deploy in Skills Network Labs

Build the Django and dealer images with the root and `server/database` Dockerfiles, then push them to the lab's container registry. Build the sentiment service from `server/djangoapp/microservices` and deploy it to Code Engine. Replace `WEB_IMAGE` and `DEALER_IMAGE` in [the Kubernetes manifest](deploy/kubernetes.yaml) with those registry references. Before applying it, create the `cars-2688-database` secret with `MONGO_PASSWORD` (use a random hex string) and `MONGO_URL` scoped to `mongodb://dealership:<password>@cars-2688-mongo:27017/dealershipsDB?authSource=admin`. Create the `cars-2688-config` secret with a separate `DEALER_API_TOKEN` and `DJANGO_SECRET_KEY`, `DJANGO_ALLOWED_HOSTS` (include `localhost` for the readiness probe), `DJANGO_CSRF_TRUSTED_ORIGINS`, `DJANGO_BEHIND_HTTPS_PROXY=1`, and the Code Engine `SENTIMENT_URL`. Open the web service using the lab's HTTPS application proxy.

The About Us team and contact information are fictional. Team portraits are generated for the course demo.
