"""Automated pytest suite for the Khetrakshak AI FastAPI ML service.

Covers both:
1. Structural verification against the real uploaded artifacts in `ml-service/models/`
   (17-class label mapping, output-dimension match, built-in MobileNetV2 scaling detection).
2. Unit/integration tests for preprocessing, double-preprocessing prevention, strict
   crop-aware filtering, confidence/margin/crop-mass uncertainty gating, auth enforcement,
   and invalid/corrupted/oversized image handling using a lightweight stub model strictly
   inside unit tests.
"""

from __future__ import annotations

import io
import json
from pathlib import Path
from typing import List

import numpy as np
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.config import load_settings
from app.knowledge_base import CANONICAL_LABEL_METADATA, parse_label_parts
from app.main import create_app
from app.model_loader import (
    ModelRegistry,
    detect_builtin_mobilenetv2_preprocessing,
    inspect_keras_archive,
    read_labels_file,
)
from app.preprocessing import decode_and_preprocess

MODELS_DIR = Path(__file__).resolve().parent.parent / "models"
REAL_MODEL_PATH = MODELS_DIR / "khetrakshak_mobilenetv2.keras"
REAL_LABELS_PATH = MODELS_DIR / "class_labels.json"

TEST_LABELS: List[str] = [
    "Apple___Apple_scab",
    "Apple___Black_rot",
    "Apple___Cedar_apple_rust",
    "Apple___healthy",
    "Potato___Early_blight",
    "Potato___Late_blight",
    "Potato___healthy",
    "Tomato___Bacterial_spot",
    "Tomato___Early_blight",
    "Tomato___Late_blight",
    "Tomato___Leaf_Mold",
    "Tomato___Septoria_leaf_spot",
    "Tomato___Spider_mites Two-spotted_spider_mite",
    "Tomato___Target_Spot",
    "Tomato___Tomato_Yellow_Leaf_Curl_Virus",
    "Tomato___Tomato_mosaic_virus",
    "Tomato___healthy",
]


def _make_png_bytes(width: int = 128, height: int = 128, color=(40, 120, 60)) -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", (width, height), color=color).save(buf, format="PNG")
    return buf.getvalue()


def _attach_stub_model(
    registry: ModelRegistry,
    probabilities: List[float],
    version: str = "test-stub-v1",
    has_builtin_preprocessing: bool = True,
) -> None:
    class _StubModel:
        def predict(self, _batch, verbose=0):
            return np.asarray([probabilities], dtype=np.float32)

    registry._model = _StubModel()  # noqa: SLF001
    registry._class_labels = list(TEST_LABELS)  # noqa: SLF001
    registry._model_version = version  # noqa: SLF001
    registry._image_size = 224  # noqa: SLF001
    registry._has_builtin_preprocessing = has_builtin_preprocessing  # noqa: SLF001
    registry._load_error = None  # noqa: SLF001


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("MODEL_PATH", "/tmp/nonexistent-khetrakshak-model.keras")
    monkeypatch.setenv("LABELS_PATH", "/tmp/nonexistent-khetrakshak-labels.json")
    monkeypatch.setenv("CONFIDENCE_THRESHOLD", "0.65")
    monkeypatch.setenv("TOP2_MARGIN_THRESHOLD", "0.10")
    monkeypatch.setenv("CROP_MASS_THRESHOLD", "0.50")
    monkeypatch.setenv("PREPROCESSING_MODE", "auto")
    monkeypatch.setenv("ML_INFERENCE_API_KEY", "")
    app = create_app()
    with TestClient(app) as tc:
        yield tc, app


def test_real_artifacts_archive_and_17_class_mapping():
    assert REAL_MODEL_PATH.exists(), "Real trained .keras model file must exist"
    assert REAL_LABELS_PATH.exists(), "Real class_labels.json file must exist"

    labels, version, image_size = read_labels_file(REAL_LABELS_PATH)
    assert len(labels) == 17
    assert version == "mobilenetv2-pv-v1.0.0"
    assert image_size == 224

    counts = {}
    for lbl in labels:
        crop, _ = parse_label_parts(lbl)
        counts[crop] = counts.get(crop, 0) + 1
        assert lbl in CANONICAL_LABEL_METADATA, f"Missing knowledge base entry for {lbl}"

    assert counts == {"Apple": 4, "Potato": 3, "Tomato": 10}

    info = inspect_keras_archive(REAL_MODEL_PATH)
    assert info["output_units"] == len(labels) == 17
    assert info["output_activation"] == "softmax"
    assert info["input_shape"][1:] == [224, 224, 3]
    assert info["has_builtin_preprocessing"] is True
    assert detect_builtin_mobilenetv2_preprocessing(REAL_MODEL_PATH) is True


