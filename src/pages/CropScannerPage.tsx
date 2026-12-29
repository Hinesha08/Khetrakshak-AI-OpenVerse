import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Info,
  Mic,
  MicOff,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ApiError, apiRequest } from '../lib/api';
import { DiseaseReport, LanguageCode, MlServiceHealthSummary } from '../types/app';
import { PageHeader } from '../components/ui';

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const ALLOWED_EXT_RE = /\.(jpe?g|png|webp)$/i;
const MAX_BYTES = 8 * 1024 * 1024;

// Initial ML development crops supported by our upcoming MobileNetV2 service
const INITIAL_ML_CROPS = [
  { id: 'Tomato', label: 'Tomato', note: 'Solanaceae · Target leaf blight & spot screening' },
  { id: 'Potato', label: 'Potato', note: 'Solanaceae · Target early/late blight screening' },
  { id: 'Apple', label: 'Apple', note: 'Rosaceae · Target scab & rust leaf screening' },
];

export function CropScannerPage() {
  const { farms, crops, language, integrations, refreshWorkspace, navigate } = useApp();

  const [mode, setMode] = useState<'upload' | 'camera'>('upload');
  const [selectedCrop, setSelectedCrop] = useState<string>('Tomato');
  const [farmId, setFarmId] = useState(farms[0]?.id || '');
  const [cropId, setCropId] = useState(crops[0]?.id || '');
  const [description, setDescription] = useState('');

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Camera state
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Voice & submission state
  const [listening, setListening] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [configNotice, setConfigNotice] = useState<string | null>(null);
  const [resultReport, setResultReport] = useState<DiseaseReport | null>(null);
  const [mlHealth, setMlHealth] = useState<MlServiceHealthSummary | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [explaining, setExplaining] = useState(false);
  const [explanation, setExplanation] = useState<{ language: LanguageCode; text: string } | null>(null);
  const [explainError, setExplainError] = useState<string | null>(null);

  const checkHealth = async () => {
    setCheckingHealth(true);
    try {
      const res = await apiRequest<{ health: MlServiceHealthSummary }>('/disease/health');
      setMlHealth(res.health);
    } catch {
      setMlHealth(null);
    } finally {
      setCheckingHealth(false);
    }
  };

  useEffect(() => {
    let active = true;
    setCheckingHealth(true);
    apiRequest<{ health: MlServiceHealthSummary }>('/disease/health')
      .then((res) => {
        if (active) setMlHealth(res.health);
      })
      .catch(() => {
        if (active) setMlHealth(null);
      })
      .finally(() => {
        if (active) setCheckingHealth(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setCameraStarting(false);
  };

  // Cleanup camera stream and object URLs on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  // Attach MediaStream reliably once <video> element is mounted
  useEffect(() => {
    if (cameraActive && streamRef.current && videoRef.current) {
      const video = videoRef.current;
      if (video.srcObject !== streamRef.current) {
        video.srcObject = streamRef.current;
      }
      video.play().catch(() => {});
    }
  }, [cameraActive]);

  const clearImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setSelectedFile(null);
    setResultReport(null);
    setExplanation(null);
    setExplainError(null);
    setConfigNotice(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const assignFile = (file: File) => {
    setError(null);
    setConfigNotice(null);
    setResultReport(null);
    const normalizedType = (file.type || '').toLowerCase();
    const isAllowedType =
      ALLOWED_TYPES.includes(normalizedType) ||
      (!normalizedType && ALLOWED_EXT_RE.test(file.name));
    if (!isAllowedType) {
      setError('Unsupported image format. Please select a JPG, JPEG, PNG, or WebP photograph.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('Image exceeds the 8 MB upload limit. Choose a smaller photograph.');
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) assignFile(file);
  };

  const startCamera = async (desiredFacing: 'environment' | 'user' = facingMode) => {
    stopCamera();
    setCameraError(null);
    setError(null);

    if (!window.isSecureContext && window.location.hostname !== 'localhost') {
      setCameraError('Live camera access requires a secure HTTPS connection. Please open over HTTPS or use Gallery Upload.');
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Your browser does not support live camera capture. Please use Gallery Upload instead.');
      return;
    }

    setCameraStarting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: desiredFacing },
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });

      streamRef.current = stream;
      setFacingMode(desiredFacing);
      setCameraActive(true);

      // Check whether device exposes multiple cameras for front/rear toggle
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        setHasMultipleCameras(devices.filter((d) => d.kind === 'videoinput').length > 1);
      } catch {
        setHasMultipleCameras(false);
      }
    } catch (err) {
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setCameraError(
          'Camera permission was denied. Allow camera access in your browser site settings and try again, or use Gallery Upload.'
        );
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setCameraError('No camera device was detected on this system. Please use Gallery Upload instead.');
      } else if (name === 'NotReadableError') {
        setCameraError('The camera is currently in use by another application. Close it and retry.');
      } else {
        setCameraError('Unable to start the live camera stream. Please use Gallery Upload instead.');
      }
    } finally {
      setCameraStarting(false);
    }
  };

  const switchCamera = () => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    startCamera(next);
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) {
      setCameraError('Camera stream is still initializing. Please wait a moment and capture again.');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `${selectedCrop.toLowerCase()}-scan-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        assignFile(file);
        stopCamera();
      },
      'image/jpeg',
      0.92
    );
  };

  const handleRetake = () => {
    clearImage();
    setMode('camera');
    startCamera(facingMode);
  };

  const startVoiceInput = () => {
    const SpeechRec =
      (window as unknown as Record<string, any>).SpeechRecognition ||
      (window as unknown as Record<string, any>).webkitSpeechRecognition;
    if (!SpeechRec) {
      setError('Speech-to-text is not supported in this browser. Please type your observation below.');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = language === 'hi' ? 'hi-IN' : language === 'mr' ? 'mr-IN' : 'en-IN';
    rec.interimResults = false;
    setListening(true);
    setError(null);
    rec.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) setDescription((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  const handleAnalyze = async () => {
    if (!selectedFile) {
      setError('Capture or upload a crop photograph before submitting for analysis.');
      return;
    }
    setSubmitting(true);
    setError(null);
    setConfigNotice(null);
    setResultReport(null);
    setExplanation(null);
    setExplainError(null);
    try {
      const formData = new FormData();
      formData.append('image', selectedFile);
      if (farmId) formData.append('farmId', farmId);
      if (cropId) formData.append('cropId', cropId);
      formData.append('crop', selectedCrop);
      formData.append('cropName', selectedCrop);
      if (description) formData.append('description', description);

      const res = await apiRequest<{ report: DiseaseReport }>('/disease/analyze', {
        method: 'POST',
        body: formData,
      });
      setResultReport(res.report);
      await refreshWorkspace();
    } catch (err) {
      if (
        err instanceof ApiError &&
        (err.code === 'ML_SERVICE_NOT_CONFIGURED' || err.code === 'MODEL_NOT_LOADED')
      ) {
        setConfigNotice(err.message);
      } else if (err instanceof ApiError && err.code === 'ML_TIMEOUT') {
        setError('The ML inference service timed out. Please try again with a clearer or smaller photograph.');
      } else if (err instanceof ApiError && err.code === 'UNSUPPORTED_CROP') {
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : 'Unable to submit image for analysis.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleExplainResult = async (targetLang: LanguageCode = language) => {
    if (!resultReport || explaining) return;
    setExplaining(true);
    setExplainError(null);
    try {
      const res = await apiRequest<{ explanation: string; language: LanguageCode }>('/disease/explain', {
        method: 'POST',
        body: JSON.stringify({ reportId: resultReport.id, language: targetLang }),
      });
      setExplanation({ language: res.language, text: res.explanation });
    } catch (err) {
      setExplainError(err instanceof Error ? err.message : 'Unable to generate explanation right now.');
    } finally {
      setExplaining(false);
    }
  };

  const mlReady = mlHealth ? mlHealth.modelLoaded : false;
  const mlUnavailable = mlHealth ? !mlHealth.modelLoaded : integrations ? !integrations.mlInference.configured : true;

  return (
    <div>
      <PageHeader
        kicker="Crop Health Scanner · Tomato, Potato & Apple"
        title="Crop Health Scanner"
        description="Capture a live leaf photo or upload from your gallery. Automated disease classification runs through the dedicated MobileNetV2 ML inference endpoint when connected."
      />

      {mlReady && mlHealth ? (
        <div className="mb-6 p-4 bg-[#ECFDF3] border border-[#BBF7D0] rounded-xl flex items-start gap-3 text-sm text-[#14532D] surface-card">
          <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-semibold">ML inference model ready · {mlHealth.modelVersion}</p>
            <p className="text-xs leading-relaxed">
              Supported crops: {mlHealth.supportedCrops.join(', ')}
              {mlHealth.cropClassCounts && Object.keys(mlHealth.cropClassCounts).length > 0
                ? ` (${Object.entries(mlHealth.cropClassCounts)
                    .map(([cropName, count]) => `${cropName}: ${count}`)
                    .join(' · ')})`
                : ''}{' '}
              · Uncertainty gate threshold: {Math.round(mlHealth.confidenceThreshold * 100)}%. Results are decision support, not guaranteed diagnoses.
            </p>
          </div>
        </div>
      ) : mlUnavailable ? (
        <div className="mb-6 p-4 bg-[#F0EFE6] border border-[#D4D6CA] rounded-xl flex items-start justify-between gap-3 text-sm text-[#46564C] surface-card">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-[#143D32] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-[#101C18]">
                {mlHealth?.status === 'model_not_loaded'
                  ? 'FastAPI ML service reachable — trained model weights pending.'
                  : mlHealth?.status === 'unreachable'
                    ? 'ML inference service is currently unreachable.'
                    : 'Automated disease detection is currently being configured.'}
              </p>
              <p className="text-xs leading-relaxed">
                {mlHealth?.message ||
                  'Your image can be prepared for analysis, but a verified ML diagnosis is not yet available. Live camera capture, file validation, and secure backend routing remain active without fabricating predictions.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={checkHealth}
            disabled={checkingHealth}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#143D32] bg-white border border-[#D4D6CA] rounded-lg hover:border-[#143D32] disabled:opacity-60 shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${checkingHealth ? 'animate-spin' : ''}`} />
            {checkingHealth ? 'Checking...' : 'Check status'}
          </button>
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Crop Selection, Capture/Upload & Analysis */}
        <div className="lg:col-span-7 space-y-5">
          {/* Step 1: Crop Selector (Initial ML Crops) */}
          <div className="bg-white border border-[#E2E3D9] rounded-xl p-6 surface-card">
            <div className="flex items-center justify-between gap-2 mb-3">
              <p className="text-xs font-semibold text-[#101C18]">01. Select Target Crop</p>
              <span className="text-xs text-[#56665C]">Initial ML Development Scope</span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {INITIAL_ML_CROPS.map((item) => {
                const active = selectedCrop === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id !== selectedCrop) {
                        setSelectedCrop(item.id);
                        setResultReport(null);
                        setExplanation(null);
                        setExplainError(null);
                        setError(null);
                        setConfigNotice(null);
                      }
                    }}
                    className={`p-3 rounded-lg border text-left cursor-pointer crop-card ${
                      active
                        ? 'bg-[#143D32] text-white border-[#143D32] crop-card-selected'
                        : 'bg-[#F7F6EF] text-[#101C18] border-[#D4D6CA] hover:border-[#143D32]'
                    }`}
                  >
                    <p className="text-sm font-semibold">{item.label}</p>
                    <p className={`text-[11px] mt-0.5 hidden sm:block leading-snug ${active ? 'text-[#D6E3DA]' : 'text-[#56665C]'}`}>
                      {item.note.split('·')[1]?.trim()}
                    </p>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-[#78877D] mt-3">
              Expandable architecture: additional crops will be unlocked after dataset validation.
            </p>
          </div>

          {/* Step 2: Camera or Gallery Input */}
          <div className="bg-white border border-[#E2E3D9] rounded-xl p-6 space-y-5 surface-card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-semibold text-[#101C18]">02. Capture or Upload Leaf Image</p>
              <div className="inline-flex items-center p-1 bg-[#EAEBE2] border border-[#E2E3D9] rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setMode('upload');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                    mode === 'upload' ? 'bg-white text-[#143D32] shadow-sm' : 'text-[#56665C] hover:text-[#101C18]'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  Gallery
                </button>
                <button
                  type="button"
                  onClick={() => setMode('camera')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                    mode === 'camera' ? 'bg-white text-[#143D32] shadow-sm' : 'text-[#56665C] hover:text-[#101C18]'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5" />
                  Camera
                </button>
              </div>
            </div>

            {!previewUrl && mode === 'upload' && (
              <label className="block border border-dashed border-[#BFC4B6] rounded-xl p-9 text-center hover:border-[#143D32] transition-colors cursor-pointer bg-[#FBFBF7]">
                <Upload className="w-7 h-7 mx-auto text-[#143D32] mb-3" />
                <p className="text-sm font-semibold text-[#101C18]">
                  Choose a {selectedCrop} leaf photograph from your device
                </p>
                <p className="text-xs text-[#56665C] mt-1">
                  JPG, JPEG, PNG, or WebP · Max 8 MB
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
            )}

            {!previewUrl && mode === 'camera' && (
              <div className="space-y-4">
                {!cameraActive ? (
                  <div className="border border-dashed border-[#BFC4B6] rounded-xl p-8 text-center bg-[#FBFBF7] space-y-3">
                    <Camera className="w-7 h-7 mx-auto text-[#143D32]" />
                    <p className="text-sm font-semibold text-[#101C18]">
                      Live camera preview
                    </p>
                    <p className="text-xs text-[#56665C] max-w-sm mx-auto leading-relaxed">
                      Camera permission is requested only after you click below. On phones, the rear camera opens by default.
                    </p>
                    <button
                      type="button"
                      disabled={cameraStarting}
                      onClick={() => startCamera('environment')}
                      className="px-5 py-2.5 text-sm font-semibold bg-[#143D32] text-white rounded-lg hover:bg-[#245B45] btn-depth disabled:opacity-60 cursor-pointer"
                    >
                      {cameraStarting ? 'Starting Camera...' : 'Start Live Camera'}
                    </button>
                    {cameraError && (
                      <div className="mt-3 p-3 text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-left flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{cameraError}</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="relative rounded-xl overflow-hidden bg-[#101C18] aspect-[4/3]">
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
                      />
                      <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/65 to-transparent flex items-center justify-between text-xs text-white">
                        <span>{facingMode === 'environment' ? 'Rear camera active' : 'Front camera active'}</span>
                        <span>Hold steady · natural light</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={capturePhoto}
                        className="flex-1 py-2.5 px-4 text-sm font-semibold bg-[#143D32] text-white rounded-lg hover:bg-[#245B45] btn-depth cursor-pointer"
                      >
                        Capture Photograph
                      </button>
                      {hasMultipleCameras && (
                        <button
                          type="button"
                          onClick={switchCamera}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border border-[#D4D6CA] bg-white rounded-lg hover:border-[#143D32] cursor-pointer"
                        >
                          <RefreshCw className="w-4 h-4" />
                          Switch Lens
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={stopCamera}
                        className="px-4 py-2.5 text-sm font-medium text-[#56665C] hover:text-[#101C18] cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {previewUrl && (
              <div className="space-y-3">
                <div className="rounded-xl overflow-hidden border border-[#E2E3D9] bg-[#F0EFE6] max-h-80">
                  <img
                    src={previewUrl}
                    alt={`Prepared ${selectedCrop} leaf preview`}
                    className="w-full max-h-80 object-contain"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#56665C]">
                  <span className="truncate font-mono">{selectedFile?.name} ({((selectedFile?.size || 0) / 1024).toFixed(0)} KB)</span>
                  <div className="flex items-center gap-4 shrink-0">
                    <button
                      type="button"
                      onClick={handleRetake}
                      className="inline-flex items-center gap-1 font-semibold text-[#143D32] hover:underline cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Retake
                    </button>
                    <label className="inline-flex items-center gap-1 font-semibold text-[#143D32] hover:underline cursor-pointer">
                      <Upload className="w-3.5 h-3.5" /> Replace
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleFileChange}
                        className="sr-only"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={clearImage}
                      className="inline-flex items-center gap-1 font-semibold text-[#B91C1C] hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Farm Link & Symptom Notes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#ECECE2]">
              {farms.length > 0 && (
                <div>
                  <label className="block text-xs font-medium text-[#46564C] mb-1">Link Farm Plot (Optional)</label>
                  <select
                    value={farmId}
                    onChange={(e) => {
                      setFarmId(e.target.value);
                      const c = crops.find((cr) => cr.farmId === e.target.value);
                      if (c) setCropId(c.id);
                    }}
                    className="w-full px-3 py-2 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg"
                  >
                    {farms.map((f) => (
                      <option key={f.id} value={f.id}>{f.name} — {f.district}</option>
                    ))}
                  </select>
                </div>
              )}
              <div className={farms.length > 0 ? '' : 'sm:col-span-2'}>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-[#46564C]">Field Note (Optional)</label>
                  <button
                    type="button"
                    onClick={startVoiceInput}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#143D32] hover:underline cursor-pointer"
                  >
                    {listening ? <MicOff className="w-3.5 h-3.5 text-[#B91C1C]" /> : <Mic className="w-3.5 h-3.5" />}
                    {listening ? 'Listening...' : 'Voice note'}
                  </button>
                </div>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Spots, yellowing, underside moisture..."
                  className="w-full px-3 py-2 text-sm bg-[#F7F6EF] border border-[#D4D6CA] rounded-lg"
                />
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2.5 p-3 text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {configNotice && (
              <div className="p-4 bg-[#FFFBEB] border border-[#FDE68A] rounded-xl space-y-2">
                <p className="text-sm font-semibold text-[#B45309]">ML Inference Service Pending</p>
                <p className="text-xs text-[#4D5D53] leading-relaxed">{configNotice}</p>
                <div className="pt-1 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('/kisan-pathshala')}
                    className="text-xs font-semibold text-[#143D32] hover:underline cursor-pointer"
                  >
                    Read Disease Guides in Pathshala →
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/assistant')}
                    className="text-xs font-semibold text-[#143D32] hover:underline cursor-pointer"
                  >
                    Ask AI Assistant for General Guidance →
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={submitting || !selectedFile}
              onClick={handleAnalyze}
              className="w-full sm:w-auto px-6 py-3 text-sm font-semibold bg-[#143D32] text-white rounded-lg hover:bg-[#245B45] btn-depth disabled:opacity-50 cursor-pointer"
            >
              {submitting
                ? mlReady
                  ? 'Analyzing Leaf...'
                  : 'Validating & Submitting...'
                : mlReady
                  ? 'Analyze Leaf Health'
                  : 'Prepare & Submit Image'}
            </button>
          </div>
        </div>

        {/* Right: Results OR Photo Quality Checklist */}
        <div className="lg:col-span-5 space-y-5">
          {resultReport ? (
            <div className="bg-white border border-[#E2E3D9] rounded-xl p-6 space-y-4 surface-card">
              {resultReport.result.prediction_status === 'uncertain' ||
              resultReport.status === 'needs_review' ? (
                <div className="flex items-center gap-2 text-sm font-semibold text-[#B45309]">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Uncertain — Expert Review Needed</span>
                </div>
              ) : resultReport.status === 'unsupported' ? (
                <div className="flex items-center gap-2 text-sm font-semibold text-[#B91C1C]">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Unsupported Crop</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-sm font-semibold text-[#15803D]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Verified ML Prediction Returned</span>
                </div>
              )}

              <div>
                <p className="text-xs text-[#56665C] font-mono tabular-nums">
                  {resultReport.result.crop} · {resultReport.result.model_version}
                </p>
                <h2 className="font-display text-2xl font-semibold text-[#101C18] mt-1">
                  {resultReport.result.prediction}
                </h2>
                <p className="font-mono text-sm text-[#143D32] tabular-nums mt-1">
                  {resultReport.result.crop_matches === false
                    ? `Selected-crop match probability: ${(resultReport.result.confidence * 100).toFixed(1)}%`
                    : `Model confidence: ${(resultReport.result.confidence * 100).toFixed(1)}%`}
                </p>
                {resultReport.result.second_best_prediction && (
                  <p className="text-xs text-[#56665C] font-mono tabular-nums mt-0.5">
                    Runner-up: {resultReport.result.second_best_prediction.display_name} (
                    {(resultReport.result.second_best_prediction.probability * 100).toFixed(1)}%)
                  </p>
                )}
              </div>

              {(resultReport.result.uncertainty_message ||
                !resultReport.result.supported ||
                resultReport.result.requires_expert_review ||
                resultReport.result.confidence < 0.65) && (
                <div className="p-3.5 bg-[#FFFBEB] border border-[#FDE68A] rounded-lg text-xs text-[#92400E] leading-relaxed">
                  {resultReport.result.uncertainty_message ||
                    'Unable to reliably identify this crop condition. Please upload a clearer image or consult a qualified agricultural expert.'}
                </div>
              )}

              {resultReport.result.top_probabilities && resultReport.result.top_probabilities.length > 0 && (
                <div className="pt-2 border-t border-[#ECECE2] space-y-2">
                  <p className="text-xs font-semibold text-[#101C18]">Top Model Probabilities</p>
                  <div className="space-y-1.5">
                    {resultReport.result.top_probabilities.map((tp) => (
                      <div key={tp.label} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs text-[#4D5D53]">
                          <span className="truncate">{tp.display_name}</span>
                          <span className="font-mono tabular-nums shrink-0">{(tp.probability * 100).toFixed(1)}%</span>
                        </div>
                        <div className="h-1.5 w-full bg-[#ECECE2] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#143D32] rounded-full"
                            style={{ width: `${Math.max(2, Math.round(tp.probability * 100))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {resultReport.result.possible_symptoms.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-[#101C18] mb-1">Possible Symptoms</p>
                  <ul className="list-disc pl-5 text-sm text-[#4D5D53] space-y-1 leading-relaxed">
                    {resultReport.result.possible_symptoms.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              )}
              {resultReport.result.recommended_next_steps.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-[#101C18] mb-1">Recommended Next Steps</p>
                  <ul className="list-disc pl-5 text-sm text-[#4D5D53] space-y-1 leading-relaxed">
                    {resultReport.result.recommended_next_steps.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              )}

              {resultReport.status !== 'unsupported' && (
                <div className="pt-3 border-t border-[#ECECE2] space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-[#101C18]">Explain this report in:</span>
                    {(['en', 'hi', 'mr'] as LanguageCode[]).map((lng) => (
                      <button
                        key={lng}
                        type="button"
                        disabled={explaining}
                        onClick={() => handleExplainResult(lng)}
                        className="px-2.5 py-1 text-xs font-medium bg-[#F7F6EF] border border-[#D4D6CA] rounded-md text-[#143D32] hover:border-[#143D32] disabled:opacity-50 cursor-pointer"
                      >
                        {lng === 'en' ? 'English' : lng === 'hi' ? 'हिन्दी' : 'मराठी'}
                      </button>
                    ))}
                  </div>
                  {explaining && <p className="text-xs text-[#56665C]">Preparing plain-language explanation...</p>}
                  {explainError && <p className="text-xs text-[#B91C1C]">{explainError}</p>}
                  {explanation && (
                    <div className="p-3.5 bg-[#F7F6EF] border border-[#E2E3D9] rounded-lg space-y-1.5">
                      <p className="text-[11px] font-medium text-[#245B45]">
                        Plain-language explanation (does not override ML output)
                      </p>
                      <p className="text-xs text-[#101C18] leading-relaxed whitespace-pre-wrap">{explanation.text}</p>
                    </div>
                  )}
                </div>
              )}

              <p className="text-xs text-[#56665C] pt-2 border-t border-[#ECECE2] leading-relaxed">
                {resultReport.result.reference_source ? `Source: ${resultReport.result.reference_source} · ` : ''}
                Advisory only—never a guaranteed diagnosis. Confirm field decisions with an agricultural extension specialist or KVK.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-[#E2E3D9] rounded-xl p-6 space-y-5 surface-card">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#101C18] mb-2">
                  Image quality checklist
                </h2>
                <p className="text-xs text-[#56665C] leading-relaxed">
                  Clear leaf photographs improve reliability when your trained MobileNetV2 service connects.
                </p>
              </div>
              <ul className="space-y-2.5 text-sm text-[#4D5D53] list-disc pl-5 leading-relaxed">
                <li>Photograph one leaf at a time in soft, diffused morning or shade light.</li>
                <li>Keep the lens 15–20 cm away so spots, rings, and edges stay crisp.</li>
                <li>Avoid heavy shadows, direct harsh glare, or blurry motion shots.</li>
                <li>Capture both upper and lower leaf surfaces when fungal powder is suspected.</li>
              </ul>

              <div className="pt-4 border-t border-[#ECECE2] space-y-2">
                <p className="text-xs font-semibold text-[#101C18]">When ML Inference Is Ready</p>
                <p className="text-xs text-[#56665C] leading-relaxed">
                  Predictions from your independently trained model will display disease name, confidence score, possible symptoms, preventive steps, and explicit uncertainty warnings for unsupported or low-confidence images.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
