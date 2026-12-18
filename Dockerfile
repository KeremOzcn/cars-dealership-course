FROM node:22-alpine AS frontend
WORKDIR /frontend
COPY server/frontend/package*.json ./
RUN npm ci
COPY server/frontend/public ./public
COPY server/frontend/src ./src
RUN CI=true npm run build

FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 DJANGO_DB_PATH=/data/db.sqlite3
WORKDIR /app
COPY server/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY server/manage.py .
COPY server/djangoproj djangoproj
COPY server/djangoapp djangoapp
COPY server/database/data/car_records.json database/data/car_records.json
COPY server/frontend/static frontend/static
COPY --from=frontend /frontend/build frontend/build
COPY server/start.sh /usr/local/bin/start-dealership
RUN mkdir /data && chown -R 65532:65532 /data /app && chmod +x /usr/local/bin/start-dealership
USER 65532
EXPOSE 8000
CMD ["start-dealership"]
