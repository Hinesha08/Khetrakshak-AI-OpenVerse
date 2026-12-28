FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8000 \
    MODEL_PATH=/app/models/khetrakshak_mobilenetv2.keras \
    LABELS_PATH=/app/models/class_labels.json \
    CONFIDENCE_THRESHOLD=0.65 \
    TOP2_MARGIN_THRESHOLD=0.10 \
    CROP_MASS_THRESHOLD=0.50 \
    PREPROCESSING_MODE=auto \
    MAX_UPLOAD_MB=8

WORKDIR /app

RUN addgroup --system appgroup && adduser --system --ingroup appgroup appuser

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app
COPY models ./models
RUN chown -R appuser:appgroup /app

USER appuser

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD python -c "import os, urllib.request; port = os.getenv('PORT', '8000'); urllib.request.urlopen('http://127.0.0.1:' + port + '/health', timeout=3)" || exit 1

CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
