"""Thread-safe TensorFlow/Keras MobileNetV2 model loader.

This loader NEVER fabricates weights or dummy predictions. If `MODEL_PATH` or
`LABELS_PATH` is absent or unreadable, `is_ready` remains `False` and `GET /health`
reports `status: "model_not_loaded"`.

It also inspects the `.keras` archive `config.json` to detect whether
`mobilenet_v2.preprocess_input` (`TrueDivide(127.5)` + `Subtract(1.0)` or
`Rescaling`) is already embedded inside the saved model graph so images are
never double-preprocessed.
"""

from __future__ import annotations

import json
import logging
import math
import threading
import zipfile
from pathlib import Path
from typing import Any, Dict, List, Tuple

import numpy as np

from app.config import Settings
from app.knowledge_base import parse_label_parts

logger = logging.getLogger("khetrakshak.ml.loader")


def _get_rss_mb() -> float | None:
    """Return process peak/current RSS memory in MB when available (POSIX/Linux)."""
    try:
        import resource

        rss_kb = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
        return round(rss_kb / 1024.0, 1)
    except Exception:
        return None


class ModelNotLoadedError(RuntimeError):
    """Raised when inference is requested before a real trained model is loaded."""


def detect_builtin_mobilenetv2_preprocessing(model_path: Path) -> bool:
    """Inspect a Keras 3 `.keras` archive's `config.json` for built-in [-1, 1] scaling."""
    if not model_path.exists() or not zipfile.is_zipfile(model_path):
        return False
    try:
        with zipfile.ZipFile(model_path, "r") as zf:
            if "config.json" not in zf.namelist():
                return False
            cfg = json.loads(zf.read("config.json").decode("utf-8"))
    except Exception:
        return False

    layers = cfg.get("config", {}).get("layers", [])
    if not isinstance(layers, list):
        return False

    saw_div_127_5 = False
    saw_sub_1_0 = False
    for layer in layers:
        cname = layer.get("class_name", "")
        lcfg = layer.get("config", {})
        if cname == "Rescaling":
            scale = lcfg.get("scale")
            offset = lcfg.get("offset")
            if (
                isinstance(scale, (int, float))
                and isinstance(offset, (int, float))
                and math.isclose(scale, 1.0 / 127.5, rel_tol=1e-2)
                and math.isclose(offset, -1.0, abs_tol=1e-2)
            ):
                return True
        if cname == "TrueDivide":
            for node in layer.get("inbound_nodes", []):
                args = node.get("args", [])
                if len(args) >= 2 and isinstance(args[1], (int, float)):
                    if math.isclose(float(args[1]), 127.5, rel_tol=1e-3):
                        saw_div_127_5 = True
        if cname == "Subtract":
            for node in layer.get("inbound_nodes", []):
                args = node.get("args", [])
                if len(args) >= 2 and isinstance(args[1], (int, float)):
                    if math.isclose(float(args[1]), 1.0, abs_tol=1e-3):
                        saw_sub_1_0 = True

    return saw_div_127_5 and saw_sub_1_0


def read_labels_file(path: Path) -> Tuple[List[str], str | None, int | None]:
    """Read verified class labels, optional model_version, and optional image_size."""
    data = json.loads(path.read_text(encoding="utf-8"))
    version: str | None = None
    image_size: int | None = None
    if isinstance(data, dict):
        raw_labels = data.get("labels") or data.get("classes")
        if isinstance(data.get("model_version"), str):
            version = data["model_version"].strip() or None
        if isinstance(data.get("image_size"), int) and 64 <= data["image_size"] <= 512:
            image_size = data["image_size"]
    elif isinstance(data, list):
        raw_labels = data
    else:
        raise ValueError("Expected JSON array or object with 'labels' list.")

    if not isinstance(raw_labels, list) or len(raw_labels) == 0:
        raise ValueError("Labels list must be a non-empty array of strings.")
    if not all(isinstance(x, str) and x.strip() for x in raw_labels):
        raise ValueError("Every class label must be a non-empty string.")
    labels = [x.strip() for x in raw_labels]
    if len(set(labels)) != len(labels):
        raise ValueError("Duplicate class labels found in class_labels.json.")
    return labels, version, image_size


def inspect_keras_archive(model_path: Path) -> Dict[str, Any]:
    """Inspect a `.keras` archive without requiring TensorFlow to be installed."""
    with zipfile.ZipFile(model_path, "r") as zf:
        metadata = json.loads(zf.read("metadata.json").decode("utf-8")) if "metadata.json" in zf.namelist() else {}
        cfg = json.loads(zf.read("config.json").decode("utf-8"))
    layers = cfg.get("config", {}).get("layers", [])
    input_shape = None
    output_units = None
    output_activation = None
    for layer in layers:
        if layer.get("class_name") == "InputLayer" and input_shape is None:
            input_shape = layer.get("config", {}).get("batch_shape") or layer.get("config", {}).get("batch_input_shape")
        if layer.get("class_name") == "Dense":
            output_units = layer.get("config", {}).get("units")
            output_activation = layer.get("config", {}).get("activation")
    return {
        "keras_version": metadata.get("keras_version"),
        "date_saved": metadata.get("date_saved"),
        "input_shape": input_shape,
        "output_units": output_units,
        "output_activation": output_activation,
        "has_builtin_preprocessing": detect_builtin_mobilenetv2_preprocessing(model_path),
    }


