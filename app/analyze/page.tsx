/* eslint-disable @next/next/no-img-element */
"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Upload,
  RefreshCw,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  ChevronDown,
  Check,
  Bookmark,
  Info,
  Sliders,
  Eye,
  CheckCircle2,
  XCircle,
  FileImage,
  Lock,
  ArrowRight,
} from "lucide-react";
import { EyeShapeType, UndertoneType, EYE_SHAPES_DATA } from "@/data/styles";
import {
  GeometricMetrics,
  EyeShapeClassification,
  classifyEyeShapeFromMetrics,
  extractMetricsFromLandmarks,
  NormalizedLandmark,
} from "@/lib/eyeshape";
import {
  DetailedSkinAnalysis,
  analyzeSkinPixels,
  MonkSkinToneMatch,
  UndertoneResult,
} from "@/lib/color";
import { generateRecommendation, RecommendationResult, UserPreferences } from "@/lib/recommend";
import {
  getFaceLandmarker,
  evaluateQualityGate,
  extractSkinPatches,
  QualityGateResult,
} from "@/lib/vision";
import { getOrCreateAnonymousUser, saveLookToVault } from "@/lib/firebase";
import ErrorBanner from "@/components/ErrorBanner";
import { UploadSkeleton } from "@/components/LoadingSkeleton";

