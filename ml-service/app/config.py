"""Runtime configuration for the Khetrakshak AI ML inference service.

All thresholds and model artifact locations come from environment variables so
trained weights can be updated without changing service code.
"""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path
from typing import Literal, Tuple

SUPPORTED_CROPS: Tuple[str, ...] = ("Tomato", "Potato", "Apple")
SUPPORTED_CROPS_LOWER = {crop.lower(): crop for crop in SUPPORTED_CROPS}
PreprocessingMode = Literal["auto", "builtin", "external"]

UNCERTAINTY_MESSAGE = (
    "Unable to reliably identify this crop condition. "
    "Please upload a clearer image or consult a qualified agricultural expert."
)


def _clamp_float(raw: str | None, default: float, low: float, high: float) -> float:
    try:
        value = float(raw) if raw is not None and raw.strip() != "" else default
    except ValueError:
        return default
    return max(low, min(high, value))


def _clamp_int(raw: str | None, default: int, low: int, high: int) -> int:
    try:
        value = int(raw) if raw is not None and raw.strip() != "" else default
    except ValueError:
        return default
    return max(low, min(high, value))


@dataclass(frozen=True)
class Settings:
    model_path: Path
    labels_path: Path
    model_version: str
    image_size: int
    preprocessing_mode: PreprocessingMode
    confidence_threshold: float
    margin_threshold: float
    crop_mass_threshold: float
    max_upload_bytes: int
    api_key: str
    allowed_origins: Tuple[str, ...]


def load_settings() -> Settings:
    base_dir = Path(__file__).resolve().parent.parent
    default_model_path = base_dir / "models" / "khetrakshak_mobilenetv2.keras"
    default_labels_path = base_dir / "models" / "class_labels.json"

    model_path = Path(os.getenv("MODEL_PATH", str(default_model_path))).expanduser().resolve()
    labels_path = Path(os.getenv("LABELS_PATH", str(default_labels_path))).expanduser().resolve()
    max_upload_mb = _clamp_int(os.getenv("MAX_UPLOAD_MB"), 8, 1, 20)
    raw_origins = os.getenv("CORS_ALLOWED_ORIGINS", "")
    allowed_origins = tuple(o.strip() for o in raw_origins.split(",") if o.strip())

    raw_mode = os.getenv("PREPROCESSING_MODE", "auto").strip().lower()
    preprocessing_mode: PreprocessingMode = (
        raw_mode if raw_mode in ("auto", "builtin", "external") else "auto"
    )  # type: ignore[assignment]

    return Settings(
        model_path=model_path,
        labels_path=labels_path,
        model_version=os.getenv("MODEL_VERSION", "unloaded").strip() or "unloaded",
        image_size=_clamp_int(os.getenv("MODEL_IMAGE_SIZE"), 224, 96, 512),
        preprocessing_mode=preprocessing_mode,
        confidence_threshold=_clamp_float(os.getenv("CONFIDENCE_THRESHOLD"), 0.65, 0.0, 1.0),
        margin_threshold=_clamp_float(os.getenv("TOP2_MARGIN_THRESHOLD"), 0.10, 0.0, 1.0),
        crop_mass_threshold=_clamp_float(os.getenv("CROP_MASS_THRESHOLD"), 0.50, 0.0, 1.0),
        max_upload_bytes=max_upload_mb * 1024 * 1024,
        api_key=os.getenv("ML_INFERENCE_API_KEY", "").strip(),
        allowed_origins=allowed_origins,
    )