class ModelRegistry:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._lock = threading.Lock()
        self._model: Any = None
        self._class_labels: List[str] = []
        self._model_version: str = settings.model_version
        self._image_size: int = settings.image_size
        self._has_builtin_preprocessing: bool = False
        self._load_error: str | None = None
        self._first_inference_logged: bool = False

    @property
    def is_ready(self) -> bool:
        return self._model is not None and len(self._class_labels) > 0

    @property
    def class_labels(self) -> List[str]:
        return list(self._class_labels)

    @property
    def model_version(self) -> str:
        return self._model_version

    @property
    def image_size(self) -> int:
        return self._image_size

    @property
    def has_builtin_preprocessing(self) -> bool:
        return self._has_builtin_preprocessing

    @property
    def apply_external_scaling(self) -> bool:
        if self._settings.preprocessing_mode == "builtin":
            return False
        if self._settings.preprocessing_mode == "external":
            return True
        # Auto mode: only scale externally when model graph lacks built-in [-1, 1] rescaling
        return not self._has_builtin_preprocessing

    @property
    def load_error(self) -> str | None:
        return self._load_error

    @property
    def supported_crops_from_labels(self) -> List[str]:
        seen: List[str] = []
        for label in self._class_labels:
            crop, _ = parse_label_parts(label)
            if crop != "Unknown" and crop not in seen:
                seen.append(crop)
        return seen

    @property
    def crop_class_counts(self) -> Dict[str, int]:
        counts: Dict[str, int] = {}
        for label in self._class_labels:
            crop, _ = parse_label_parts(label)
            if crop != "Unknown":
                counts[crop] = counts.get(crop, 0) + 1
        return counts

    def load(self) -> bool:
        with self._lock:
            model_path = self._settings.model_path
            labels_path = self._settings.labels_path

            if not model_path.exists():
                self._load_error = f"Model file not found at {model_path.name}."
                logger.warning("Model not loaded: %s", self._load_error)
                return False

            if not labels_path.exists():
                self._load_error = f"Class labels file not found at {labels_path.name}."
                logger.warning("Model not loaded: %s", self._load_error)
                return False

            try:
                labels, version_from_file, image_size_from_file = read_labels_file(labels_path)
            except Exception as exc:
                self._load_error = f"Invalid class_labels.json: {exc}"
                logger.error("Failed reading labels: %s", self._load_error)
                return False

            builtin_detected = detect_builtin_mobilenetv2_preprocessing(model_path)

            try:
                import tensorflow as tf  # lazy import keeps lightweight checks possible

                model = tf.keras.models.load_model(str(model_path), compile=False, safe_mode=True)
                output_shape = model.output_shape
                if isinstance(output_shape, list):
                    output_units = output_shape[0][-1]
                else:
                    output_units = output_shape[-1]

                if int(output_units) != len(labels):
                    raise ValueError(
                        f"Model output units ({output_units}) do not match "
                        f"class_labels.json length ({len(labels)})."
                    )

                self._model = model
                self._class_labels = labels
                self._has_builtin_preprocessing = builtin_detected
                self._image_size = image_size_from_file or self._settings.image_size
                self._model_version = (
                    version_from_file
                    if self._settings.model_version == "unloaded" and version_from_file
                    else self._settings.model_version
                )
                self._load_error = None
                logger.info(
                    "Loaded model version=%s classes=%d image_size=%d builtin_preprocessing=%s external_scaling=%s max_rss_mb=%s",
                    self._model_version,
                    len(self._class_labels),
                    self._image_size,
                    self._has_builtin_preprocessing,
                    self.apply_external_scaling,
                    _get_rss_mb(),
                )
                return True
            except Exception as exc:
                self._model = None
                self._class_labels = []
                self._has_builtin_preprocessing = False
                self._load_error = f"Failed to load Keras model: {exc}"
                logger.exception("Model load failure")
                return False

    def predict_probabilities(self, batch: np.ndarray) -> np.ndarray:
        with self._lock:
            if not self.is_ready:
                raise ModelNotLoadedError(
                    self._load_error or "Trained disease classification model is not loaded yet."
                )
            # Call the Keras model directly with training=False to avoid model.predict()
            # tf.data wrapper overhead and reduce peak CPU/RAM spikes; fall back to
            # .predict() for non-callable test stubs.
            if callable(self._model):
                raw = self._model(batch, training=False)
                if hasattr(raw, "numpy"):
                    raw = raw.numpy()
            else:
                raw = self._model.predict(batch, verbose=0)

            if not self._first_inference_logged:
                self._first_inference_logged = True
                logger.info("First inference completed max_rss_mb=%s", _get_rss_mb())

            probs = np.asarray(raw[0], dtype=np.float32)

        if probs.ndim != 1 or len(probs) != len(self._class_labels):
            raise RuntimeError("Model output shape does not match registered class labels.")
        if np.any(probs < 0.0) or np.any(probs > 1.0) or not np.isclose(np.sum(probs), 1.0, atol=0.05):
            shifted = probs - np.max(probs)
            exp = np.exp(shifted)
            probs = exp / np.sum(exp)
        return probs

    @staticmethod
    def _read_labels(path: Path) -> Tuple[List[str], str | None]:
        labels, version, _size = read_labels_file(path)
        return labels, version