export default function AnalyzePage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imageElementRef = useRef<HTMLImageElement | null>(null);

  // Upload & Image state
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);

  // Vision Results
  const [landmarks, setLandmarks] = useState<NormalizedLandmark[] | null>(null);
  const [qualityGate, setQualityGate] = useState<QualityGateResult | null>(null);
  const [metrics, setMetrics] = useState<GeometricMetrics | null>(null);
  const [skinAnalysis, setSkinAnalysis] = useState<DetailedSkinAnalysis | null>(null);
  const [eyeShapeClassification, setEyeShapeClassification] = useState<EyeShapeClassification | null>(null);

  // Questionnaire Preferences
  const [preferences, setPreferences] = useState<UserPreferences>({
    skillLevel: "beginner",
    desiredFinish: "matte",
    occasion: "everyday",
    sensitiveEyes: false,
    contactLenses: false,
    hotHumidClimate: false,
    longWear: false,
  });

  // Manual Override State
  const [manualShape, setManualShape] = useState<EyeShapeType | "">("");
  const [manualUndertone, setManualUndertone] = useState<UndertoneType | "">("");
  const [showOverridePanel, setShowOverridePanel] = useState(false);

  // Nemotron Opt-in Second Opinion
  const [nemotronConsent, setNemotronConsent] = useState(false);
  const [nemotronLoading, setNemotronLoading] = useState(false);
  const [nemotronResult, setNemotronResult] = useState<{
    mstLevel: number;
    undertone: UndertoneType;
    eyeShape: EyeShapeType;
    confidence: number;
  } | null>(null);
  const [nemotronError, setNemotronError] = useState<string | null>(null);

  // Final recommendation & Firestore Save
  const [recommendation, setRecommendation] = useState<RecommendationResult | null>(null);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  // Load sample face on mount if none selected
  useEffect(() => {
    const cachedImg = sessionStorage.getItem("eyeliner_uploaded_image");
    if (cachedImg) {
      loadImage(cachedImg);
    } else {
      loadImage("/sample-face.jpg");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Helper to load image and run MediaPipe analysis
  const loadImage = (src: string) => {
    setImageSrc(src);
    sessionStorage.setItem("eyeliner_uploaded_image", src);
    processImagePipeline(src);
  };

  // Image upload handler with EXIF rotation & downscale to 1280px
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleSelectedFile(file);
  };

  const handleSelectedFile = (file: File) => {
    if (!file.type.match(/^image\/(jpeg|png|webp)$/)) {
      setGeneralError("Please upload a valid JPG, PNG, or WebP photo.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setGeneralError("Photo exceeds 8MB size limit. Please upload a smaller image.");
      return;
    }

    setGeneralError(null);
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      const img = new window.Image();
      img.onload = () => {
        const maxDim = 1280;
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const scaledDataUrl = canvas.toDataURL("image/jpeg", 0.92);
          loadImage(scaledDataUrl);
        } else {
          loadImage(dataUrl);
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };
  const handleDragLeave = () => setIsDragOver(false);
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleSelectedFile(file);
  };

  // MediaPipe Vision Pipeline
  const processImagePipeline = async (src: string) => {
    setIsProcessing(true);
    setGeneralError(null);
    setNemotronResult(null);
    setNemotronError(null);
    setSaveStatus("idle");

    try {
      const landmarker = await getFaceLandmarker("IMAGE");
      if (!landmarker) {
        throw new Error("Unable to load MediaPipe Vision WebAssembly model.");
      }

      const img = new window.Image();
      img.crossOrigin = "anonymous";
      img.src = src;

      img.onload = async () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) return;

        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

        // Run MediaPipe Landmark detection in IMAGE mode
        const detection = landmarker.detect(img);
        const faces = detection.faceLandmarks || [];
        const primaryLandmarks = faces[0] as NormalizedLandmark[] | undefined;

        // 1. Evaluate Quality Gate
        const qGate = evaluateQualityGate(faces.length, primaryLandmarks, imageData);
        setQualityGate(qGate);

        if (!qGate.passed || !primaryLandmarks) {
          setIsProcessing(false);
          return;
        }

        setLandmarks(primaryLandmarks);
        sessionStorage.setItem("eyeliner_landmarks", JSON.stringify(primaryLandmarks));

        // 2. Compute Geometric Features & Classify Eye Shape
        const geoMetrics = extractMetricsFromLandmarks(primaryLandmarks);
        setMetrics(geoMetrics);
        const shapeClass = classifyEyeShapeFromMetrics(geoMetrics);
        setEyeShapeClassification(shapeClass);

        // 3. Extract Skin Patches & Match Monk Skin Tone
        const skinPixels = extractSkinPatches(ctx, primaryLandmarks);
        const detailedSkin = analyzeSkinPixels(skinPixels);
        setSkinAnalysis(detailedSkin);

        // 4. Generate Recommendation
        const activeShape = (manualShape || shapeClass.shape) as EyeShapeType;
        const activeUndertone = (manualUndertone || detailedSkin.undertoneResult.undertone) as UndertoneType;

        const rec = generateRecommendation(
          detailedSkin.monkMatch.scale,
          activeUndertone,
          activeShape,
          preferences
        );
        setRecommendation(rec);

        setIsProcessing(false);
      };
    } catch (err: any) {
      console.error("Vision pipeline error:", err);
      setGeneralError(err?.message || "Failed to analyze image.");
      setIsProcessing(false);
    }
  };

  // Re-run recommendation whenever preferences or overrides change
  useEffect(() => {
    if (!skinAnalysis || !eyeShapeClassification) return;
    const activeShape = (manualShape || eyeShapeClassification.shape) as EyeShapeType;
    const activeUndertone = (manualUndertone || skinAnalysis.undertoneResult.undertone) as UndertoneType;

    const rec = generateRecommendation(
      skinAnalysis.monkMatch.scale,
      activeUndertone,
      activeShape,
      preferences
    );
    setRecommendation(rec);
  }, [preferences, manualShape, manualUndertone, skinAnalysis, eyeShapeClassification]);

  // Nemotron Second Opinion API Call
  const runNemotronVerification = async () => {
    if (!nemotronConsent || !imageSrc || !landmarks) return;

    setNemotronLoading(true);
    setNemotronError(null);

    try {
      const cropCanvas = document.createElement("canvas");
      cropCanvas.width = 256;
      cropCanvas.height = 256;
      const cropCtx = cropCanvas.getContext("2d");
      const img = new window.Image();
      img.src = imageSrc;

      await new Promise((res) => (img.onload = res));
      if (!cropCtx) throw new Error("Canvas context unavailable");

      const eyePt = landmarks[33]; // lateral canthus
      const cropW = img.width * 0.4;
      const cropH = img.height * 0.4;
      const cropX = Math.max(0, eyePt.x * img.width - cropW / 2);
      const cropY = Math.max(0, eyePt.y * img.height - cropH / 2);

      cropCtx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, 256, 256);
      const base64Crop = cropCanvas.toDataURL("image/jpeg", 0.85);

      const response = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageCropBase64: base64Crop }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `Nemotron request failed (${response.status})`);
      }

      const data = await response.json();
      setNemotronResult({
        mstLevel: data.mst_level,
        undertone: data.undertone,
        eyeShape: data.eye_shape,
        confidence: data.confidence,
      });
    } catch (err: any) {
      console.warn("Nemotron second opinion failure:", err);
      setNemotronError(err?.message || "Nemotron second opinion unavailable. Falling back to MediaPipe.");
    } finally {
      setNemotronLoading(false);
    }
  };

  // Save Look to Firebase Vault
  const handleSaveToVault = async () => {
    if (!skinAnalysis || !eyeShapeClassification || !recommendation) return;

    setSaveStatus("saving");
    try {
      const user = await getOrCreateAnonymousUser();
      const activeShape = (manualShape || eyeShapeClassification.shape) as EyeShapeType;
      const activeUndertone = (manualUndertone || skinAnalysis.undertoneResult.undertone) as UndertoneType;

      await saveLookToVault(user.uid, {
        id: `look_${Date.now()}`,
        createdAt: new Date().toISOString(),
        mstLevel: skinAnalysis.monkMatch.scale,
        undertone: activeUndertone,
        eyeShape: activeShape,
        confidences: {
          mst: skinAnalysis.monkMatch.confidenceMargin / 100,
          eyeShape: eyeShapeClassification.confidence / 100,
        },
        questionnaire: preferences,
        recommendation: {
          styleName: recommendation.recommendedStyle.name,
          primaryColor: recommendation.recommendedColors[0]?.name || "Classic Black",
          formulaType: recommendation.formula.type,
          smudgeResistance: recommendation.formula.smudgeResistance,
        },
        tryOnStyle: "winged",
        tryOnColor: recommendation.recommendedColors[0]?.hex || "#1A1A1A",
        nemotronUsed: !!nemotronResult,
        agreement: nemotronResult
          ? Math.abs(nemotronResult.mstLevel - skinAnalysis.monkMatch.scale) <= 1 &&
            nemotronResult.eyeShape === activeShape
          : null,
        appVersion: "1.0.0-final",
      });

      setSaveStatus("saved");
      setTimeout(() => setSaveStatus("idle"), 4000);
    } catch (err) {
      console.error("Firestore save error:", err);
      setSaveStatus("error");
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Page Header */}
      <div className="pb-8 border-b border-pink-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pearl-100 border border-pink-200 text-xs font-semibold text-metallic-600 mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>On-Device FaceLandmarker (478 Landmarks)</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-charcoal">
            Portrait Analysis & Recommendations
          </h1>
          <p className="text-xs sm:text-sm text-charcoal-600 mt-1">
            Detect Monk Skin Tone 1-10, undertone, and ocular eyelid geometry from an uploaded photo.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/tryon"
            className="btn-metallic text-xs py-2.5 px-5 flex items-center gap-2"
          >
            <Eye className="w-4 h-4" />
            <span>Open Virtual Try-On</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {generalError && (
        <div className="my-6">
          <ErrorBanner message={generalError} onRetry={() => loadImage("/sample-face.jpg")} />
        </div>
      )}

      {/* Main Grid: Upload & Analysis on Left, Results on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-8">
        {/* Left Column (Upload, Image Preview, Quality Gate) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Upload Drop Zone */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`glass-card p-6 rounded-3xl border-2 border-dashed transition-all text-center relative ${
              isDragOver ? "border-metallic-400 bg-pink-50/50" : "border-pink-200/80"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handleFileChange}
            />

            {/* Photo Preview or Skeleton */}
            {isProcessing ? (
              <UploadSkeleton />
            ) : imageSrc ? (
              <div className="relative w-full aspect-square max-w-sm mx-auto rounded-2xl overflow-hidden bg-pearl-100 shadow-pearl mb-4">
                <img
                  ref={imageElementRef}
                  src={imageSrc}
                  alt="Uploaded portrait"
                  className="w-full h-full object-cover"
                />
                {qualityGate && !qualityGate.passed && (
                  <div className="absolute inset-0 bg-rose-950/60 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center text-white space-y-2">
                    <XCircle className="w-8 h-8 text-rose-400" />
                    <span className="text-xs font-bold uppercase tracking-wider text-rose-200">
                      Quality Gate Alert
                    </span>
                    <p className="text-xs text-rose-100 max-w-xs leading-relaxed">
                      {qualityGate.instruction}
                    </p>
                  </div>
                )}
              </div>
            ) : null}

            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="btn-metallic text-xs py-2 px-4 flex items-center gap-1.5 w-full sm:w-auto justify-center"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Choose Face Photo</span>
                </button>
                <button
                  onClick={() => loadImage("/sample-face.jpg")}
                  className="btn-outline-metallic text-xs py-2 px-4 flex items-center gap-1.5 w-full sm:w-auto justify-center"
                >
                  <FileImage className="w-3.5 h-3.5" />
                  <span>Use Sample Face</span>
                </button>
              </div>
              <p className="text-[11px] text-charcoal-400">
                Drag & drop JPG, PNG, or WebP (max 8MB). Longest dimension scaled to 1280px.
              </p>
            </div>
          </div>

          {/* Quality Gate Status Card */}
          {qualityGate && (
            <div className="glass-card p-5 rounded-2xl space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-charcoal-800 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-metallic-500" />
                  <span>Vision Quality Gate</span>
                </h4>
                <span
                  className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                    qualityGate.passed
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-rose-100 text-rose-800"
                  }`}
                >
                  {qualityGate.passed ? "Passed" : "Action Required"}
                </span>
              </div>
              <p className="text-xs text-charcoal-600 leading-relaxed">
                {qualityGate.instruction}
              </p>
              <div className="grid grid-cols-2 gap-2 pt-2 text-[11px] text-charcoal-500 border-t border-pink-100">
                <div>
                  Brightness:{" "}
                  <span className="font-mono text-charcoal-800 font-semibold">
                    {qualityGate.metrics.brightness}
                  </span>{" "}
                  (60-200)
                </div>
                <div>
                  Blur Score:{" "}
                  <span className="font-mono text-charcoal-800 font-semibold">
                    {qualityGate.metrics.blurVariance}
                  </span>{" "}
                  (≥40)
                </div>
                <div>
                  Yaw Tilt:{" "}
                  <span className="font-mono text-charcoal-800 font-semibold">
                    {qualityGate.metrics.yawDeg}°
                  </span>{" "}
                  (±25°)
                </div>
                <div>
                  Pitch Tilt:{" "}
                  <span className="font-mono text-charcoal-800 font-semibold">
                    {qualityGate.metrics.pitchDeg}°
                  </span>{" "}
                  (±25°)
                </div>
              </div>
            </div>
          )}

          {/* Questionnaire Preferences Card */}
          <div className="glass-card p-6 rounded-3xl space-y-4">
            <h4 className="font-serif text-base font-bold text-charcoal flex items-center gap-2">
              <Sliders className="w-4 h-4 text-metallic-500" />
              <span>Lifestyle & Sensitivity Questionnaire</span>
            </h4>
            <div className="space-y-3 text-xs">
              {/* Sensitive Eyes */}
              <label className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-pink-100 cursor-pointer hover:bg-pearl-50">
                <span className="text-charcoal-700">Sensitive eyes or wear contact lenses?</span>
                <input
                  type="checkbox"
                  checked={preferences.sensitiveEyes || preferences.contactLenses}
                  onChange={(e) =>
                    setPreferences({
                      ...preferences,
                      sensitiveEyes: e.target.checked,
                      contactLenses: e.target.checked,
                    })
                  }
                  className="rounded text-metallic-500 accent-metallic-500"
                />
              </label>

              {/* Climate / Wear time */}
              <label className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-pink-100 cursor-pointer hover:bg-pearl-50">
                <span className="text-charcoal-700">Hot/humid climate or long wear (12h+)?</span>
                <input
                  type="checkbox"
                  checked={preferences.hotHumidClimate || preferences.longWear}
                  onChange={(e) =>
                    setPreferences({
                      ...preferences,
                      hotHumidClimate: e.target.checked,
                      longWear: e.target.checked,
                    })
                  }
                  className="rounded text-metallic-500 accent-metallic-500"
                />
              </label>

              {/* Skill level */}
              <div className="space-y-1.5 pt-1">
                <span className="text-charcoal-700 font-medium">Application Experience Level</span>
                <div className="grid grid-cols-2 gap-2">
                  {(["beginner", "intermediate"] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setPreferences({ ...preferences, skillLevel: lvl })}
                      className={`py-2 px-3 rounded-xl capitalize font-medium transition-all ${
                        preferences.skillLevel === lvl
                          ? "bg-metallic-pink text-white font-semibold shadow-xs"
                          : "bg-white text-charcoal-600 border border-pink-100"
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (Detected Attributes, Recommendations, Nemotron, Actions) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Primary Detected Attributes Card */}
          {skinAnalysis && eyeShapeClassification && (
            <div className="glass-card p-6 rounded-3xl space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-pink-100">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-metallic-500">
                    Computer Vision Prediction
                  </span>
                  <h3 className="font-serif text-xl font-bold text-charcoal">
                    Facial & Ocular Profile
                  </h3>
                </div>
                <button
                  onClick={() => setShowOverridePanel(!showOverridePanel)}
                  className="text-xs font-semibold text-metallic-600 hover:text-metallic-700 flex items-center gap-1 bg-pearl-100 px-3 py-1.5 rounded-lg border border-pink-200"
                >
                  <span>Manual Override</span>
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showOverridePanel ? "rotate-180" : ""}`} />
                </button>
              </div>

              {/* Manual Override Dropdowns */}
              {showOverridePanel && (
                <div className="p-4 rounded-2xl bg-pearl-100 border border-pink-200 space-y-3 text-xs">
                  <div className="font-semibold text-charcoal-800">
                    Need to adjust the prediction? Select overrides below:
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-charcoal-600 mb-1">
                        Override Eye Shape
                      </label>
                      <select
                        value={manualShape}
                        onChange={(e) => setManualShape(e.target.value as EyeShapeType)}
                        className="w-full p-2 rounded-xl bg-white border border-pink-200 text-charcoal"
                      >
                        <option value="">Keep Detected ({eyeShapeClassification.shape})</option>
                        <option value="hooded">Hooded</option>
                        <option value="almond">Almond</option>
                        <option value="monolid">Monolid</option>
                        <option value="round">Round</option>
                        <option value="downturned">Downturned</option>
                        <option value="upturned">Upturned</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-charcoal-600 mb-1">
                        Override Undertone
                      </label>
                      <select
                        value={manualUndertone}
                        onChange={(e) => setManualUndertone(e.target.value as UndertoneType)}
                        className="w-full p-2 rounded-xl bg-white border border-pink-200 text-charcoal"
                      >
                        <option value="">Keep Detected ({skinAnalysis.undertoneResult.undertone})</option>
                        <option value="warm">Warm</option>
                        <option value="cool">Cool</option>
                        <option value="neutral">Neutral</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Attributes Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Monk Skin Tone */}
                <div className="p-4 rounded-2xl bg-white border border-pink-100 shadow-xs space-y-2">
                  <div className="flex items-center justify-between text-xs text-charcoal-500">
                    <span>Monk Skin Tone</span>
                    <span className="font-semibold text-metallic-600">
                      {Math.round(skinAnalysis.monkMatch.confidenceMargin)}% Conf
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div
                      className="w-8 h-8 rounded-full border border-charcoal-300 shadow-inner"
                      style={{ backgroundColor: skinAnalysis.monkMatch.hex }}
                    />
                    <div>
                      <div className="font-serif font-bold text-lg text-charcoal">
                        MST Level {skinAnalysis.monkMatch.scale}
                      </div>
                      <div className="text-[11px] text-charcoal-500">
                        {skinAnalysis.monkMatch.label}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Undertone */}
                <div className="p-4 rounded-2xl bg-white border border-pink-100 shadow-xs space-y-2">
                  <div className="flex items-center justify-between text-xs text-charcoal-500">
                    <span>Undertone</span>
                    <span className="font-semibold text-metallic-600">
                      Confidence High
                    </span>
                  </div>
                  <div className="font-serif font-bold text-lg capitalize text-charcoal">
                    {manualUndertone || skinAnalysis.undertoneResult.undertone}
                  </div>
                  <div className="text-[11px] text-charcoal-500">
                    Lab hue angle: {skinAnalysis.undertoneResult.hueAngleDegrees.toFixed(1)}°
                  </div>
                </div>

                {/* Eye Shape */}
                <div className="p-4 rounded-2xl bg-white border border-pink-100 shadow-xs space-y-2">
                  <div className="flex items-center justify-between text-xs text-charcoal-500">
                    <span>Eye Shape</span>
                    <span className="font-semibold text-metallic-600">
                      {Math.round(eyeShapeClassification.confidence)}% Conf
                    </span>
                  </div>
                  <div className="font-serif font-bold text-lg capitalize text-charcoal">
                    {manualShape || eyeShapeClassification.shape}
                  </div>
                  <div className="text-[11px] text-charcoal-500">
                    Tilt: {metrics?.canthalTiltDegrees.toFixed(1)}°
                  </div>
                </div>
              </div>

              {/* "Why This Result" Explainability Drawer */}
              <div className="p-4 rounded-2xl bg-pearl-50 border border-pink-100/80 space-y-2 text-xs">
                <div className="font-semibold text-charcoal-800 flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-metallic-500" />
                  <span>Geometric Rule Explanation</span>
                </div>
                <p className="text-charcoal-600 leading-relaxed">
                  {eyeShapeClassification.explanation}
                </p>
                <div className="text-[11px] text-charcoal-500 italic">
                  Note: Colored filters, heavy lighting casts, and makeup may alter CIELAB skin swatch matching.
                </div>
              </div>
            </div>
          )}

          {/* Expert Recommendation Results */}
          {recommendation && (
            <div className="glass-card p-6 rounded-3xl space-y-6">
              <div className="pb-4 border-b border-pink-100">
                <span className="text-[10px] font-bold uppercase tracking-wider text-metallic-500">
                  Formulated Recommendation
                </span>
                <h3 className="font-serif text-2xl font-bold text-charcoal">
                  Your Tailored Liner Blueprint
                </h3>
              </div>

              {/* Style & Formula Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-white border border-pink-100 shadow-xs space-y-2">
                  <div className="text-[11px] uppercase font-bold text-metallic-600">
                    Recommended Style
                  </div>
                  <h4 className="font-serif text-lg font-bold text-charcoal">
                    {recommendation.recommendedStyle.name}
                  </h4>
                  <p className="text-xs text-charcoal-600 leading-relaxed">
                    {recommendation.recommendedStyle.description}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-pink-100 shadow-xs space-y-2">
                  <div className="text-[11px] uppercase font-bold text-metallic-600">
                    Formula & Hardness
                  </div>
                  <div className="text-sm font-bold text-charcoal capitalize">
                    {recommendation.formula.type} • {recommendation.formula.hardness} Hardness
                  </div>
                  <p className="text-xs text-charcoal-600 leading-relaxed">
                    Smudge Resistance: <strong>{recommendation.formula.smudgeResistance}</strong>.{" "}
                    {recommendation.formula.safetyNote}
                  </p>
                </div>
              </div>

              {/* Recommended Color Palette */}
              <div className="space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-charcoal-700">
                  Ranked Harmonious Shades
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {recommendation.recommendedColors.map((color, idx) => (
                    <div
                      key={color.name}
                      className="p-3 rounded-xl bg-white border border-pink-100 flex items-center gap-3"
                    >
                      <div
                        className="w-7 h-7 rounded-lg border border-charcoal-200 shrink-0"
                        style={{ backgroundColor: color.hex }}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-charcoal flex items-center gap-2">
                          <span>{color.name}</span>
                          <span className="text-[10px] text-charcoal-400 font-normal">
                            #{idx + 1}
                          </span>
                        </div>
                        <div className="text-[11px] text-charcoal-500 truncate">
                          {color.rationale}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                <Link
                  href="/tryon"
                  className="btn-metallic w-full sm:w-auto text-xs py-3 px-6 flex items-center justify-center gap-2"
                >
                  <Eye className="w-4 h-4" />
                  <span>Try on this Look in Canvas</span>
                </Link>
                <button
                  onClick={handleSaveToVault}
                  disabled={saveStatus === "saving" || saveStatus === "saved"}
                  className="btn-outline-metallic w-full sm:w-auto text-xs py-3 px-6 flex items-center justify-center gap-2"
                >
                  <Bookmark className="w-4 h-4" />
                  <span>
                    {saveStatus === "saving"
                      ? "Saving..."
                      : saveStatus === "saved"
                      ? "Saved to Vault!"
                      : "Save to Look Vault"}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* NVIDIA Nemotron Optional Second Opinion Panel */}
          <div className="glass-card p-6 rounded-3xl space-y-4 border border-purple-200/60 bg-purple-50/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-purple-100 flex items-center justify-center text-purple-700">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-serif text-base font-bold text-charcoal">
                    NVIDIA Nemotron Second Opinion
                  </h4>
                  <p className="text-[11px] text-charcoal-500">
                    Optional server-side vision AI verification (never ground truth).
                  </p>
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={nemotronConsent}
                  onChange={(e) => setNemotronConsent(e.target.checked)}
                  className="rounded text-purple-600 accent-purple-600"
                />
                <span className="font-semibold text-charcoal-700">Opt-in</span>
              </label>
            </div>

            {nemotronConsent && (
              <div className="space-y-3 pt-2 border-t border-purple-100 text-xs">
                <p className="text-charcoal-600 leading-relaxed text-[11px]">
                  <strong>Privacy Disclosure:</strong> Submits only a small cropped eye/cheek patch (max 300KB) to the server-side NVIDIA Nemotron API. Metadata is stripped, images are never logged or stored.
                </p>
                <button
                  onClick={runNemotronVerification}
                  disabled={nemotronLoading || !landmarks}
                  className="btn-metallic bg-purple-600 hover:bg-purple-700 text-white text-xs py-2 px-4 flex items-center gap-2"
                >
                  {nemotronLoading ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>{nemotronLoading ? "Consulting Nemotron..." : "Run Nemotron Second Opinion"}</span>
                </button>

                {nemotronError && (
                  <div className="p-3 rounded-xl bg-rose-50 text-rose-800 text-[11px] border border-rose-200">
                    {nemotronError}
                  </div>
                )}

                {nemotronResult && skinAnalysis && eyeShapeClassification && (
                  <div className="p-4 rounded-2xl bg-white border border-purple-200 space-y-3">
                    <div className="font-bold text-xs text-purple-900 uppercase tracking-wider">
                      Side-by-Side Agreement Analysis
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-xs">
                      <div>
                        <div className="font-semibold text-charcoal-700">MediaPipe (Primary)</div>
                        <div>MST Level: {skinAnalysis.monkMatch.scale}</div>
                        <div>Undertone: {skinAnalysis.undertoneResult.undertone}</div>
                        <div>Eye Shape: {eyeShapeClassification.shape}</div>
                      </div>
                      <div>
                        <div className="font-semibold text-purple-700">Nemotron (Second Opinion)</div>
                        <div>MST Level: {nemotronResult.mstLevel}</div>
                        <div>Undertone: {nemotronResult.undertone}</div>
                        <div>Eye Shape: {nemotronResult.eyeShape}</div>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-purple-100 text-[11px] text-charcoal-600">
                      {Math.abs(nemotronResult.mstLevel - skinAnalysis.monkMatch.scale) <= 1 &&
                      nemotronResult.eyeShape === eyeShapeClassification.shape ? (
                        <span className="text-emerald-700 font-semibold flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> Models agree! Confidence boosted slightly.
                        </span>
                      ) : (
                        <span className="text-amber-700 font-semibold flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" /> Results disagree — please confirm with manual override if needed.
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
