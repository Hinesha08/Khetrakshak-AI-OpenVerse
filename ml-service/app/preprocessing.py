"""Safe image validation and MobileNetV2 preprocessing utilities.

IMPORTANT — Avoid double preprocessing:
The uploaded `khetrakshak_mobilenetv2.keras` graph ALREADY applies
`mobilenet_v2.preprocess_input` internally via `TrueDivide(127.5)` followed by
`Subtract(1.0)` right after the `field_augmentation` Sequential layer.
Passing pre-scaled `[-1, 1]` pixels into that model would double-scale them to
`[-1.008, -0.992]` and break predictions.

Therefore `decode_and_preprocess` accepts `apply_mobilenetv2_scaling`:
- `False` (auto-selected for models with built-in preprocessing): returns float32 RGB in `[0.0, 255.0]`
- `True` (only for models without built-in preprocessing): returns float32 RGB in `[-1.0, 1.0]`
"""

from __future__ import annotations

import io
from typing import Tuple

import numpy as np
from PIL import Image, ImageOps, UnidentifiedImageError

ALLOWED_MIME_TYPES = {"image/jpeg", "image/png", "image/webp"}
MIN_IMAGE_DIM = 32
MAX_IMAGE_PIXELS = 25_000_000  # guard against decompression bombs

Image.MAX_IMAGE_PIXELS = MAX_IMAGE_PIXELS


class InvalidImageError(ValueError):
    """Raised when uploaded bytes are not a safe, readable JPG/PNG/WebP image."""


def detect_mime_by_magic_bytes(data: bytes) -> str | None:
    if len(data) < 12:
        return None
    if data[:3] == b"\xff\xd8\xff":
        return "image/jpeg"
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return "image/png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return None


def decode_and_preprocess(
    image_bytes: bytes,
    target_size: int = 224,
    *,
    apply_mobilenetv2_scaling: bool = False,
) -> Tuple[np.ndarray, str]:
    """Validate image magic bytes, decode safely, and prepare a float32 batch tensor.

    Returns:
        `(batch_tensor, detected_mime)` with shape `(1, target_size, target_size, 3)`.
    """
    detected_mime = detect_mime_by_magic_bytes(image_bytes)
    if detected_mime not in ALLOWED_MIME_TYPES:
        raise InvalidImageError(
            "Uploaded file does not match a valid JPG, PNG, or WebP image signature."
        )

    try:
        with Image.open(io.BytesIO(image_bytes)) as img:
            img.verify()
        with Image.open(io.BytesIO(image_bytes)) as img:
            width, height = img.size
            if width < MIN_IMAGE_DIM or height < MIN_IMAGE_DIM:
                raise InvalidImageError(
                    f"Image resolution ({width}x{height}) is too small. Please upload a clearer leaf photo."
                )
            img = ImageOps.exif_transpose(img).convert("RGB")
            img = img.resize((target_size, target_size), Image.Resampling.BILINEAR)
            arr = np.asarray(img, dtype=np.float32)
    except InvalidImageError:
        raise
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as exc:
        raise InvalidImageError("Uploaded image could not be safely decoded.") from exc

    if apply_mobilenetv2_scaling:
        # MobileNetV2 preprocess_input scales RGB [0, 255] -> [-1.0, 1.0]
        arr = (arr / 127.5) - 1.0

    batch = np.expand_dims(arr, axis=0)
    return batch, detected_mime
