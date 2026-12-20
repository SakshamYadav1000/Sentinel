import asyncio
import logging
from contextlib import asynccontextmanager, suppress
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles

from app.api.health import router as health_router
from app.api.batch import router as batch_router
from app.api.results import router as results_router
from app.api.single import router as single_router
from app.api.sample import router as sample_router

from app.core.config import settings
from app.ml.model_service import load_model
from app.services.result_storage import result_storage

logger = logging.getLogger(__name__)

PROJECT_ROOT = Path(__file__).resolve().parents[2]
FRONTEND_DIST_DIR = PROJECT_ROOT / "frontend" / "dist"
FRONTEND_ASSETS_DIR = FRONTEND_DIST_DIR / "assets"
FRONTEND_INDEX_FILE = FRONTEND_DIST_DIR / "index.html"
FRONTEND_FAVICON_FILE = FRONTEND_DIST_DIR / "favicon.svg"


async def cleanup_loop() -> None:
    """Periodically remove expired result workspaces."""
    while True:
        await asyncio.sleep(settings.cleanup_interval_seconds)
        try:
            deleted_count = await asyncio.to_thread(
                result_storage.cleanup_expired
            )
            if deleted_count:
                logger.info(
                    "Temporary result cleanup removed %s workspace(s).",
                    deleted_count,
                )
        except Exception:
            logger.exception("Temporary result cleanup failed.")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Load the existing model once during application startup.
    app.state.model = load_model(settings.model_path)

    # Remove expired workspaces left by previous application runs.
    await asyncio.to_thread(result_storage.cleanup_expired)

    # Start periodic cleanup.
    cleanup_task = asyncio.create_task(cleanup_loop())

    try:
        yield
    finally:
        cleanup_task.cancel()
        with suppress(asyncio.CancelledError):
            await cleanup_task

        app.state.model = None


app = FastAPI(
    title=settings.app_name,
    description="Credit Card Fraud Detection Application",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)


# Allow the local Vite development server to communicate with FastAPI.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Accept"],
)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    request: Request,
    exc: RequestValidationError,
):
    errors = [
        {
            "location": error["loc"],
            "message": error["msg"],
            "type": error["type"],
        }
        for error in exc.errors()
    ]

    return JSONResponse(
        status_code=422,
        content={
            "success": False,
            "data": None,
            "error": {
                "message": "Request validation failed.",
                "details": errors,
            },
        },
    )


app.include_router(
    health_router,
    prefix=settings.api_v1_prefix,
    tags=["Health"],
)

app.include_router(
    batch_router,
    prefix=settings.api_v1_prefix,
    tags=["Batch Analysis"],
)

app.include_router(
    results_router,
    prefix=settings.api_v1_prefix,
    tags=["Results"],
)

app.include_router(
    single_router,
    prefix=settings.api_v1_prefix,
    tags=["Single Analysis"],
)

app.include_router(
    sample_router,
    prefix=settings.api_v1_prefix,
    tags=["Sample Data"],
)


# Serve the compiled React frontend without changing the existing API routes.
if FRONTEND_ASSETS_DIR.is_dir():
    app.mount(
        "/assets",
        StaticFiles(directory=FRONTEND_ASSETS_DIR),
        name="frontend-assets",
    )


@app.get("/app", include_in_schema=False)
def frontend():
    if not FRONTEND_INDEX_FILE.is_file():
        raise HTTPException(
            status_code=503,
            detail="Frontend build is not available.",
        )

    return FileResponse(FRONTEND_INDEX_FILE)


@app.get("/app/", include_in_schema=False)
def frontend_slash():
    return RedirectResponse(url="/app", status_code=307)


if FRONTEND_FAVICON_FILE.is_file():

    @app.get("/favicon.svg", include_in_schema=False)
    def frontend_favicon():
        return FileResponse(FRONTEND_FAVICON_FILE)


@app.get("/")
def root():
    return {
        "success": True,
        "data": {
            "application": settings.app_name,
            "message": "Sentinel API is running.",
            "documentation": "/docs",
        },
        "error": None,
    }