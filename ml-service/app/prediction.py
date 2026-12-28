"""Crop-aware prediction filtering, probability analysis, and uncertainty gating.

Strict guarantee:
- Only disease predictions belonging to the farmer's selected crop are returned.
- If the global top class belongs to a DIFFERENT crop, or the selected crop's total
  probability mass / top probability / top-2 margin falls below thresholds, the
  service returns an honest `uncertain` response with no cross-crop label leakage.
"""

from __future__ import annotations

from typing import List

import numpy as np

from app.config import SUPPORTED_CROPS_LOWER, UNCERTAINTY_MESSAGE, Settings
from app.knowledge_base import get_metadata, parse_label_parts
from app.model_loader import ModelRegistry
from app.schemas import ClassProbability, PredictResponse


def normalize_crop_name(raw_crop: str | None) -> str | None:
    if not raw_crop:
        return None
    return SUPPORTED_CROPS_LOWER.get(raw_crop.strip().lower())


def build_prediction_response(
    *,
    requested_crop: str,
    probabilities: np.ndarray,
    registry: ModelRegistry,
    settings: Settings,
    top_k: int = 3,
) -> PredictResponse:
    canonical_crop = normalize_crop_name(requested_crop)
    if canonical_crop is None:
        return PredictResponse(
            success=True,
            crop=requested_crop.strip() or "Unknown",
            supported_crop=", ".join(registry.supported_crops_from_labels),
            prediction="Unsupported Crop",
            confidence=0.0,
            supported=False,
            prediction_status="unsupported_crop",
            model_version=registry.model_version,
            crop_matches=False,
            uncertainty_message=(
                f"'{requested_crop.strip() or 'Unknown'}' is not currently supported by this model. "
                "Supported crops: Tomato, Potato, Apple."
            ),
            possible_symptoms=[],
            recommended_next_steps=[
                "Select one of the supported crops (Tomato, Potato, or Apple) or consult your local KVK."
            ],
            requires_expert_review=True,
            second_best_prediction=None,
            top_probabilities=[],
        )

    labels = registry.class_labels
    model_crops = registry.supported_crops_from_labels
    if canonical_crop not in model_crops:
        return PredictResponse(
            success=True,
            crop=canonical_crop,
            supported_crop=", ".join(model_crops) if model_crops else "None",
            prediction="Crop Not Present in Trained Model",
            confidence=0.0,
            supported=False,
            prediction_status="unsupported_crop",
            model_version=registry.model_version,
            crop_matches=False,
            uncertainty_message=(
                f"The currently loaded model ({registry.model_version}) does not include trained classes for {canonical_crop}."
            ),
            possible_symptoms=[],
            recommended_next_steps=[
                "Verify class_labels.json includes trained classes for this crop before enabling predictions."
            ],
            requires_expert_review=True,
            second_best_prediction=None,
            top_probabilities=[],
        )

    # 1. Global top prediction check (detects cross-crop mismatch without leaking the other crop's disease)
    global_top_idx = int(np.argmax(probabilities))
    global_top_label = labels[global_top_idx]
    global_top_crop, _ = parse_label_parts(global_top_label)
    crop_matches = global_top_crop.lower() == canonical_crop.lower()

    # 2. Restrict candidate disease classes strictly to the farmer's selected crop
    crop_indices = [
        idx for idx, lbl in enumerate(labels)
        if parse_label_parts(lbl)[0].lower() == canonical_crop.lower()
    ]
    crop_probs = np.array([float(probabilities[idx]) for idx in crop_indices], dtype=np.float32)
    crop_mass = float(np.sum(crop_probs))

    if not crop_matches or crop_mass < settings.crop_mass_threshold:
        # Never leak another crop's disease name or probabilities into this crop's response
        selected_top_prob = float(np.max(crop_probs)) if len(crop_probs) > 0 else 0.0
        return PredictResponse(
            success=True,
            crop=canonical_crop,
            supported_crop=canonical_crop,
            prediction="Uncertain — Unable to Reliably Identify",
            confidence=round(selected_top_prob, 4),
            supported=True,
            prediction_status="uncertain",
            model_version=registry.model_version,
            crop_matches=False,
            uncertainty_message=(
                f"{UNCERTAINTY_MESSAGE} The image may not clearly match a {canonical_crop} leaf."
            ),
            possible_symptoms=[],
            recommended_next_steps=[
                f"Confirm the photographed leaf is actually from {canonical_crop}.",
                "Retake a clear, sharp photo of a single leaf in soft natural daylight without harsh glare or background clutter.",
                "Consult your local Krishi Vigyan Kendra (KVK) or a qualified agricultural expert.",
            ],
            requires_expert_review=True,
            second_best_prediction=None,
            top_probabilities=[],
            reference_source="Khetrakshak Safety Gate (crop alignment & probability mass check)",
        )

    # 3. Rank probabilities strictly within the selected crop
    local_order = np.argsort(crop_probs)[::-1]
    top_local = int(local_order[0])
    top_idx = crop_indices[top_local]
    top_prob = float(crop_probs[top_local])
    second_prob = float(crop_probs[int(local_order[1])]) if len(local_order) > 1 else 0.0
    margin = top_prob - second_prob
    top_label = labels[top_idx]

    _, display_name = parse_label_parts(top_label)

    top_probabilities: List[ClassProbability] = []
    for loc in local_order[: min(top_k, len(local_order))]:
        lbl = labels[crop_indices[int(loc)]]
        p_crop, p_name = parse_label_parts(lbl)
        top_probabilities.append(
            ClassProbability(
                label=lbl,
                crop=p_crop,
                display_name=p_name,
                probability=round(float(crop_probs[int(loc)]), 4),
            )
        )

    second_best = top_probabilities[1] if len(top_probabilities) > 1 else None

    # 4. Enforce confidence & top-2 margin thresholds before returning a confident condition
    if top_prob < settings.confidence_threshold or margin < settings.margin_threshold:
        return PredictResponse(
            success=True,
            crop=canonical_crop,
            supported_crop=canonical_crop,
            prediction="Uncertain — Unable to Reliably Identify",
            confidence=round(top_prob, 4),
            supported=True,
            prediction_status="uncertain",
            model_version=registry.model_version,
            crop_matches=True,
            uncertainty_message=UNCERTAINTY_MESSAGE,
            possible_symptoms=[],
            recommended_next_steps=[
                "Retake a clear, sharp photo of a single affected leaf in soft natural daylight.",
                "Capture both upper and lower leaf surfaces if spots or powdery patches are subtle.",
                "Consult your local Krishi Vigyan Kendra (KVK) or a qualified agricultural expert.",
            ],
            requires_expert_review=True,
            second_best_prediction=second_best,
            top_probabilities=top_probabilities,
            reference_source="Khetrakshak Safety Gate (confidence & top-2 margin check)",
        )

    meta = get_metadata(top_label)
    return PredictResponse(
        success=True,
        crop=canonical_crop,
        supported_crop=canonical_crop,
        prediction=display_name,
        confidence=round(top_prob, 4),
        supported=True,
        prediction_status="confident",
        model_version=registry.model_version,
        crop_matches=True,
        uncertainty_message=None,
        possible_symptoms=meta.possible_symptoms if meta else [],
        recommended_next_steps=(
            meta.recommended_next_steps
            if meta
            else [
                "Inspect nearby leaves closely and consult your local KVK before applying any chemical treatment."
            ]
        ),
        requires_expert_review=False,
        second_best_prediction=second_best,
        top_probabilities=top_probabilities,
        reference_source=meta.reference_source if meta else None,
    )
