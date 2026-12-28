"""Pydantic schemas shared across the FastAPI ML inference service."""

from __future__ import annotations

from typing import Dict, List, Literal, Optional

from pydantic import BaseModel, Field

PredictionStatus = Literal["confident", "uncertain", "unsupported_crop", "model_not_loaded"]


class ClassProbability(BaseModel):
    label: str
    crop: str
    display_name: str
    probability: float = Field(..., ge=0.0, le=1.0)


class HealthResponse(BaseModel):
    status: Literal["ready", "model_not_loaded"]
    model_loaded: bool
    model_version: str
    supported_crops: List[str]
    crop_class_counts: Dict[str, int] = Field(default_factory=dict)
    num_classes: int
    class_count: int
    classes: List[str]
    image_size: int = 224
    has_builtin_preprocessing: Optional[bool] = None
    confidence_threshold: float = Field(..., ge=0.0, le=1.0)
    top2_margin_threshold: float = Field(..., ge=0.0, le=1.0)
    crop_mass_threshold: float = Field(0.50, ge=0.0, le=1.0)
    message: str


class PredictResponse(BaseModel):
    success: bool
    crop: str
    supported_crop: str
    prediction: str
    confidence: float = Field(..., ge=0.0, le=1.0)
    supported: bool
    prediction_status: PredictionStatus
    model_version: str
    crop_matches: bool = True
    uncertainty_message: Optional[str] = None
    possible_symptoms: List[str] = Field(default_factory=list)
    recommended_next_steps: List[str] = Field(default_factory=list)
    requires_expert_review: bool = False
    second_best_prediction: Optional[ClassProbability] = None
    top_probabilities: List[ClassProbability] = Field(default_factory=list)
    reference_source: Optional[str] = None


class ErrorResponse(BaseModel):
    success: bool = False
    code: str
    error: str