def test_preprocessing_avoids_double_scaling():
    raw = _make_png_bytes(width=64, height=64, color=(0, 128, 255))

    batch_builtin, mime_builtin = decode_and_preprocess(
        raw,
        target_size=224,
        apply_mobilenetv2_scaling=False,
    )
    assert mime_builtin == "image/png"
    assert batch_builtin.shape == (1, 224, 224, 3)
    assert batch_builtin.dtype == np.float32
    assert float(batch_builtin.min()) >= 0.0
    assert float(batch_builtin.max()) <= 255.0

    batch_external, mime_external = decode_and_preprocess(
        raw,
        target_size=224,
        apply_mobilenetv2_scaling=True,
    )
    assert mime_external == "image/png"
    assert batch_external.shape == (1, 224, 224, 3)
    assert float(batch_external.min()) >= -1.001
    assert float(batch_external.max()) <= 1.001
    assert np.isclose(float(batch_external[0, 0, 0, 0]), -1.0, atol=0.01)
    assert np.isclose(float(batch_external[0, 0, 0, 2]), 1.0, atol=0.01)

    settings = load_settings()
    reg = ModelRegistry(settings)
    reg._has_builtin_preprocessing = True  # noqa: SLF001
    assert reg.apply_external_scaling is False
    reg._has_builtin_preprocessing = False  # noqa: SLF001
    assert reg.apply_external_scaling is True


def test_health_reports_model_not_loaded(client):
    tc, _app = client
    res = tc.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["model_loaded"] is False
    assert body["status"] == "model_not_loaded"
    assert "Tomato" in body["supported_crops"]
    assert "crop_class_counts" in body
    assert "has_builtin_preprocessing" in body


def test_health_reports_17_class_counts_when_loaded(client):
    tc, app = client
    probs = [1.0 / len(TEST_LABELS)] * len(TEST_LABELS)
    _attach_stub_model(app.state.registry, probs)
    res = tc.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["model_loaded"] is True
    assert body["status"] == "ready"
    assert body["class_count"] == 17
    assert body["crop_class_counts"] == {"Apple": 4, "Potato": 3, "Tomato": 10}
    assert body["image_size"] == 224
    assert body["has_builtin_preprocessing"] is True


def test_predict_returns_503_when_model_not_loaded(client):
    tc, _app = client
    res = tc.post(
        "/predict",
        data={"crop": "Tomato"},
        files={"file": ("leaf.png", _make_png_bytes(), "image/png")},
    )
    assert res.status_code == 503
    assert res.json()["code"] == "MODEL_NOT_LOADED"


def test_predict_rejects_unsupported_crop(client):
    tc, _app = client
    res = tc.post(
        "/predict",
        data={"crop": "Mango"},
        files={"file": ("leaf.png", _make_png_bytes(), "image/png")},
    )
    assert res.status_code == 400
    assert res.json()["code"] == "UNSUPPORTED_CROP"


def test_predict_rejects_invalid_image(client):
    tc, _app = client
    res = tc.post(
        "/predict",
        data={"crop": "Tomato"},
        files={"file": ("fake.png", b"not-a-real-image-file-content", "image/png")},
    )
    assert res.status_code == 400
    assert res.json()["code"] == "INVALID_IMAGE"


def test_predict_rejects_oversized_image(monkeypatch):
    monkeypatch.setenv("MAX_UPLOAD_MB", "1")
    monkeypatch.setenv("MODEL_PATH", "/tmp/nonexistent.keras")
    app = create_app()
    with TestClient(app) as tc:
        oversized = b"\x89PNG\r\n\x1a\n" + (b"0" * (1024 * 1024 + 50))
        res = tc.post(
            "/predict",
            data={"crop": "Potato"},
            files={"file": ("big.png", oversized, "image/png")},
        )
        assert res.status_code == 413
        assert res.json()["code"] == "FILE_TOO_LARGE"


