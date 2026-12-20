# --------------------------------------------------
# Stage 1: Build React frontend
# --------------------------------------------------
FROM node:22-alpine AS frontend-builder

WORKDIR /frontend

COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ ./

ARG VITE_API_BASE_URL=/api/v1
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

RUN npm run build


# --------------------------------------------------
# Stage 2: Python backend
# --------------------------------------------------
FROM python:3.11-slim AS production

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    APP_ENV=production \
    DEBUG=false

WORKDIR /app

# Create a dedicated non-root application user.
RUN groupadd --system sentinel && \
    useradd --system --gid sentinel --home-dir /app sentinel

# Install production Python dependencies.
COPY backend/requirements.txt /app/backend/requirements.txt

RUN pip install --no-cache-dir \
    -r /app/backend/requirements.txt

# Copy backend application.
COPY --chown=sentinel:sentinel backend/ /app/backend/

# Copy the selected fraud detection model.
COPY --chown=sentinel:sentinel models/fraud_detector.pkl /app/models/fraud_detector.pkl

# Copy the compiled React frontend.
COPY --from=frontend-builder --chown=sentinel:sentinel \
    /frontend/dist/ /app/frontend/dist/

# Use the non-root application user.
USER sentinel

WORKDIR /app/backend

EXPOSE 8000

# Container health check.
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/', timeout=3)" || exit 1

CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]

INTENTIONAL_BUILD_FAILURE