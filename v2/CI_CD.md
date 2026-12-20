# Sentinel V2 — CI/CD Architecture

## 1. Overview

Sentinel V2 uses an automated Continuous Integration and Continuous Deployment (CI/CD) pipeline built with GitHub Actions, Docker, GitHub Container Registry (GHCR), and Render.

The pipeline automates testing, model artifact retrieval, Docker image creation, image publishing, and application deployment.

### Technology Stack

| Component | Technology |
|---|---|
| CI/CD Automation | GitHub Actions |
| Backend | FastAPI |
| Frontend | React, TypeScript, Vite |
| Backend Testing | Pytest |
| Frontend Testing | Node.js Test Runner |
| Containerization | Docker |
| Container Registry | GitHub Container Registry |
| Hosting | Render |
| Model Artifact Storage | GitHub Releases |
| Artifact Integrity | SHA-256 |

## 2. Pipeline Architecture

The deployment pipeline follows this sequence:

1. Developer pushes changes to the `main` branch.
2. GitHub Actions checks out the repository.
3. The trained model artifact is downloaded from GitHub Releases.
4. SHA-256 checksum verification validates the model.
5. Backend dependencies are installed and backend tests execute.
6. Frontend dependencies are installed and frontend tests execute.
7. TypeScript checks and the production frontend build execute.
8. Docker Buildx builds the production image.
9. A Docker container starts for runtime verification.
10. Backend health and frontend availability are checked.
11. GitHub Actions authenticates with GHCR.
12. The Docker image is published to GHCR.
13. GitHub Actions triggers Render deployment through a Deploy Hook.
14. Render deploys the updated image.

## 3. Workflow Triggers

The workflow is defined in:

`.github/workflows/ci.yml`

It runs on:

- Pushes to `main`.
- Pull requests targeting `main`.

The Docker publishing and deployment job runs only after successful CI on a push to `main`.

Pull requests run validation but do not publish or deploy images.

## 4. Automated Testing

### Backend

- Python 3.11
- Dependencies from `v2/backend/requirements.txt`
- Pytest test suite

### Frontend

- Node.js 22
- Dependencies installed using `npm ci`
- Automated tests using Node.js built-in test runner
- TypeScript checks
- Vite production build

Any failed test prevents the pipeline from proceeding to Docker publishing.

## 5. Model Artifact Management

The trained Random Forest model is stored separately from ordinary Git commits.

Artifact location:

`v2/models/fraud_detector.pkl`

The official artifact is distributed through GitHub Releases.

Release tag:

`sentinel-model-v1`

GitHub Actions downloads:

- `fraud_detector.pkl`
- `fraud_detector.pkl.sha256`

The SHA-256 checksum is verified before the artifact is used in the Docker build.

This ensures artifact integrity without committing the model binary to the source repository.

## 6. Docker Build and Runtime Verification

Docker configuration:

- Dockerfile: `v2/Dockerfile`
- Docker context: `v2/`

The production image contains:

- FastAPI backend
- Production React frontend build
- Required Python dependencies
- Trained model artifact

Runtime security controls include:

- Non-root application user
- Read-only root filesystem
- Temporary filesystem for `/tmp`
- Dropped Linux capabilities
- `no-new-privileges` security option
- Docker health check

The CI pipeline verifies:

- Successful Docker image construction
- Container startup
- Backend health endpoint
- Frontend availability

## 7. Container Registry

The production Docker image is published to GitHub Container Registry.

Image:

`ghcr.io/sakshamyadav1000/sentinel`

The workflow generates image metadata and tags, including:

- `latest`
- Commit SHA-based tags
- Semantic version tags when applicable

The package is publicly accessible.

## 8. Deployment

### Hosting Platform

Render Web Service using the Free instance.

### Deployment Configuration

- Service: `sentinel-v2`
- Container image: `ghcr.io/sakshamyadav1000/sentinel:latest`
- Health endpoint: `/api/v1/health`
- Application port: dynamically configured through the `PORT` environment variable.

### Automated Deployment

GitHub Actions triggers deployment using a Render Deploy Hook.

The hook URL is stored as a GitHub Actions repository secret:

`RENDER_DEPLOY_HOOK`

The secret is injected into the deployment step as an environment variable and is not stored in the repository.

Render retrieves and deploys the updated container image.

## 9. Failure Handling

The pipeline uses job dependencies to prevent deployment after unsuccessful validation.

Verified failure scenarios:

### Automated Test Failure

An intentionally failing frontend test was introduced on a temporary branch.

Result:
- Frontend test execution failed.
- CI was marked unsuccessful.
- Docker publishing was skipped.
- Production remained unaffected.

### Docker Build Failure

An invalid Dockerfile instruction was introduced on a temporary branch.

Result:
- Docker Buildx rejected the Dockerfile.
- Image construction failed.
- Publishing was prevented.
- Production remained unaffected.

Both temporary test branches were removed after verification.

## 10. Security Measures

- Model binaries are excluded from ordinary Git commits.
- Environment files are excluded through `.gitignore`.
- Model integrity is verified using SHA-256.
- Deployment credentials are stored using GitHub Actions Secrets.
- Docker runs as a non-root user.
- Container filesystem is read-only.
- Linux capabilities are dropped.
- Docker runtime uses `no-new-privileges`.
- Public requests for the tested `.env` and model artifact paths return HTTP 404.

## 11. Production Verification

The deployed application was manually verified.

### Production URLs

**Frontend application:**

https://sentinel-v2-z9xz.onrender.com/app

**Backend health endpoint:**

https://sentinel-v2-z9xz.onrender.com/api/v1/health

**Backend root endpoint:**

https://sentinel-v2-z9xz.onrender.com/

### Verified Functionality

- Frontend availability
- Backend health
- Single transaction inference
- Batch CSV analysis
- Results and download functionality
- Automated deployment through Render Deploy Hook

## 12. Infrastructure Limitations

The application currently uses Render Free hosting.

Relevant limitations:

- Instances may spin down after inactivity.
- Initial requests after inactivity may experience cold starts.
- The filesystem is ephemeral.
- Temporary batch results are not durable across instance restarts.
- The deployment is intended for portfolio demonstration rather than production-critical workloads.

## 13. Conclusion

Sentinel V2 has an automated CI/CD pipeline covering source validation, testing, model artifact integrity, Docker image construction, container registry publishing, and deployment.

Both intentional test-failure and Docker-build-failure scenarios were verified to prevent unsuccessful builds from reaching production.