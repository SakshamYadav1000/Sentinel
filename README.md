# Sentinel

Sentinel is a credit card fraud detection project that uses machine learning to identify potentially fraudulent transactions.

The project contains two implementations, representing different stages of development.

## Versions

### V1 — Flask Application

The original implementation, built using Flask, HTML, CSS and Scikit-learn.

[View V1 Documentation](v1/README.md)

### V2 — FastAPI + React

A redesigned application with a FastAPI backend, React frontend and Docker-based deployment.

[View V2 Documentation](v2/README.md)

## Machine Learning

The project uses a trained Random Forest classifier for fraud detection.

Original model evaluation:

- ROC-AUC: 0.9984
- PR-AUC: 0.9220
- Precision: 0.97
- Recall: 0.82

V2 reuses the existing trained model without retraining or changing its ML architecture.

## Technology Stack

| Component | Technology |
|---|---|
| Backend (V1) | Flask |
| Backend (V2) | FastAPI |
| Frontend (V1) | HTML, CSS, Jinja |
| Frontend (V2) | React, TypeScript |
| Machine Learning | Scikit-learn |
| Data Processing | NumPy, Pandas |
| Deployment | Docker |

## Repository Structure

```text
Sentinel/
├── v1/
│   ├── src/
│   ├── data/
│   ├── notebooks/
│   ├── reports/
│   ├── requirements.txt
│   └── README.md
│
├── v2/
│   ├── backend/
│   ├── frontend/
│   ├── models/
│   ├── Dockerfile
│   └── README.md
│
└── README.md
