cat > v2/README.md <<'EOF'
# Sentinel V2

Sentinel V2 is a redesigned credit card fraud detection application built with FastAPI and React.

## Architecture

- **Backend:** FastAPI
- **Frontend:** React, TypeScript and Vite
- **Machine Learning:** Scikit-learn
- **Data Processing:** NumPy and Pandas
- **Deployment:** Docker

## Features

- Single transaction fraud analysis.
- Batch CSV transaction analysis.
- Fraud probability and risk classification.
- Results dashboard.
- Downloadable analysis results.
- Temporary batch result storage with automatic cleanup.
- REST API with health monitoring.

## Project Structure

```text
v2/
├── backend/
│   ├── app/
│   ├── tests/
│   └── requirements.txt
├── frontend/
├── models/
│   └── fraud_detector.pkl
├── Dockerfile
└── .dockerignore
