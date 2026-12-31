"""FastAPI application entry point for Khetrakshak AI crop disease inference."""

from __future__ import annotations

import hmac
import logging
from contextlib import asynccontextmanager
from typing import Optional

from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, UploadFile, status
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import SUPPORTED_CROPS, load_settings
from app.model_loader import ModelNotLoadedError, ModelRegistry
from app.prediction import build_prediction_response, normalize_crop_name
from app.preprocessing import InvalidImageError, decode_and_preprocess
from app.schemas import HealthResponse, PredictResponse

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
logger = logging.getLogger("khetrakshak.ml.api")


def create_app() -> FastAPI:
    settings = load_settings()
    registry = ModelRegistry(settings)

    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        registry.load()
        yield

    app = FastAPI(
        title="Khetrakshak AI — ML Disease Inference Service",
        description=(
            "Dedicated MobileNetV2 crop disease classification microservice supporting "
            "Tomato, Potato, and Apple leaves trained on verified PlantVillage class labels."
        ),
        version="1.0.0",
        lifespan=lifespan,
    )

    if settings.allowed_origins:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=list(settings.allowed_origins),
            allow_methods=["GET", "POST"],
            allow_headers=["Authorization", "Content-Type"],
        )

    app.state.settings = settings
    app.state.registry = registry

    def verify_api_key(authorization: Optional[str] = Header(default=None)) -> None:
        if not settings.api_key:
            return
        if not authorization or not authorization.startswith("Bearer "):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={"success": False, "code": "UNAUTHORIZED", "error": "Missing bearer token."},
            )
        provided = authorization[7:].strip()
        if not hmac.compare_digest(provided.encode("utf-8"), settings.api_key.encode("utf-8")):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={"success": False, "code": "UNAUTHORIZED", "error": "Invalid bearer token."},
            )

    @app.get("/health", response_model=HealthResponse)
    def health() -> HealthResponse:
        ready = registry.is_ready
        return HealthResponse(
            status="ready" if ready else "model_not_loaded",
            model_loaded=ready,
            model_version=registry.model_version,
            supported_crops=(
                registry.supported_crops_from_labels if ready else list(SUPPORTED_CROPS)
            ),
            crop_class_counts=registry.crop_class_counts if ready else {},
            num_classes=len(registry.class_labels),
            class_count=len(registry.class_labels),
            classes=registry.class_labels,
            image_size=registry.image_size,
            has_builtin_preprocessing=registry.has_builtin_preprocessing if ready else None,
            confidence_threshold=settings.confidence_threshold,
            top2_margin_threshold=settings.margin_threshold,
            crop_mass_threshold=settings.crop_mass_threshold,
            message=(
                "Trained model is loaded and ready for inference."
                if ready
                else (
                    registry.load_error
                    or "No trained model weights found. Train in Google Colab and configure MODEL_PATH and LABELS_PATH."
                )
            ),
        )

    @app.post(
        "/predict",
        response_model=PredictResponse,
        dependencies=[Depends(verify_api_key)],
    )
    async def predict(
        file: UploadFile = File(...),
        crop: Optional[str] = Form(default=None),
        crop_hint: Optional[str] = Form(default=None),
    ) -> PredictResponse | JSONResponse:
        requested_crop = (crop or crop_hint or "").strip()
        if not requested_crop:
            return JSONResponse(
                status_code=status.HTTP_400_BAD_REQUEST,
                content={
                    "success": False,
                    "code": "MISSING_CROP",
                    "error": "Please specify crop (Tomato, Potato, or Apple).",
                },
            )

        if normalize_crop_name(requested_crop) is None:
            return JSONResponse(
                status_code=status.HTTP_400_BAD_REQUEST,
                content={
                    "success": False,
                    "code": "UNSUPPORTED_CROP",
                    "error": (
                        f"Crop '{requested_crop}' is not supported. "
                        f"Supported crops: {', '.join(SUPPORTED_CROPS)}."
                    ),
                },
            )

        # Read with hard size cap to avoid memory exhaustion
        image_bytes = await file.read(settings.max_upload_bytes + 1)
        if not image_bytes:
            return JSONResponse(
                status_code=status.HTTP_400_BAD_REQUEST,
                content={
                    "success": False,
                    "code": "EMPTY_FILE",
                    "error": "Uploaded image file is empty.",
                },
            )
        if len(image_bytes) > settings.max_upload_bytes:
            return JSONResponse(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                content={
                    "success": False,
                    "code": "FILE_TOO_LARGE",
                    "error": f"Image exceeds the {settings.max_upload_bytes // (1024 * 1024)} MB limit.",
                },
            )

        try:
            batch, _mime = await run_in_threadpool(
                decode_and_preprocess,
                image_bytes,
                registry.image_size,
                apply_mobilenetv2_scaling=registry.apply_external_scaling,
            )
        except InvalidImageError as exc:
            return JSONResponse(
                status_code=status.HTTP_400_BAD_REQUEST,
                content={
                    "success": False,
                    "code": "INVALID_IMAGE",
                    "error": str(exc),
                },
            )

        if not registry.is_ready:
            return JSONResponse(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                content={
                    "success": False,
                    "code": "MODEL_NOT_LOADED",
                    "error": (
                        registry.load_error
                        or "Trained disease detection model is not loaded yet. Deploy weights and class_labels.json to enable predictions."
                    ),
                },
            )

        try:
            probabilities = await run_in_threadpool(registry.predict_probabilities, batch)
        except ModelNotLoadedError as exc:
            return JSONResponse(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                content={"success": False, "code": "MODEL_NOT_LOADED", "error": str(exc)},
            )
        except Exception:
            logger.exception("Inference failed")
            return JSONResponse(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                content={
                    "success": False,
                    "code": "INFERENCE_FAILED",
                    "error": "Model inference encountered an unexpected error.",
                },
            )

        return build_prediction_response(
            requested_crop=requested_crop,
            probabilities=probabilities,
            registry=registry,
            settings=settings,
        )

    return app


app = create_app()