def test_predict_valid_tomato_potato_apple_with_second_best(client):
    tc, app = client
    cases = [
        ("Tomato", 8, 9),   # Early_blight vs Late_blight
        ("Potato", 5, 4),   # Late_blight vs Early_blight
        ("Apple", 0, 1),    # Apple_scab vs Black_rot
    ]
    for crop_name, top_idx, second_idx in cases:
        probs = [0.002] * len(TEST_LABELS)
        probs[top_idx] = 0.88
        probs[second_idx] = 0.09
        _attach_stub_model(app.state.registry, probs)
        res = tc.post(
            "/predict",
            data={"crop": crop_name},
            files={"file": (f"{crop_name.lower()}.png", _make_png_bytes(), "image/png")},
        )
        assert res.status_code == 200
        body = res.json()
        assert body["prediction_status"] == "confident"
        assert body["crop"] == crop_name
        assert body["confidence"] >= 0.85
        assert body["requires_expert_review"] is False
        assert body["second_best_prediction"] is not None
        assert body["second_best_prediction"]["crop"] == crop_name
        assert all(tp["crop"] == crop_name for tp in body["top_probabilities"])


def test_predict_low_confidence_returns_uncertainty_and_same_crop_runner_up(client):
    tc, app = client
    probs = [0.01] * len(TEST_LABELS)
    probs[8] = 0.42   # Tomato___Early_blight
    probs[9] = 0.38   # Tomato___Late_blight
    probs[10] = 0.06  # Tomato___Leaf_Mold
    _attach_stub_model(app.state.registry, probs)
    res = tc.post(
        "/predict",
        data={"crop": "Tomato"},
        files={"file": ("blurry.png", _make_png_bytes(), "image/png")},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["prediction_status"] == "uncertain"
    assert body["crop_matches"] is True
    assert body["requires_expert_review"] is True
    assert body["second_best_prediction"]["crop"] == "Tomato"
    assert all(tp["crop"] == "Tomato" for tp in body["top_probabilities"])
    assert "Unable to reliably identify this crop condition" in body["uncertainty_message"]


def test_predict_crop_mismatch_leaks_no_foreign_crop_disease(client):
    tc, app = client
    # User selects Apple, model strongly predicts Tomato___Early_blight
    probs = [0.005] * len(TEST_LABELS)
    probs[8] = 0.92
    _attach_stub_model(app.state.registry, probs)
    res = tc.post(
        "/predict",
        data={"crop": "Apple"},
        files={"file": ("leaf.png", _make_png_bytes(), "image/png")},
    )
    assert res.status_code == 200
    raw_text = res.text.lower()
    body = res.json()
    assert body["prediction_status"] == "uncertain"
    assert body["crop_matches"] is False
    assert body["requires_expert_review"] is True
    assert body["top_probabilities"] == []
    assert body["second_best_prediction"] is None
    assert "tomato" not in raw_text
    assert "early_blight" not in raw_text
    assert "early blight" not in raw_text


def test_predict_low_crop_probability_mass_returns_uncertain(client):
    tc, app = client
    # Even if Apple___healthy is global argmax (0.30), total Apple mass is < 0.50
    probs = [0.03] * len(TEST_LABELS)
    probs[3] = 0.30   # Apple___healthy
    probs[0] = 0.04   # Apple
    probs[1] = 0.04   # Apple
    probs[2] = 0.04   # Apple -> total Apple mass = 0.42 < 0.50
    _attach_stub_model(app.state.registry, probs)
    res = tc.post(
        "/predict",
        data={"crop": "Apple"},
        files={"file": ("ambiguous.png", _make_png_bytes(), "image/png")},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["prediction_status"] == "uncertain"
    assert body["crop_matches"] is False
    assert body["top_probabilities"] == []
    assert body["second_best_prediction"] is None


def test_bearer_auth_enforced_when_configured(monkeypatch):
    monkeypatch.setenv("ML_INFERENCE_API_KEY", "unit-test-secret")
    monkeypatch.setenv("MODEL_PATH", "/tmp/nonexistent.keras")
    app = create_app()
    with TestClient(app) as tc:
        unauth = tc.post(
            "/predict",
            data={"crop": "Tomato"},
            files={"file": ("leaf.png", _make_png_bytes(), "image/png")},
        )
        assert unauth.status_code == 401
        wrong = tc.post(
            "/predict",
            headers={"Authorization": "Bearer wrong"},
            data={"crop": "Tomato"},
            files={"file": ("leaf.png", _make_png_bytes(), "image/png")},
        )
        assert wrong.status_code == 401
        right = tc.post(
            "/predict",
            headers={"Authorization": "Bearer unit-test-secret"},
            data={"crop": "Tomato"},
            files={"file": ("leaf.png", _make_png_bytes(), "image/png")},
        )
        assert right.status_code == 503  # Auth passed, reaches MODEL_NOT_LOADED honestly


def test_labels_reader_accepts_object_schema_and_rejects_duplicates(tmp_path: Path):
    labels_file = tmp_path / "class_labels.json"
    labels_file.write_text(
        json.dumps({"model_version": "pv-v2", "image_size": 224, "labels": TEST_LABELS}),
        encoding="utf-8",
    )
    labels, version, image_size = read_labels_file(labels_file)
    assert labels == TEST_LABELS
    assert version == "pv-v2"
    assert image_size == 224

    dup_file = tmp_path / "dup.json"
    dup_file.write_text(json.dumps({"labels": ["Apple___healthy", "Apple___healthy"]}), encoding="utf-8")
    with pytest.raises(ValueError, match="Duplicate"):
        read_labels_file(dup_file)


def test_predict_uses_callable_model_with_training_false(client):
    tc, app = client
    calls = []

    class _CallableStub:
        def __call__(self, batch, training=None):
            calls.append((batch.shape, training))
            probs = [0.002] * len(TEST_LABELS)
            probs[8] = 0.90  # Tomato___Early_blight
            probs[9] = 0.05  # Tomato___Late_blight
            return np.asarray([probs], dtype=np.float32)

    reg = app.state.registry
    reg._model = _CallableStub()  # noqa: SLF001
    reg._class_labels = list(TEST_LABELS)  # noqa: SLF001
    reg._model_version = "callable-stub-v1"  # noqa: SLF001
    reg._image_size = 224  # noqa: SLF001
    reg._has_builtin_preprocessing = True  # noqa: SLF001
    reg._load_error = None  # noqa: SLF001

    res = tc.post(
        "/predict",
        data={"crop": "Tomato"},
        files={"file": ("leaf.png", _make_png_bytes(), "image/png")},
    )
    assert res.status_code == 200
    assert calls == [((1, 224, 224, 3), False)]
    body = res.json()
    assert body["prediction_status"] == "confident"
    assert body["crop"] == "Tomato"


def test_predict_potato_mismatch_reports_aggregated_crop_mass(client):
    tc, app = client
    # Potato classes (indices 4, 5, 6) sum to 0.28 + 0.10 + 0.04 = 0.42 (< 0.50).
    # Response confidence must report the aggregated 0.42, not just max 0.28.
    probs = [0.00] * len(TEST_LABELS)
    probs[4] = 0.28  # Potato___Early_blight
    probs[5] = 0.10  # Potato___Late_blight
    probs[6] = 0.04  # Potato___healthy
    probs[8] = 0.58  # Tomato___Early_blight
    _attach_stub_model(app.state.registry, probs)

    res = tc.post(
        "/predict",
        data={"crop": "Potato"},
        files={"file": ("potato.png", _make_png_bytes(), "image/png")},
    )
    assert res.status_code == 200
    raw_text = res.text.lower()
    body = res.json()
    assert body["prediction_status"] == "uncertain"
    assert body["crop_matches"] is False
    assert np.isclose(body["confidence"], 0.42, atol=1e-4)
    assert body["top_probabilities"] == []
    assert body["second_best_prediction"] is None
    assert "tomato" not in raw_text


def test_predict_potato_split_mass_keeps_crop_match_but_stays_uncertain(client):
    tc, app = client
    # Potato classes sum to 0.28 + 0.24 + 0.06 = 0.58 (>= 0.50 and highest crop mass),
    # even though a single Tomato class (0.30) exceeds the top single Potato class (0.28).
    # Must match Potato, show Potato top probabilities without leaking Tomato, and STILL
    # return uncertain because 0.28 < confidence_threshold (0.65).
    probs = [0.005] * len(TEST_LABELS)
    probs[4] = 0.28  # Potato___Early_blight
    probs[5] = 0.24  # Potato___Late_blight
    probs[6] = 0.06  # Potato___healthy
    probs[8] = 0.30  # Tomato___Early_blight (single foreign class > 0.28, Tomato mass < 0.40)
    _attach_stub_model(app.state.registry, probs)

    res = tc.post(
        "/predict",
        data={"crop": "Potato"},
        files={"file": ("potato.png", _make_png_bytes(), "image/png")},
    )
    assert res.status_code == 200
    raw_text = res.text.lower()
    body = res.json()
    assert body["crop_matches"] is True
    assert body["prediction_status"] == "uncertain"
    assert body["requires_expert_review"] is True
    assert np.isclose(body["confidence"], 0.28, atol=1e-4)
    assert len(body["top_probabilities"]) == 3
    assert all(tp["crop"] == "Potato" for tp in body["top_probabilities"])
    assert body["second_best_prediction"]["crop"] == "Potato"
    assert "tomato" not in raw_text
