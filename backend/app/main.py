"""AtmosAI: AI-Powered Multilingual Weather Forecasting and Alert Assistant
Shared Python FastAPI Backend Service
SIH Problem Statement ID: SIH26068
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from backend.app.ai.base import redact_secrets
from backend.app.api.v1.router import api_router
from backend.app.config import settings
from backend.app.schemas.common import APIResponse
from backend.app.utils.exceptions import AtmosAIException
from backend.app.utils.logger import logger
from backend.app.utils.rate_limiter import SlidingWindowRateLimiter

rate_limiter = SlidingWindowRateLimiter(max_requests=settings.RATE_LIMIT_PER_MINUTE, window_seconds=60)


def sanitize_error_text(text: str) -> str:
    """Redact potential API credentials from error strings before returning or logging."""
    return redact_secrets(text)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info(f"Starting {settings.APP_NAME} v{settings.VERSION} [{settings.APP_ENV}]")
    logger.info(f"Primary Meteorological Provider: {settings.normalized_weather_provider}")
    logger.info(f"AI Assistant Provider: {settings.AI_PROVIDER}")
    logger.info(f"Supported Languages: {', '.join(settings.SUPPORTED_LANGUAGES)}")
    yield
    logger.info(f"Shutting down {settings.APP_NAME}")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.VERSION,
    description=(
        "Shared high-performance backend serving the AtmosAI responsive web application "
        "and native Android mobile application. Delivers verified real-time weather observations, "
        "hourly and multi-day forecasts, severe weather alerts, and context-grounded multilingual "
        "conversational AI assistance in English, Hindi, and Marathi."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan,
)

# CORS Middleware Configuration (strict origin whitelisting; no wildcard + credentials)
_allowed_origins = settings.cors_origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_credentials=bool(_allowed_origins),
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "Accept", "Accept-Language"],
)


@app.middleware("http")
async def security_and_rate_limit_middleware(request: Request, call_next):
    # Exempt root & health probes from rate limiting
    if request.url.path not in ("/", "/api/v1/health"):
        client_host = request.client.host if request.client else "unknown"
        allowed, retry_after = rate_limiter.check(client_host)
        if not allowed:
            return JSONResponse(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                headers={"Retry-After": str(retry_after)},
                content=APIResponse(
                    success=False,
                    message="Too many requests. Please slow down and try again shortly.",
                    error="Rate limit exceeded",
                    data=None,
                ).model_dump(),
            )

    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "geolocation=(self), microphone=(self)"
    if not settings.DEBUG:
        response.headers["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains; preload"
    return response


# Exception Handlers
@app.exception_handler(AtmosAIException)
async def atmosai_exception_handler(request: Request, exc: AtmosAIException):
    safe_msg = sanitize_error_text(exc.message)
    safe_detail = sanitize_error_text(str(exc.detail)) if exc.detail else safe_msg
    logger.warning(f"Domain Exception on {request.url.path}: {safe_msg} (status: {exc.status_code})")
    return JSONResponse(
        status_code=exc.status_code,
        content=APIResponse(
            success=False,
            message=safe_msg,
            error=safe_detail,
            data=None,
        ).model_dump(),
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    errors = exc.errors()
    error_msg = "; ".join([f"{'.'.join(str(loc) for loc in err['loc'])}: {err['msg']}" for err in errors])
    logger.warning(f"Validation error on {request.url.path}: {error_msg}")
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
        content=APIResponse(
            success=False,
            message="Request validation failed. Please check query or body parameters.",
            error=error_msg,
            data=None,
        ).model_dump(),
    )


@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    safe_detail = sanitize_error_text(str(exc.detail))
    return JSONResponse(
        status_code=exc.status_code,
        content=APIResponse(
            success=False,
            message=safe_detail,
            error=safe_detail,
            data=None,
        ).model_dump(),
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception on {request.url.path}: {sanitize_error_text(str(exc))}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content=APIResponse(
            success=False,
            message="An internal server error occurred.",
            error="Internal Server Error",
            data=None,
        ).model_dump(),
    )


# Attach v1 API Router
app.include_router(api_router, prefix="/api/v1")


@app.get("/", include_in_schema=False)
async def root():
    return {
        "name": settings.APP_NAME,
        "version": settings.VERSION,
        "status": "online",
        "documentation": "/docs",
        "health": "/api/v1/health",
    }
