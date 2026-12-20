# Sentinel --- Credit Card Fraud Detection

Sentinel is a web application for analysing credit-card transactions and
identifying transactions that may be fraudulent. The repository contains
two generations of the application:

-   **V1:** the original Flask application, using server-rendered HTML,
    CSS and Jinja templates.
-   **V2:** the modernised application, using a React + TypeScript
    frontend and a FastAPI backend, packaged with Docker and deployed
    through an automated GitHub Actions pipeline.

V2 preserves the existing trained fraud-detection model and its
inference behaviour. The main V2 engineering work focuses on application
architecture, user workflows, temporary batch processing,
containerisation, automated testing, deployment and operational
hardening---not on retraining or replacing the ML model.

> **Production application:** https://sentinel-v2-z9xz.onrender.com/app\
> **Production health endpoint:**
> https://sentinel-v2-z9xz.onrender.com/api/v1/health\
> **Repository:** https://github.com/SakshamYadav1000/Sentinel

------------------------------------------------------------------------

## Contents

-   [1. Project purpose](#1-project-purpose)
-   [2. What Sentinel does](#2-what-sentinel-does)
-   [3. V1 and V2](#3-v1-and-v2)
-   [4. V2 architecture](#4-v2-architecture)
-   [5. Technology stack](#5-technology-stack)
-   [6. Repository organisation](#6-repository-organisation)
-   [7. Machine-learning model](#7-machine-learning-model)
-   [8. Single-transaction analysis](#8-single-transaction-analysis)
-   [9. Batch CSV analysis](#9-batch-csv-analysis)
-   [10. Temporary-file lifecycle](#10-temporary-file-lifecycle)
-   [11. Frontend and backend
    communication](#11-frontend-and-backend-communication)
-   [12. Configuration and
    environment](#12-configuration-and-environment)
-   [13. Docker and container runtime](#13-docker-and-container-runtime)
-   [14. CI/CD pipeline](#14-cicd-pipeline)
-   [15. Model artifact delivery and
    integrity](#15-model-artifact-delivery-and-integrity)
-   [16. Production deployment](#16-production-deployment)
-   [17. Testing and verification](#17-testing-and-verification)
-   [18. Security measures](#18-security-measures)
-   [19. Known limitations](#19-known-limitations)
-   [20. Local development](#20-local-development)
-   [21. Troubleshooting and operational
    notes](#21-troubleshooting-and-operational-notes)
-   [22. Future improvements](#22-future-improvements)
-   [23. Interview explanation](#23-interview-explanation)
-   [24. Important project facts](#24-important-project-facts)

------------------------------------------------------------------------

## 1. Project purpose

Credit-card fraud is difficult to identify using simple fixed rules
because legitimate and fraudulent transactions can share similar
characteristics. A machine-learning classifier can learn patterns from
historical transaction data and use those patterns to estimate whether a
new transaction is fraudulent.

Sentinel provides a web interface around an existing trained
classification model. A user can analyse one transaction or submit a CSV
containing multiple transactions. The application runs inference and
presents the resulting analysis.

The project has two distinct engineering concerns:

1.  **The machine-learning component:** the trained model and the
    preprocessing/inference expectations associated with it.
2.  **The application and delivery component:** the web interface, API,
    file processing, packaging, testing, deployment and runtime
    operation.

The V2 update concentrated on the second concern. The existing model was
deliberately retained so that application modernisation would not also
introduce an unplanned change to model training or prediction behaviour.

## 2. What Sentinel does

Sentinel provides two primary analysis workflows.

### Single-transaction analysis

A user enters or submits the feature values for one transaction through
the application. The frontend sends the request to the backend. The
backend validates and processes the input, invokes the existing model
inference path and returns a result for display.

### Batch CSV analysis

A user uploads a CSV file containing multiple transactions. The backend
processes the uploaded data, applies the model to the transaction rows
and prepares an output containing the analysis results. The user can
review the results and download the generated output.

The batch workflow uses temporary server-side files. These files are not
intended to be permanent user records or a durable job history.

### What Sentinel is not

-   It is not a payment processor or a bank transaction gateway.
-   It does not itself block, reverse or authorise financial
    transactions.
-   It is not a continuously learning model.
-   V2 did not retrain the model or establish a new model-performance
    benchmark.
-   The current deployment is a portfolio/demo deployment, not a claim
    of bank-grade production infrastructure.

A prediction is a model output and should not be treated as a guaranteed
determination that a transaction is fraudulent.

## 3. V1 and V2

### V1 --- Original application

V1 was implemented with:

-   Python
-   Flask
-   HTML
-   CSS
-   Jinja templates
-   The existing fraud-detection model

The Flask application handled both the web interface and server-side
application routes. The recorded Flask routes include:

  Route                Purpose
  -------------------- -------------------------------------
  `/login`             Login page/flow
  `/upload_csv`        CSV upload and batch analysis flow
  `/download_result`   Download generated analysis results

The original project was kept in the repository rather than discarded
during the modernisation.

### V2 --- Modernised application

V2 separates the browser interface from the backend API:

  Layer                     V2 implementation
  ------------------------- ----------------------------------
  Frontend                  React + TypeScript
  Frontend build tooling    Vite
  Backend                   FastAPI
  Backend configuration     Pydantic Settings
  Automated backend tests   pytest
  HTTP testing support      httpx
  Frontend tests            Node.js test runner
  Containerisation          Docker
  CI/CD                     GitHub Actions
  Container registry        GitHub Container Registry (GHCR)
  Hosting                   Render

The V2 application is stored under `v2/`. This separation keeps the
original implementation available and makes the new application easier
to reason about independently.

### Why modernise the application?

The update establishes a clearer separation of responsibilities:

-   React manages the browser interface and interactive user experience.
-   FastAPI exposes the backend functionality through HTTP API routes.
-   The backend remains in Python, which is compatible with the existing
    Python-based ML inference stack.
-   Docker packages the application into a repeatable deployment unit.
-   GitHub Actions automates validation and delivery.

This is an architectural and operational modernisation. It should not be
described as a new fraud-detection model.

## 4. V2 architecture

At a high level, a user request follows this path:

``` text
                         USER
                           |
                           v
                    Browser / Client
                           |
                           v
              React + TypeScript Frontend
                    served at /app
                           |
                           | HTTP requests
                           | relative API path: /api/v1
                           v
                    FastAPI Backend
                           |
              +------------+-------------+
              |            |             |
              v            v             v
         Input handling  Model        Batch file
         and validation  inference    processing
              |            |             |
              +------------+-------------+
                           |
                           v
                   API response /
                 generated result file
                           |
                           v
                 Frontend displays result
```

The deployment path is separate from the application request path:

``` text
Developer pushes code to GitHub
              |
              v
       GitHub Actions
              |
              v
      Continuous Integration
       - backend tests
       - frontend tests
       - frontend build
       - Docker image build
       - container smoke checks
              |
         CI succeeds
              |
              v
       Publish Docker Image
              |
              v
             GHCR
              |
              v
       Render Deploy Hook
              |
              v
        Render deployment
              |
              v
        Live Sentinel V2
```

The backend also serves the built frontend in the deployed application.
The production frontend is available at `/app`, generated frontend
assets are served under `/assets`, and the favicon route is handled
conditionally.

The root URL `/` is a backend root route that returns JSON. It is
**not** the health-check route.

## 5. Technology stack

### Python

Python is used for the backend and ML integration. The backend CI
environment uses Python 3.11.

### FastAPI

FastAPI is the V2 backend framework. It provides the HTTP application
boundary between the browser and the Python application logic. The
backend is responsible for handling API requests, validating input,
coordinating inference and batch processing, and returning responses.

### Pydantic Settings

Pydantic Settings is used for centralised backend configuration.
Settings are represented as typed configuration and can be supplied
through environment variables. This avoids scattering configuration
reads throughout unrelated modules and allows the same application to be
configured differently in local, container and hosted environments.

### React and TypeScript

React provides the component-based frontend. TypeScript adds static
typing to the frontend code and helps catch certain classes of mistakes
before runtime.

### Vite

Vite is used to run the frontend development/build workflow. The
production build generates the static assets that are served by the
deployed application.

### pytest and httpx

pytest runs the backend automated tests. httpx is installed as
HTTP-client/test support for backend tests.

### Node.js test runner

The frontend test suite is run in the Node.js environment as part of CI.

### Docker

Docker packages the application and its runtime dependencies into an
image. CI builds and runs this image before it is published.

### GitHub Actions

GitHub Actions automates tests, frontend compilation, Docker
build/runtime checks, image publication and the deployment trigger.

### GHCR and Render

GHCR stores the built container image. Render runs the published image
as the hosted application.

## 6. Repository organisation

The important repository paths are:

``` text
Sentinel/
├── .github/
│   └── workflows/
│       └── ci.yml
├── models/
│   └── ...                         # Original/model-development area, if present
├── v1/
│   └── src/                        # Preserved Flask implementation
├── v2/
│   ├── backend/
│   │   └── app/
│   │       └── core/
│   │           └── config.py
│   ├── frontend/
│   ├── models/
│   │   └── fraud_detector.pkl      # Model supplied to V2 build
│   ├── Dockerfile
│   └── CI_CD.md
└── README.md
```

This is a conceptual map of the important project areas, not an
exhaustive listing of every source, test or configuration file. Consult
the repository for the current exact tree.

### Important files

  -----------------------------------------------------------------------
  Path                                Responsibility
  ----------------------------------- -----------------------------------
  `v1/`                               Preserved original Flask
                                      application

  `v2/backend/`                       V2 FastAPI backend

  `v2/frontend/`                      V2 React/TypeScript frontend

  `v2/models/fraud_detector.pkl`      Model artifact used by the V2 image
                                      build

  `v2/Dockerfile`                     Docker image definition

  `.github/workflows/ci.yml`          CI/CD workflow

  `v2/CI_CD.md`                       Detailed CI/CD workflow
                                      documentation
  -----------------------------------------------------------------------

## 7. Machine-learning model

### Model retained in V2

V2 uses the existing Random Forest fraud-detection model. The project
history records an earlier model optimisation/evaluation process with
these results:

  Metric        Recorded value
  ----------- ----------------
  ROC-AUC               0.9984
  PR-AUC                0.9220
  Precision               0.97
  Recall                  0.82

The recorded Optuna-selected Random Forest parameters were:

  Parameter               Value
  --------------------- -------
  `n_estimators`            118
  `max_depth`                11
  `min_samples_split`         2
  `min_samples_leaf`          5

These are historical project/model results. They are not a claim that V2
retrained the model or reran a complete evaluation. V2's purpose was to
preserve and integrate the existing model.

### Model artifact choice

The artifact selected for deployment is:

``` text
fraud_detector.pkl
```

It is approximately 1.2 MB. An unused `model.joblib` artifact of
approximately 48--51 MB was intentionally excluded from the V2
deployment.

The model artifact is not treated as an ordinary source-code file. It is
excluded from normal Git commits and retrieved through a controlled
build process.

### Why keep the model separate?

A model binary is a generated artefact, not source code. Separating it
from routine source commits:

-   avoids repeatedly storing a binary in normal code history;
-   gives the build process an explicit model version to retrieve;
-   makes model integrity verification possible;
-   keeps the deployment process deliberate.

### Model loading and trust

The backend loads the selected model artifact for inference. Python
pickle-based model files must only be loaded from a trusted source:
unpickling an untrusted file can execute arbitrary code. The release and
checksum process helps control which artifact is supplied, but a
checksum alone does not establish that a model is safe or accurate.

## 8. Single-transaction analysis

The single-analysis workflow is:

1.  The user opens the Sentinel frontend.
2.  The user supplies the required transaction feature values.
3.  The frontend sends the data to the backend API.
4.  The backend receives and validates the request.
5.  The backend passes the prepared input into the existing inference
    path.
6.  The model produces its prediction.
7.  The backend returns the result.
8.  The frontend presents the result to the user.

The production single-inference workflow was manually tested after
deployment and reported to be working.

The exact request schema and individual endpoint names should be taken
from the current backend source rather than inferred from this
high-level description.

## 9. Batch CSV analysis

Batch analysis allows multiple transactions to be evaluated in one
operation.

The workflow is:

1.  The user selects and uploads a CSV file.
2.  The frontend sends the file to the backend.
3.  The backend receives the upload and processes the transaction rows.
4.  The model performs inference for the batch.
5.  The backend prepares the output/results.
6.  The frontend displays the available results.
7.  The user downloads the generated result file.

The user manually verified the deployed CSV upload, batch result display
and download flow.

### Why batch processing needs lifecycle management

Unlike a single prediction, batch processing can create files on the
server. If those files are never removed, temporary storage can fill up.
Sentinel therefore uses a defined temporary-file retention policy.

## 10. Temporary-file lifecycle

The agreed V2 retention policy is:

-   Temporary batch result files are retained for **30 minutes after the
    last successful access**.
-   A cleanup process runs every **60 seconds**.
-   Cleanup also runs at application startup.
-   Expired result files are deleted.
-   Abandoned workspaces that no longer receive successful accesses are
    cleaned up.

The timer is based on the last successful access, not simply the
original upload time. A successful access refreshes the retention
window.

### Why this design?

It limits accumulation of temporary batch data and fits the current
application, which does not have a database or durable job-storage
layer.

### Important limitation

The temporary workspace is local to the running application instance. It
is not a shared distributed storage system. The current design is
constrained to a single worker/instance. Multiple workers or multiple
application instances would require shared storage or a different
job/result architecture to make file access and cleanup consistent.

## 11. Frontend and backend communication

The frontend uses the relative API base path:

``` text
/api/v1
```

This means the production frontend does not need to embed a separate
hard-coded API hostname. The browser sends requests to the same origin
that served the frontend.

The production route responsibilities include:

  Path               Purpose
  ------------------ ----------------------------
  `/app`             Frontend application
  `/assets/...`      Built frontend assets
  `/api/v1/...`      Versioned backend API
  `/api/v1/health`   Backend health check
  `/`                Backend root JSON response

### Why use a versioned API prefix?

A prefix such as `/api/v1` makes the API boundary explicit and gives the
application a path for future API evolution. A future incompatible API
revision could be introduced under a different version prefix rather
than silently changing the existing contract.

### Why serve the frontend from the backend container?

For this deployment, serving the built frontend and API from the same
deployed service simplifies the production origin and relative API
routing. A separate frontend hosting service could be introduced later
if the deployment architecture changes.

## 12. Configuration and environment

Backend configuration is managed centrally with Pydantic Settings and
environment variables.

The important principle is that configuration should be supplied by the
environment rather than hard-coded into application logic. This allows
the same codebase to run in different environments without editing
source code for each deployment.

The backend configuration code derives the project root from the
location of:

``` text
backend/app/core/config.py
```

using the appropriate parent-directory relationship. In the container,
the backend is copied under `/app/backend` and the model under
`/app/models`. Locally, the V2 project root is the `v2/` directory.

This path relationship is important because the backend must locate the
same model artifact in both local and container environments.

Sensitive deployment configuration is kept outside committed source
files. The Render Deploy Hook is stored as a GitHub Actions repository
secret named:

``` text
RENDER_DEPLOY_HOOK
```

Do not commit the hook URL or print it in logs. If a deployment hook is
exposed, regenerate it and update the repository secret.

## 13. Docker and container runtime

The V2 Dockerfile is:

``` text
v2/Dockerfile
```

The Docker build uses `v2/` as its build context. The image contains the
backend, required runtime dependencies, the selected model artifact
supplied during the controlled build, and the built frontend assets.

### Why Docker?

Docker provides a repeatable application packaging format. Rather than
relying on a manually configured host Python environment, the deployment
runs the image produced by the build pipeline.

CI builds the image and starts a container before the publishing job can
proceed. It checks the backend health endpoint and frontend
availability.

### Runtime hardening

The container was tested with these restrictions:

  -----------------------------------------------------------------------
  Control                             Purpose
  ----------------------------------- -----------------------------------
  Non-root user                       Avoid running the application as
                                      container root

  Read-only root filesystem           Reduce writable filesystem surface

  `/tmp` tmpfs                        Provide a dedicated temporary
                                      writable location

  `noexec` on temporary storage       Prevent executing binaries from
                                      that temporary mount

  `nosuid` on temporary storage       Ignore set-user-ID/set-group-ID
                                      bits on that mount

  `--cap-drop=ALL`                    Remove Linux capabilities from the
                                      container

  `no-new-privileges`                 Prevent processes from gaining
                                      additional privileges

  Health check                        Give Docker/CI a machine-readable
                                      health signal

  Restart policy                      Restart the container unless it is
                                      explicitly stopped
  -----------------------------------------------------------------------

The tested temporary mount used a bounded 512 MB tmpfs. The application
must write temporary files only to an allowed writable location when the
root filesystem is read-only.

### Dynamic hosting port

Render supplies a port through the `PORT` environment variable. The
container startup command supports this variable and falls back to port
8000 when it is not set:

``` text
${PORT:-8000}
```

The application binds to `0.0.0.0`, allowing traffic to reach the
process through the container network interface.

The Render logs showed Uvicorn listening on port `10000`, matching the
hosting environment's supplied port.

## 14. CI/CD pipeline

The GitHub Actions workflow is:

``` text
.github/workflows/ci.yml
```

It runs on:

-   pushes to `main`;
-   pull requests targeting `main`.

The workflow has two main jobs:

1.  **Continuous Integration**
2.  **Publish Docker Image**

The publishing job depends on the successful completion of CI and is
restricted to pushes to `main`.

### 14.1 Continuous Integration

The CI job performs the following work:

1.  Checks out the repository.
2.  Downloads the model artifact from the GitHub Release.
3.  Verifies the model checksum.
4.  Sets up Python 3.11.
5.  Sets up Node.js 22.
6.  Installs backend dependencies.
7.  Installs backend test dependencies, including pytest and httpx.
8.  Runs backend tests.
9.  Installs frontend dependencies with `npm ci`.
10. Runs frontend tests.
11. Builds the frontend using the Vite production build.
12. Sets up Docker Buildx.
13. Builds the Sentinel Docker image.
14. Starts a test container using the intended runtime restrictions.
15. Checks backend health.
16. Checks frontend availability.
17. Dumps container logs for diagnostics.
18. Cleans up the test container.

This checks more than whether the source code compiles. It verifies that
the built container can start and respond to the basic runtime checks.

### 14.2 Publish Docker Image

After CI succeeds, the publishing job:

1.  Checks out the repository.
2.  Downloads the model artifact.
3.  Verifies its checksum.
4.  Sets up Docker Buildx.
5.  Authenticates to GHCR using the GitHub Actions `GITHUB_TOKEN`.
6.  Extracts Docker image metadata and tags.
7.  Builds and pushes the image to GHCR.
8.  Calls the Render Deploy Hook using the `RENDER_DEPLOY_HOOK` secret.

The image is published to:

``` text
ghcr.io/sakshamyadav1000/sentinel
```

The workflow uses tags including `latest` and the commit SHA, along with
applicable semantic-version metadata.

### Why separate CI and publishing?

The separation prevents an unvalidated image from being published as the
deployment candidate. Pull requests can run validation without
triggering the production publishing path. A push to `main` can publish
and trigger deployment only after the CI dependency succeeds.

### What happens when CI fails?

The publishing job depends on CI. If tests, the frontend build, Docker
build or runtime checks fail, CI fails and the publishing/deployment job
is skipped.

## 15. Model artifact delivery and integrity

The selected model is distributed through a GitHub Release rather than
committed as a routine source file.

Release details:

``` text
Tag: sentinel-model-v1
Release title: Sentinel V2 Model Artifact v1
Assets:
  - fraud_detector.pkl
  - fraud_detector.pkl.sha256
```

Recorded SHA-256 digest:

``` text
8855c6be5f0a18d3fd386132e37f2f178bda95d3a172db7d63c0ef7494fb1e7c
```

The workflow downloads the model and verifies the checksum before
building the Docker image.

### What SHA-256 verification proves

It checks that the downloaded bytes match the expected digest. If the
file is corrupted or differs from the expected artifact, the
verification step fails.

It does **not** prove:

-   that the model is accurate;
-   that the model is unbiased;
-   that the artifact is safe to load;
-   that the model was trained correctly.

It is an integrity check, not a model-quality evaluation or a digital
signature backed by an independent trust system.

## 16. Production deployment

The production service is hosted on Render.

  Item                 Configuration
  -------------------- --------------------------------------------
  Service              `sentinel-v2`
  Hosting              Render Free
  Container image      `ghcr.io/sakshamyadav1000/sentinel:latest`
  Health-check path    `/api/v1/health`
  Deployment trigger   GitHub Actions Render Deploy Hook

### Production URLs

-   **Frontend application:** https://sentinel-v2-z9xz.onrender.com/app
-   **Backend health:**
    https://sentinel-v2-z9xz.onrender.com/api/v1/health
-   **Backend root:** https://sentinel-v2-z9xz.onrender.com/

The root URL returns a backend JSON response. Use `/api/v1/health` for
the health check.

### Deployment lifecycle

When code is pushed to `main`:

1.  GitHub Actions starts the CI job.
2.  The application tests and build checks run.
3.  Docker builds the image.
4.  CI starts the image and verifies health/frontend availability.
5.  If CI passes, the publish job pushes the image to GHCR.
6.  The workflow calls the Render Deploy Hook.
7.  Render deploys the published image.
8.  The health endpoint can be used to verify service health.

The successful deployment-hook step was observed in the final successful
workflow run, and Render Events showed the deployment becoming Live.

### Render Free operational constraints

The deployment uses the free hosting tier. The recorded constraints
include:

-   the service may sleep after around 15 minutes of inactivity;
-   a cold start may take around a minute;
-   monthly free usage is limited;
-   CPU and memory are shared/limited (approximately 512 MB RAM);
-   the filesystem is ephemeral.

These limitations matter when explaining production behaviour. A
sleeping service can be slow on the first request after inactivity.
Temporary local files should not be treated as durable storage.

## 17. Testing and verification

The project was checked at multiple levels.

### Automated application checks

The final successful CI run passed:

-   backend tests;
-   frontend tests;
-   frontend production build;
-   Docker image build;
-   container startup;
-   backend health check;
-   frontend availability check.

### Production checks

The deployed health endpoint returned:

``` json
{
  "success": true,
  "data": {
    "status": "healthy"
  },
  "error": null
}
```

The user manually verified the main production workflows:

-   frontend availability;
-   backend health;
-   single-transaction inference;
-   batch CSV upload;
-   batch result display;
-   result download.

### Failure-handling tests

Two temporary branches were used to verify that failures stop the
pipeline. Neither test change was merged into `main`; both temporary
branches were cleaned up.

#### Deliberately failing frontend test

A temporary test asserted that `1` equals `2`. The frontend test job
failed with a non-zero exit code. The publishing job was skipped.

This verified that a test failure prevents the pipeline from reaching
image publication and deployment.

#### Deliberately invalid Dockerfile instruction

A temporary invalid Dockerfile instruction was added:

``` dockerfile
INTENTIONAL_BUILD_FAILURE
```

Docker Buildx rejected the Dockerfile and the build failed. The
publishing/deployment path did not proceed.

This verified that a Docker build failure blocks the downstream delivery
job.

A diagnostic step also attempted to inspect a container that did not
exist because the Dockerfile failed before container startup. That
secondary diagnostic message was not the cause of the failure; the
Docker build itself correctly failed.

### Security exposure checks

The following targeted checks were performed:

-   checked Git-tracked files for common secret/model patterns;
-   confirmed the V2 model artifact was ignored by Git;
-   checked that the public `/.env` path returned HTTP 404;
-   checked that the public model path returned HTTP 404.

These checks are useful evidence but do not constitute a full security
audit or penetration test.

## 18. Security measures

The V2 delivery includes several security-conscious measures.

### Secret management

The Render Deploy Hook is stored in GitHub Actions repository secrets
and referenced through an environment variable. It is not supposed to be
stored in source control.

### Model artifact control

The selected model is downloaded from a versioned release and checked
using SHA-256 before image construction. The unused large model artifact
is excluded from deployment.

### Container privilege reduction

The runtime uses a non-root user, a read-only root filesystem, a
constrained temporary filesystem, dropped Linux capabilities and
no-new-privileges.

### Health checks

A dedicated health endpoint provides a stable signal for CI and the
hosting platform.

### Scope of the security claim

These are implemented controls and targeted checks. Do not claim that
Sentinel has undergone a complete penetration test, formal threat
assessment, compliance audit or comprehensive vulnerability assessment
unless those activities are performed separately.

## 19. Known limitations

The current implementation has deliberate scope boundaries.

1.  **No database:** Sentinel does not provide durable user, job or
    result persistence in this version.
2.  **Temporary batch files:** Batch outputs are stored temporarily and
    cleaned up according to the retention policy.
3.  **Single-instance assumption:** Local temporary storage is not
    shared between multiple instances.
4.  **No horizontal coordination:** Multiple workers/instances would
    require shared storage and coordinated job/cleanup behaviour.
5.  **Free hosting constraints:** Render Free can sleep and has limited
    resources and ephemeral storage.
6.  **Existing model retained:** V2 did not retrain or independently
    benchmark a new model.
7.  **No recorded load-test evidence:** Do not make throughput or
    concurrency claims without running and documenting load tests.
8.  **Security review scope:** Targeted checks were performed, not a
    complete security audit.
9.  **Action runtime warning:** The final workflow passed but emitted a
    GitHub Actions warning that some pinned action versions target
    Node.js 20 and are being forced to run on Node.js 24. Updating those
    action versions is a maintenance task.

## 20. Local development

The repository's V2 layout is:

``` text
v2/backend/
v2/frontend/
v2/Dockerfile
v2/models/
```

The exact commands and required environment variables should be checked
against the current project files and dependency manifests before
running them. The general development sequence is:

1.  Clone the repository.
2.  Enter the repository directory.
3.  Install backend dependencies in a Python virtual environment.
4.  Make the selected model artifact available through the documented
    release/build process.
5.  Configure required environment variables.
6.  Start the FastAPI backend using the project's configured development
    command.
7.  Install frontend dependencies from `v2/frontend/`.
8.  Start the Vite development server using the frontend package
    scripts.
9.  Run backend and frontend tests.
10. Build and test the Docker image using `v2/` as the build context.

Example repository setup:

``` bash
git clone https://github.com/SakshamYadav1000/Sentinel.git
cd Sentinel
```

For exact commands, inspect:

-   the backend dependency manifest;
-   the frontend `package.json`;
-   the backend application entry point;
-   `v2/Dockerfile`;
-   `.github/workflows/ci.yml`;
-   `v2/CI_CD.md`.

This README intentionally does not invent development commands,
environment variable names or API request schemas that should be copied
from the actual source files.

## 21. Troubleshooting and operational notes

### The production application is slow on the first request

The Render Free service may have gone to sleep after inactivity. A cold
start can take time. Check the service status and logs before treating
the delay as an application defect.

### The health check fails

Check the dedicated endpoint:

``` text
/api/v1/health
```

Do not use `/` as a substitute. The root route is not the configured
health route.

### The frontend loads but API requests fail

Check that the frontend is using the relative `/api/v1` base path, that
the backend is healthy, and that the deployed image contains the
expected frontend build and backend application.

### The model cannot be loaded

Check that the build retrieved the intended `fraud_detector.pkl`
artifact, that the checksum verification passed, and that the container
path matches the backend's configured model path. Do not replace the
artifact with the unused `model.joblib` file.

### The batch result is no longer available

Temporary results expire 30 minutes after the last successful access.
The application is not designed as permanent file storage.

### A workflow fails before publishing

Inspect the failed CI step. Publishing depends on successful CI. A
backend test failure, frontend test/build failure, Docker build failure
or container smoke-check failure should prevent the publishing job from
running.

### The deployment does not update

Check the GitHub Actions publish job, the GHCR image push, the Render
Deploy Hook step and the Render Events/logs. Do not expose the
deploy-hook URL while debugging.

## 22. Future improvements

Potential next steps, depending on product requirements:

-   Update deprecated GitHub Actions versions to current supported
    releases.
-   Add a database or durable object storage if users need persistent
    analysis history.
-   Use shared storage and a job queue if batch processing must scale
    across workers or instances.
-   Add load and performance tests before making capacity claims.
-   Add broader dependency, container and application security scanning.
-   Add structured application logging, metrics and alerting.
-   Add request size limits and explicit CSV validation/error reporting
    if not already covered by the current implementation.
-   Add model version metadata and a documented model promotion/rollback
    process.
-   Add a more scalable hosting tier if availability and response-time
    requirements increase.

These are possible improvements, not features claimed to be present in
the current release.

## 23. Interview explanation

### 30-second explanation

> Sentinel is a credit-card fraud detection web application. I
> modernised the original Flask application into a React and TypeScript
> frontend with a FastAPI backend while reusing the existing trained
> Random Forest model. It supports single-transaction inference and
> batch CSV analysis with downloadable results. I containerised the
> application with Docker and built a GitHub Actions pipeline that tests
> the application, builds and verifies the container, publishes the
> image to GHCR and triggers deployment to Render.

### Two-minute explanation

> The original Sentinel application used Flask with server-rendered
> templates. In V2, I separated the frontend and backend. The frontend
> uses React and TypeScript, while the backend uses FastAPI and remains
> in Python so it can integrate with the existing ML inference code.
>
> I kept the existing Random Forest model and its inference behaviour
> unchanged. The V2 scope was application architecture and deployment
> rather than model retraining. The application supports both
> single-transaction inference and batch CSV analysis. Batch outputs are
> temporary: they expire 30 minutes after the last successful access,
> and cleanup runs periodically and at startup.
>
> I packaged the application with Docker and hardened the runtime by
> using a non-root user, a read-only root filesystem, a restricted
> temporary filesystem, dropped Linux capabilities and
> no-new-privileges. The model is distributed through a versioned GitHub
> Release and its SHA-256 checksum is verified before the Docker image
> is built.
>
> GitHub Actions runs backend and frontend tests, builds the frontend,
> builds the Docker image, starts a container and checks backend health
> and frontend availability. Only after CI passes does the workflow
> publish the image to GHCR and call the Render Deploy Hook. I also
> tested failure handling by introducing a deliberately failing frontend
> test and an invalid Dockerfile instruction; both failures blocked the
> downstream publishing path. Finally, I verified the production health
> endpoint and manually tested the single and batch workflows.

### Be prepared to explain these engineering choices

-   Why keep the original Flask version?
-   Why use React and TypeScript for the frontend?
-   Why use FastAPI for the backend?
-   Why retain the existing model rather than retrain it?
-   Why distribute the model through a GitHub Release?
-   What does SHA-256 verification establish, and what does it not
    establish?
-   Why use Docker?
-   What does a read-only root filesystem change?
-   Why drop Linux capabilities?
-   Why is `/api/v1/health` separate from `/`?
-   Why use relative API paths?
-   Why do batch files expire after inactivity?
-   Why is the current batch implementation not ready for multi-instance
    scaling?
-   How does GitHub Actions prevent a failed build from being deployed?
-   What exactly did the intentional failure tests prove?
-   What are the limitations of the Render Free deployment?

## 24. Important project facts

  --------------------------------------------------------------------------------------------------------
  Item                                Value
  ----------------------------------- --------------------------------------------------------------------
  Project                             Sentinel

  Domain                              Credit-card fraud detection

  Original application                Flask + HTML/CSS/Jinja

  V2 frontend                         React + TypeScript

  V2 backend                          FastAPI

  Frontend build                      Vite

  Backend runtime in CI               Python 3.11

  Frontend runtime in CI              Node.js 22

  Model                               Existing Random Forest classifier

  Model artifact                      `fraud_detector.pkl`

  Model release tag                   `sentinel-model-v1`

  Model checksum                      `8855c6be5f0a18d3fd386132e37f2f178bda95d3a172db7d63c0ef7494fb1e7c`

  Docker image                        `ghcr.io/sakshamyadav1000/sentinel`

  Hosting                             Render Free

  Render service                      `sentinel-v2`

  Frontend route                      `/app`

  Health route                        `/api/v1/health`

  API base path                       `/api/v1`

  Batch result retention              30 minutes after last successful access

  Cleanup cadence                     Every 60 seconds and at startup

  CI workflow                         `.github/workflows/ci.yml`

  CI/CD documentation                 `v2/CI_CD.md`

  Final documentation commit          `b5d5607`

  Final successful workflow run       `50647389125`
  --------------------------------------------------------------------------------------------------------

------------------------------------------------------------------------

## Additional documentation

For the detailed implementation and delivery workflow, see:

-   [`v2/CI_CD.md`](v2/CI_CD.md) --- CI/CD architecture, workflow
    triggers, testing, Docker, publishing, deployment and failure
    handling.
-   [GitHub repository](https://github.com/SakshamYadav1000/Sentinel)
    --- source code and current implementation.

## Project status

Sentinel V2 has been built, tested, containerised, published and
deployed. The final recorded GitHub Actions run completed successfully,
including the Docker image publishing and Render deployment-trigger
steps. The production health endpoint and the primary single-transaction
and batch-analysis workflows were manually verified.

**Sentinel V2 is complete within the scope and limitations described
above.**
