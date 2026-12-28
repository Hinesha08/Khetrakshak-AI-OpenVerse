# Khetrakshak AI — Python FastAPI ML Disease Detection Service

Dedicated TensorFlow/Keras MobileNetV2 inference microservice supporting **Tomato**, **Potato**, and **Apple** leaves trained on verified PlantVillage class labels.

> **Status:** Trained MobileNetV2 artifacts (`models/khetrakshak_mobilenetv2.keras` and `models/class_labels.json`, 17 classes: Apple 4, Potato 3, Tomato 10) are placed in `ml-service/models/`. Run this service in a Python 3.11+ environment with `requirements.txt` installed (or via Docker) and configure `ML_INFERENCE_URL` on the Express backend to enable live predictions. Note that PlantVillage accuracy does not guarantee field-level accuracy — evaluate on real field photos before relying on automated outputs.

## Architecture

```
ml-service/
  app/
    main.py            # FastAPI routes: GET /health, POST /predict
    config.py          # Env-driven thresholds, size limits & API key
    model_loader.py    # Thread-safe Keras loader & label validator
    preprocessing.py   # Magic-byte validation & MobileNetV2 [-1, 1] preprocessing
    prediction.py      # Crop alignment check + confidence/margin uncertainty gate
    knowledge_base.py  # Reference symptoms/next steps keyed by canonical labels
    schemas.py         # Pydantic response contracts
  training/
    train_mobilenetv2.py  # Google Colab / CLI training & evaluation pipeline
    README_COLAB.md       # Step-by-step Colab instructions & limitations
  tests/
    test_ml_service.py    # pytest suite
  requirements.txt
  requirements-dev.txt
  Dockerfile
```

## Endpoints

### `GET /health`
Reports whether the trained model is actually loaded, its version, class count, loaded labels, and active uncertainty thresholds.

### `POST /predict`
Multipart form-data:
- `crop`: `Tomato`, `Potato`, or `Apple` (also accepts `crop_hint` for backward compatibility)
- `file`: JPG, PNG, or WebP leaf photograph (max 8 MB by default)

Optional header:
- `Authorization: Bearer <ML_INFERENCE_API_KEY>` (enforced whenever `ML_INFERENCE_API_KEY` is set)

Returns structured JSON including:
- `crop`, `supported_crop`, `prediction`, `confidence`, `supported`
- `prediction_status`: `confident` | `uncertain` | `unsupported_crop` | `model_not_loaded`
- `uncertainty_message` when low confidence, small top-2 margin, or crop mismatch occurs
- `top_probabilities` (up to top 3 classes strictly within the selected crop; empty on crop mismatch)
- `second_best_prediction` (runner-up class strictly within the selected crop; `null` on crop mismatch)
- `possible_symptoms`, `recommended_next_steps`, `reference_source`
- `requires_expert_review`, `model_version`

## Local Setup

```bash
cd ml-service
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt

# Place your Colab-trained artifacts:
#   models/khetrakshak_mobilenetv2.keras
#   models/class_labels.json

export MODEL_PATH=./models/khetrakshak_mobilenetv2.keras
export LABELS_PATH=./models/class_labels.json
export PREPROCESSING_MODE=auto   # auto-detects built-in TrueDivide(127.5)/Subtract(1.0) to avoid double scaling
export CONFIDENCE_THRESHOLD=0.65
export TOP2_MARGIN_THRESHOLD=0.10
export CROP_MASS_THRESHOLD=0.50
# Optional shared bearer secret matching the Express backend:
export ML_INFERENCE_API_KEY=your-shared-secret

uvicorn app.main:app --host 127.0.0.1 --port 8000
```

## Docker Build & Run

```bash
docker build -t khetrakshak-ml-service ./ml-service
docker run --rm -p 8000:8000 \
  -v "$(pwd)/ml-service/models:/app/models:ro" \
  -e ML_INFERENCE_API_KEY=your-shared-secret \
  khetrakshak-ml-service
```

## Tests

```bash
cd ml-service
pytest -v
```
