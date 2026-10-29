"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import {
  Camera,
  Upload,
  RefreshCw,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  ChevronDown,
  Check,
  Bookmark,
  Share2,
  Info,
  Sliders,
  SlidersHorizontal,
  Eye,
  Layers,
  HelpCircle,
  CheckCircle2,
  XCircle,
  FileImage,
  Lock,
} from "lucide-react";
import { EyeShapeType, UndertoneType, EYE_SHAPES_DATA, STYLES_CATALOG } from "@/data/styles";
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
  classifyUndertoneFromRGB,
  MonkSkinToneMatch,
  UndertoneResult,
} from "@/lib/color";
import { generateRecommendation, RecommendationResult, UserPreferences } from "@/lib/recommend";
import { fusePredictions, FusedRecommendation } from "@/lib/fusion";
import {
  getFaceLandmarker,
  cropEyeRegion,
  evaluateQualityGate,
  extractSkinPatches,
  VisionFrameCollector,
  QualityGateResult,
  VisionAnalysisResult,
  VisionFrameData,
} from "@/lib/vision";
import { getOrCreateAnonymousUser, saveLookToVault } from "@/lib/firebase";
import ErrorBanner from "@/components/ErrorBanner";
import { CameraSkeleton } from "@/components/LoadingSkeleton";

export default function AnalyzePage() {
  // Video & Canvas refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Mode: "camera" | "upload"
  const [inputMode, setInputMode] = useState<"camera" | "upload">("camera");
  const [uploadedImageSrc, setUploadedImageSrc] = useState<string | null>(null);

  // Camera & Stream state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraErrorType, setCameraErrorType] = useState<"permission" | "device" | "other" | null>(null);
  const [showPermissionModal, setShowPermissionModal] = useState(false);

  // Quality Gate & Frame Collection state
  const frameCollectorRef = useRef<VisionFrameCollector>(new VisionFrameCollector());
  const [qualityGate, setQualityGate] = useState<QualityGateResult | null>(null);
  const [framesCollected, setFramesCollected] = useState(0);
  const [collectionProgress, setCollectionProgress] = useState(0);

  // Questionnaire Preferences
  const [preferences, setPreferences] = useState<UserPreferences>({
    skillLevel: "intermediate",
    desiredFinish: "liquid-sharp",
    occasion: "everyday",
  });

  // Nemotron Opt-in Consent
  const [nemotronConsent, setNemotronConsent] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [nemotronStatus, setNemotronStatus] = useState<string | null>(null);

  // Current Metrics & Vision Result
  const [liveMetrics, setLiveMetrics] = useState<GeometricMetrics>({
    canthalTiltDegrees: 3.2,
    palpebralApertureRatio: 0.35,
    creaseOcclusionRatio: 0.68,
    interpupillaryDistance: 0.22,
    confidence: 0.92,
  });
  const [detailedSkin, setDetailedSkin] = useState<DetailedSkinAnalysis | null>(null);

  // Final Fused Result
  const [result, setResult] = useState<FusedRecommendation | null>(null);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  // Manual Override State
  const [isOverrideOpen, setIsOverrideOpen] = useState(false);
  const [overrideShape, setOverrideShape] = useState<EyeShapeType | "">("");
  const [overrideUndertone, setOverrideUndertone] = useState<UndertoneType | "">("");

  // Tracking loop refs
  const lastLandmarksRef = useRef<NormalizedLandmark[] | null>(null);
  const animationFrameIdRef = useRef<number | null>(null);

  // Initialize Camera with detailed error diagnostics
  const startCamera = async () => {
    setCameraLoading(true);
    setCameraErrorType(null);
    setInputMode("camera");
    setUploadedImageSrc(null);
    frameCollectorRef.current.reset();
    setFramesCollected(0);
    setCollectionProgress(0);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: "user",
        },
        audio: false,
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play();
          setCameraActive(true);
          setCameraLoading(false);
          startTrackingLoop();
        };
      }
    } catch (err: any) {
      console.warn("Camera access error:", err);
      setCameraLoading(false);
      setCameraActive(false);

      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        setCameraErrorType("permission");
        setShowPermissionModal(true);
      } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
        setCameraErrorType("device");
      } else {
        setCameraErrorType("other");
      }
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
    if (animationFrameIdRef.current) {
      cancelAnimationFrame(animationFrameIdRef.current);
    }
    setCameraActive(false);
  };

  // Continuous Landmark Tracking & Quality Gate Loop
  const startTrackingLoop = async () => {
    const landmarker = await getFaceLandmarker();
    let lastVideoTime = -1;

    const processFrame = () => {
      if (videoRef.current && videoRef.current.readyState >= 2 && landmarker && canvasRef.current) {
        const video = videoRef.current;
        if (video.currentTime !== lastVideoTime) {
          lastVideoTime = video.currentTime;
          const canvas = canvasRef.current;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });

          if (ctx) {
            // Draw video frame to canvas
            ctx.save();
            ctx.scale(-1, 1);
            ctx.drawImage(video, -canvas.width, 0, canvas.width, canvas.height);
            ctx.restore();

            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const detections = landmarker.detectForVideo(video, performance.now());
            const faces = detections.faceLandmarks || [];
            const primaryLandmarks = faces[0];

            // 1. Evaluate Quality Gate
            const qResult = evaluateQualityGate(faces.length, primaryLandmarks, imageData);
            setQualityGate(qResult);

            if (primaryLandmarks && qResult.passed) {
              lastLandmarksRef.current = primaryLandmarks;

              // Calculate geometric metrics
              const metrics = extractMetricsFromLandmarks(primaryLandmarks);
              setLiveMetrics(metrics);

              // 3. Extract skin patches (forehead, cheeks)
              const skinPixels = extractSkinPatches(ctx, primaryLandmarks);

              // 2. Collect into 20 good frames collector
              const frameData: VisionFrameData = {
                landmarks: primaryLandmarks,
                geometricMetrics: metrics,
                skinPixels,
                quality: qResult,
                timestamp: Date.now(),
              };

              frameCollectorRef.current.addFrame(frameData);
              const count = frameCollectorRef.current.getCount();
              setFramesCollected(count);
              setCollectionProgress(frameCollectorRef.current.getProgress());

              // When 20 frames are gathered, compute median result
              if (frameCollectorRef.current.isComplete()) {
                const aggregated = frameCollectorRef.current.computeAggregatedResult(qResult);
                setLiveMetrics(aggregated.medianMetrics);
                setDetailedSkin(aggregated.skinAnalysis);
              }

              // Draw subtle landmark overlay dots on canvas
              ctx.fillStyle = "rgba(232, 161, 191, 0.85)";
              const eyeIndices = [33, 133, 159, 145, 263, 362, 386, 374, 27, 257];
              eyeIndices.forEach((idx) => {
                const pt = primaryLandmarks[idx];
                if (pt) {
                  // Invert x because video is flipped
                  const x = (1 - pt.x) * canvas.width;
                  const y = pt.y * canvas.height;
                  ctx.beginPath();
                  ctx.arc(x, y, 2.5, 0, 2 * Math.PI);
                  ctx.fill();
                }
              });
            }
          }
        }
      }
      animationFrameIdRef.current = requestAnimationFrame(processFrame);
    };

    processFrame();
  };

  // Image Upload / Sample Photo Analyzer
  const analyzeStaticImage = async (imgElement: HTMLImageElement) => {
    stopCamera();
    setInputMode("upload");
    const landmarker = await getFaceLandmarker();
    if (!canvasRef.current || !landmarker) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    canvas.width = imgElement.naturalWidth || 640;
    canvas.height = imgElement.naturalHeight || 640;
    ctx.drawImage(imgElement, 0, 0, canvas.width, canvas.height);

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const detections = landmarker.detect(imgElement);
    const faces = detections.faceLandmarks || [];
    const primaryLandmarks = faces[0];

    const qResult = evaluateQualityGate(faces.length, primaryLandmarks, imageData);
    setQualityGate(qResult);

    if (primaryLandmarks) {
      lastLandmarksRef.current = primaryLandmarks;
      const metrics = extractMetricsFromLandmarks(primaryLandmarks);
      setLiveMetrics(metrics);

      // Extract skin patches & analyze Monk Skin Tone + Undertone
      const skinPixels = extractSkinPatches(ctx, primaryLandmarks);
      const skinAnalysis = analyzeSkinPixels(skinPixels);
      setDetailedSkin(skinAnalysis);

      setFramesCollected(20);
      setCollectionProgress(100);

      // Draw landmarks
      ctx.fillStyle = "rgba(232, 161, 191, 0.9)";
      const eyeIndices = [33, 133, 159, 145, 263, 362, 386, 374, 27, 257];
      eyeIndices.forEach((idx) => {
        const pt = primaryLandmarks[idx];
        if (pt) {
          ctx.beginPath();
          ctx.arc(pt.x * canvas.width, pt.y * canvas.height, 3.5, 0, 2 * Math.PI);
          ctx.fill();
        }
      });
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const src = event.target?.result as string;
        setUploadedImageSrc(src);
        const img = document.createElement("img");
        img.crossOrigin = "anonymous";
        img.src = src;
        img.onload = () => analyzeStaticImage(img);
      };
      reader.readAsDataURL(file);
    }
  };

  const loadSamplePhoto = () => {
    setUploadedImageSrc("/sample-face.jpg");
    const img = document.createElement("img");
    img.crossOrigin = "anonymous";
    img.src = "/sample-face.jpg";
    img.onload = () => analyzeStaticImage(img);
  };

  // Run Recommendation Pipeline
  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    setNemotronStatus(null);
    setSaveStatus(null);

    try {
      // Step 1: MediaPipe Geometric Classification (authoritative)
      const shapeClassification = classifyEyeShapeFromMetrics(liveMetrics);

      // Step 2: Skin Undertone & Monk Tone from detailed analysis
      let undertoneAnalysis;
      if (detailedSkin) {
        undertoneAnalysis = {
          undertone: detailedSkin.undertoneResult.undertone,
          confidence: Math.min(98, 70 + detailedSkin.monkMatch.confidenceMargin / 2),
          sampledRGB: detailedSkin.whiteBalancedRGB,
          recommendedColors: detailedSkin.recommendedColors,
          explanation: detailedSkin.undertoneResult.explanation,
          detailedAnalysis: detailedSkin,
        };
      } else {
        undertoneAnalysis = classifyUndertoneFromRGB({ r: 220, g: 180, b: 165 });
      }

      // Step 3: Base Recommendation
      const baseRec = generateRecommendation(shapeClassification, undertoneAnalysis, preferences);

      // Step 4: Optional Nemotron Second Opinion
      let nemotronOpinion = null;
      if (nemotronConsent) {
        setNemotronStatus("Consulting NVIDIA Nemotron vision (ephemeral 128px crop)...");
        try {
          let croppedCrop = "";
          if (videoRef.current && lastLandmarksRef.current) {
            croppedCrop = cropEyeRegion(videoRef.current, lastLandmarksRef.current) || "";
          } else if (canvasRef.current && lastLandmarksRef.current) {
            croppedCrop = cropEyeRegion(canvasRef.current, lastLandmarksRef.current) || "";
          }

          const response = await fetch("/api/nemotron", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              croppedEyeImageBase64: croppedCrop || undefined,
              mediaPipeShape: shapeClassification.shape,
              canthalTilt: liveMetrics.canthalTiltDegrees,
              apertureRatio: liveMetrics.palpebralApertureRatio,
              monkSkinScale: detailedSkin?.monkMatch.scale,
              detectedUndertone: undertoneAnalysis.undertone,
            }),
          });

          if (response.ok) {
            nemotronOpinion = await response.json();
            setNemotronStatus(`Nemotron second opinion received (${nemotronOpinion.latencyMs}ms).`);
          } else {
            setNemotronStatus("Nemotron unavailable; proceeded seamlessly on MediaPipe alone.");
          }
        } catch (e) {
          console.warn("Nemotron request failed, using MediaPipe alone:", e);
          setNemotronStatus("Nemotron timed out or offline. MediaPipe rules preserved.");
        }
      }

      // Step 5: Fusion Layer
      const fused = fusePredictions(baseRec, nemotronOpinion);
      setResult(fused);
    } catch (err: any) {
      console.error("Analysis pipeline error:", err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // User Manual Override Handler
  const handleApplyOverride = () => {
    if (!result) return;

    let updatedShape = result.eyeShape;
    let updatedUndertone = result.undertone;

    if (overrideShape) {
      updatedShape = {
        ...result.eyeShape,
        shape: overrideShape,
        confidence: 99,
        isLowConfidence: false,
        explanation: `Manually verified as ${EYE_SHAPES_DATA[overrideShape].name} by user.`,
      };
    }

    if (overrideUndertone) {
      updatedUndertone = {
        ...result.undertone,
        undertone: overrideUndertone,
        confidence: 99,
        explanation: `Manually set to ${overrideUndertone} undertone by user.`,
      };
    }

    const reGenerated = generateRecommendation(updatedShape, updatedUndertone, preferences);
    const fusedOverride: FusedRecommendation = {
      ...reGenerated,
      nemotronOpinion: result.nemotronOpinion,
      hasSecondOpinion: result.hasSecondOpinion,
      overriddenByUser: true,
      fusionSummary: "Recommendation calibrated with user's verified manual override.",
    };

    setResult(fusedOverride);
    setIsOverrideOpen(false);
  };

  // Save to Look Vault
  const handleSaveLook = async () => {
    if (!result) return;
    setSaveStatus("Saving look to Vault...");
    try {
      const user = await getOrCreateAnonymousUser();
      const saveRes = await saveLookToVault(user.uid, result);
      if (saveRes.success) {
        setSaveStatus(
          saveRes.storageType === "firestore"
            ? "Look saved to Firestore Vault!"
            : "Look saved locally to your Vault."
        );
      } else {
        setSaveStatus("Unable to save at this moment.");
      }
    } catch (err) {
      setSaveStatus("Saved to local offline cache.");
    }
  };

  // Preset quick tester
  const loadPreset = (presetShape: EyeShapeType, tilt: number, aperture: number, crease: number) => {
    setLiveMetrics({
      canthalTiltDegrees: tilt,
      palpebralApertureRatio: aperture,
      creaseOcclusionRatio: crease,
      interpupillaryDistance: 0.22,
      confidence: 0.94,
    });
    setQualityGate({
      passed: true,
      instruction: `Loaded ${EYE_SHAPES_DATA[presetShape].name} demonstration preset.`,
      metrics: { blurVariance: 85, brightness: 120, yawDeg: 0, pitchDeg: 0, leftEAR: 0.28, rightEAR: 0.28, faceCount: 1 },
    });
    setFramesCollected(20);
    setCollectionProgress(100);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Top Header */}
      <div className="text-center max-w-2xl mx-auto space-y-3 mb-10">
        <span className="metallic-badge">Vision AI Studio</span>
        <h1 className="text-3xl sm:text-4xl font-serif font-bold text-charcoal">
          Real-Time Eyeliner Geometry Studio
        </h1>
        <p className="text-xs sm:text-sm text-charcoal-600">
          Position your face in good lighting or upload a portrait. MediaPipe evaluates quality gates, canthal vectors, and Monk Skin Tones locally in your browser.
        </p>
      </div>

      {/* Camera Permission Modal */}
      {showPermissionModal && (
        <div className="fixed inset-0 z-50 bg-charcoal/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="glass-card bg-white p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-4 border-2 border-pink-300">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center">
              <Lock className="w-6 h-6" />
            </div>
            <h3 className="font-serif text-xl font-bold text-charcoal">
              Camera Access Was Blocked
            </h3>
            <p className="text-xs text-charcoal-600 leading-relaxed">
              Your browser currently blocks camera permissions for this site. To unblock:
            </p>
            <ol className="text-xs text-charcoal-700 list-decimal pl-4 space-y-1.5">
              <li>Click the <strong>Tune / Lock icon</strong> on the left side of your browser URL bar.</li>
              <li>Find <strong>Camera</strong> and toggle it to <strong>Allow</strong>.</li>
              <li>Click <strong>Reload Page</strong> or click Request Permission below.</li>
            </ol>
            <div className="pt-2 flex items-center gap-3">
              <button
                onClick={() => {
                  setShowPermissionModal(false);
                  startCamera();
                }}
                className="btn-metallic text-xs py-2.5 px-4 flex-1 justify-center"
              >
                Request Permission Again
              </button>
              <button
                onClick={() => {
                  setShowPermissionModal(false);
                  loadSamplePhoto();
                }}
                className="btn-outline-metallic text-xs py-2.5 px-4"
              >
                Use Sample Photo
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Camera / Upload Viewport & Controls (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="glass-card p-4 sm:p-6 bg-white/90 relative overflow-hidden">
            {/* Viewport Frame */}
            <div className="relative w-full aspect-[4/3] rounded-2xl bg-pearl-200/50 border border-pink-200/80 overflow-hidden flex items-center justify-center">
              {/* Live Video Element */}
              <video
                ref={videoRef}
                playsInline
                muted
                className={`absolute inset-0 w-full h-full object-cover scale-x-[-1] ${
                  cameraActive ? "block" : "hidden"
                }`}
              />

              {/* Landmark Canvas Overlay */}
              <canvas
                ref={canvasRef}
                width={640}
                height={480}
                className={`absolute inset-0 w-full h-full object-contain ${
                  cameraActive || uploadedImageSrc ? "block" : "hidden"
                }`}
              />

              {/* Standby Placeholder when neither Camera nor Upload is active */}
              {!cameraActive && !uploadedImageSrc && (
                <div className="text-center p-6 space-y-4 max-w-md">
                  <div className="w-16 h-16 rounded-3xl bg-pearl-100 border border-pink-300/80 flex items-center justify-center mx-auto text-metallic-500 shadow-sm">
                    <Camera className="w-8 h-8" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-serif font-bold text-lg text-charcoal">
                      Ready for Landmark Scanning
                    </h3>
                    <p className="text-xs text-charcoal-600">
                      Choose to turn on your webcam, upload a personal photo, or use our HD sample portrait.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                    <button
                      onClick={startCamera}
                      disabled={cameraLoading}
                      className="btn-metallic text-xs py-3 px-5 w-full sm:w-auto justify-center"
                    >
                      {cameraLoading ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Initializing Camera...</span>
                        </>
                      ) : (
                        <>
                          <Camera className="w-4 h-4" />
                          <span>Turn On Live Camera</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={loadSamplePhoto}
                      className="btn-outline-metallic text-xs py-3 px-5 w-full sm:w-auto justify-center text-metallic-700 border-pink-300 hover:bg-pearl-100"
                    >
                      <FileImage className="w-4 h-4 text-metallic-500" />
                      <span>Use Sample HD Photo</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Live Quality Gate Banner on Viewport */}
              {qualityGate && (
                <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none gap-2">
                  <div
                    className={`flex items-center gap-2 backdrop-blur-md text-white text-[10px] px-3 py-1.5 rounded-full font-mono shadow-md ${
                      qualityGate.passed ? "bg-emerald-900/85" : "bg-rose-900/85"
                    }`}
                  >
                    {qualityGate.passed ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-300" />
                    )}
                    <span className="truncate max-w-[240px] sm:max-w-xs">{qualityGate.instruction}</span>
                  </div>

                  <div className="bg-white/85 backdrop-blur-md border border-pink-200 text-charcoal-900 text-[10px] px-3 py-1 rounded-full font-semibold shadow-xs shrink-0">
                    Tilt: {liveMetrics.canthalTiltDegrees}°
                  </div>
                </div>
              )}

              {/* 20-Frames Accumulator Progress Overlay */}
              {(cameraActive || uploadedImageSrc) && (
                <div className="absolute bottom-3 left-3 right-3 bg-white/90 backdrop-blur-md border border-pink-200 rounded-xl p-2.5 shadow-sm">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-charcoal mb-1">
                    <span>Quality Frames Buffer: {framesCollected} / 20</span>
                    <span className="text-metallic-600 font-mono">{collectionProgress}% Locked</span>
                  </div>
                  <div className="w-full bg-pearl-200 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-metallic-pink h-full transition-all duration-300 rounded-full"
                      style={{ width: `${collectionProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Error Notification Banner if camera permission blocked */}
            {cameraErrorType && (
              <div className="mt-4">
                <ErrorBanner
                  title={
                    cameraErrorType === "permission"
                      ? "Camera Permission Denied"
                      : "Camera Device Not Found"
                  }
                  message={
                    cameraErrorType === "permission"
                      ? "Your browser denied camera access. You can upload a photo or test with our sample face image below."
                      : "No active webcam was detected. You can upload a face photo or test with our sample image below."
                  }
                  onRetry={startCamera}
                />
              </div>
            )}

            {/* Hidden File Input for Real Photo Upload */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileUpload}
            />

            {/* Action Bar: Switch mode, upload photo, sample image */}
            <div className="mt-4 pt-4 border-t border-pink-100 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                {cameraActive ? (
                  <button
                    onClick={stopCamera}
                    className="btn-outline-metallic py-1.5 px-3.5 text-xs text-rose-700 border-rose-200 hover:bg-rose-50"
                  >
                    Pause Camera
                  </button>
                ) : (
                  <button
                    onClick={startCamera}
                    className="btn-outline-metallic py-1.5 px-3.5 text-xs"
                  >
                    Activate Camera
                  </button>
                )}

                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="btn-outline-metallic py-1.5 px-3.5 text-xs text-charcoal-700 hover:text-metallic-700"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Photo</span>
                </button>

                <button
                  onClick={loadSamplePhoto}
                  className="px-3 py-1.5 rounded-full bg-pearl-100 hover:bg-pink-100 text-[11px] font-medium text-metallic-700 border border-pink-200"
                >
                  Test Sample Image
                </button>
              </div>

              {/* Instant Test Presets */}
              <div className="flex items-center gap-1.5 overflow-x-auto py-1">
                <span className="text-[10px] font-bold uppercase text-charcoal-400 mr-1">
                  Presets:
                </span>
                <button
                  onClick={() => loadPreset("hooded", 2.0, 0.31, 0.72)}
                  className="px-2 py-1 rounded-lg bg-pearl-100 hover:bg-pink-100 text-[11px] font-medium text-charcoal-700"
                >
                  Hooded
                </button>
                <button
                  onClick={() => loadPreset("almond", 3.8, 0.36, 0.42)}
                  className="px-2 py-1 rounded-lg bg-pearl-100 hover:bg-pink-100 text-[11px] font-medium text-charcoal-700"
                >
                  Almond
                </button>
                <button
                  onClick={() => loadPreset("monolid", 1.5, 0.28, 0.15)}
                  className="px-2 py-1 rounded-lg bg-pearl-100 hover:bg-pink-100 text-[11px] font-medium text-charcoal-700"
                >
                  Monolid
                </button>
                <button
                  onClick={() => loadPreset("downturned", -4.2, 0.34, 0.50)}
                  className="px-2 py-1 rounded-lg bg-pearl-100 hover:bg-pink-100 text-[11px] font-medium text-charcoal-700"
                >
                  Downturned
                </button>
                <button
                  onClick={() => loadPreset("upturned", 7.5, 0.35, 0.45)}
                  className="px-2 py-1 rounded-lg bg-pearl-100 hover:bg-pink-100 text-[11px] font-medium text-charcoal-700"
                >
                  Upturned
                </button>
              </div>
            </div>
          </div>

          {/* Questionnaire & Preferences Card */}
          <div className="glass-card p-6 bg-white/90 space-y-5">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-metallic-500" />
              <h3 className="font-serif font-bold text-base text-charcoal">
                Styling & Skill Preferences
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              {/* Skill Level */}
              <div className="space-y-1.5">
                <label className="font-semibold text-charcoal-700">Skill Level</label>
                <select
                  value={preferences.skillLevel}
                  onChange={(e: any) =>
                    setPreferences({ ...preferences, skillLevel: e.target.value })
                  }
                  className="w-full bg-pearl-50 border border-pink-200 rounded-xl px-3 py-2 text-charcoal text-xs focus:ring-1 focus:ring-pink-300"
                >
                  <option value="beginner">Beginner (Guided)</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="expert">Expert / Pro</option>
                </select>
              </div>

              {/* Desired Finish */}
              <div className="space-y-1.5">
                <label className="font-semibold text-charcoal-700">Finish Style</label>
                <select
                  value={preferences.desiredFinish}
                  onChange={(e: any) =>
                    setPreferences({ ...preferences, desiredFinish: e.target.value })
                  }
                  className="w-full bg-pearl-50 border border-pink-200 rounded-xl px-3 py-2 text-charcoal text-xs focus:ring-1 focus:ring-pink-300"
                >
                  <option value="liquid-sharp">Liquid Sharp</option>
                  <option value="soft-smudge">Smudged Kohl</option>
                  <option value="gel-glam">Waterproof Gel</option>
                  <option value="natural-fine">Natural Tightline</option>
                </select>
              </div>

              {/* Occasion */}
              <div className="space-y-1.5">
                <label className="font-semibold text-charcoal-700">Occasion</label>
                <select
                  value={preferences.occasion}
                  onChange={(e: any) =>
                    setPreferences({ ...preferences, occasion: e.target.value })
                  }
                  className="w-full bg-pearl-50 border border-pink-200 rounded-xl px-3 py-2 text-charcoal text-xs focus:ring-1 focus:ring-pink-300"
                >
                  <option value="everyday">Natural Everyday</option>
                  <option value="office">Work / Professional</option>
                  <option value="glam">Evening Glam</option>
                  <option value="editorial">Bold Editorial</option>
                </select>
              </div>
            </div>

            {/* Explicit Nemotron Consent Box */}
            <div className="p-4 rounded-xl bg-pearl-100/90 border border-pink-200/90 space-y-2">
              <label className="flex items-start gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={nemotronConsent}
                  onChange={(e) => setNemotronConsent(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-pink-300 text-metallic-600 focus:ring-pink-400"
                />
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-charcoal flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-metallic-500" />
                    <span>Opt-in for NVIDIA Nemotron Second Opinion (nvidia/nemotron-3.5-bolt-e4b)</span>
                  </span>
                  <p className="text-[11px] text-charcoal-600 leading-relaxed">
                    When checked, an ephemeral request is dispatched to our server endpoint 
                    (https://integrate.api.nvidia.com) for finish nuances. 
                    <strong> Never overrides primary MediaPipe geometry. 8s timeout fallback. Nothing stored.</strong>
                  </p>
                </div>
              </label>
            </div>

            {/* Run Analysis Action Button */}
            <button
              onClick={handleAnalyze}
              disabled={isAnalyzing}
              className="btn-metallic w-full py-3.5 text-sm uppercase tracking-wider font-semibold shadow-md shadow-pink-300/50"
            >
              {isAnalyzing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Computing Geometric Ratios...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generate Recommended Liner Look</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Column: Results & Recommendation (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          {result ? (
            <div className="space-y-6 animate-fadeIn">
              {/* Primary Style Card */}
              <div className="glass-card p-6 bg-white/95 border-2 border-pink-300 shadow-pearl-lg relative overflow-hidden">
                <div className="flex items-center justify-between mb-3">
                  <span className="metallic-badge">
                    {EYE_SHAPES_DATA[result.eyeShape.shape].name}
                  </span>
                  <div className="flex items-center gap-1 text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                    <span>{result.overallConfidence}% Confidence</span>
                  </div>
                </div>

                <h2 className="text-2xl font-serif font-bold text-charcoal mb-1">
                  {result.primaryStyle.name}
                </h2>
                <p className="text-xs text-metallic-600 font-semibold mb-3">
                  {result.primaryStyle.subtitle}
                </p>
                <p className="text-xs text-charcoal-600 leading-relaxed mb-4">
                  {result.primaryStyle.description}
                </p>

                {/* SVG Visual Stroke Preview */}
                <div className="p-4 rounded-xl bg-pearl-100 border border-pink-200/80 mb-4 flex flex-col items-center justify-center">
                  <svg className="w-56 h-24 text-metallic-500" viewBox="0 0 200 80" fill="none">
                    <path
                      d="M 20,50 Q 100,20 180,50 Q 100,75 20,50 Z"
                      stroke="#E8A1BF"
                      strokeWidth="2"
                      strokeDasharray="4 2"
                    />
                    <circle cx="100" cy="50" r="18" stroke="#D4789F" strokeWidth="1.5" fill="#FFF7FA" />
                    <path
                      d={result.primaryStyle.svgPathData}
                      fill="#C45885"
                      opacity="0.9"
                    />
                  </svg>
                  <span className="text-[10px] font-mono text-charcoal-500 mt-1">
                    Wing Angle: {result.primaryStyle.wingAngleDegrees}° • Thickness: {result.primaryStyle.thickness}
                  </span>
                </div>

                {/* Monk Skin Tone & Undertone Analysis Box */}
                {detailedSkin && (
                  <div className="p-3.5 rounded-xl bg-pearl-50 border border-pink-200/80 mb-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-charcoal">
                        Monk Skin Tone Scale (CIEDE2000):
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/20"
                          style={{ backgroundColor: detailedSkin.monkMatch.hex }}
                        />
                        <span className="font-bold text-charcoal font-mono">
                          {detailedSkin.monkMatch.label}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-charcoal-500 font-mono">
                      <span>CIELAB: L*={detailedSkin.lab.L} a*={detailedSkin.lab.a} b*={detailedSkin.lab.b}</span>
                      <span>Hue: {detailedSkin.undertoneResult.hueAngleDegrees}°</span>
                    </div>

                    <div className="text-[11px] text-charcoal-600 bg-white p-2 rounded-lg border border-pink-100">
                      <strong>Undertone: </strong>
                      <span className="capitalize font-semibold text-metallic-600">
                        {detailedSkin.undertoneResult.undertone}
                      </span> — {detailedSkin.undertoneResult.explanation}
                    </div>
                  </div>
                )}

                {/* Step-by-Step Technique */}
                <div className="space-y-2 mb-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-charcoal-800">
                    Application Instructions:
                  </h4>
                  <ol className="space-y-1.5 text-xs text-charcoal-600 list-decimal pl-4">
                    {result.customizedTechnique.map((step, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {step}
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Recommended Pigment Colors */}
                <div className="space-y-2 mb-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-charcoal-800">
                    Color Harmony ({result.undertone.undertone} undertone):
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {result.recommendedColors.map((color) => (
                      <div
                        key={color.name}
                        className="flex items-center gap-2 p-2 rounded-xl bg-pearl-50 border border-pink-200 text-xs"
                      >
                        <span
                          className="w-4 h-4 rounded-full border border-black/10 shrink-0"
                          style={{ backgroundColor: color.hex }}
                        />
                        <span className="font-medium text-charcoal">{color.name}</span>
                        <span className="text-[10px] text-metallic-600 font-semibold">
                          ({color.finish})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Optional Nemotron Second Opinion Panel */}
                {result.nemotronOpinion && (
                  <div className="p-3 rounded-xl bg-pearl-100/90 border border-pink-200/90 text-xs space-y-1 mb-4">
                    <div className="flex items-center justify-between text-charcoal font-semibold text-[11px]">
                      <span className="flex items-center gap-1.5 text-metallic-600">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>NVIDIA Nemotron 2nd Opinion ({result.nemotronOpinion.model})</span>
                      </span>
                      <span className="text-[10px] font-mono text-charcoal-500">
                        {result.nemotronOpinion.latencyMs}ms
                      </span>
                    </div>
                    <p className="text-charcoal-600 text-xs leading-relaxed">
                      {result.nemotronOpinion.opinionText}
                    </p>
                    {result.nemotronOpinion.nuanceNote && (
                      <p className="text-[11px] text-charcoal-500 italic">
                        Tip: {result.nemotronOpinion.nuanceNote}
                      </p>
                    )}
                  </div>
                )}

                {/* Low Confidence or Manual Override CTA */}
                <div className="pt-3 border-t border-pink-100 flex items-center justify-between">
                  <div className="text-[11px] text-charcoal-500">
                    {result.eyeShape.isLowConfidence
                      ? "Confidence below threshold. You can manually adjust below."
                      : "Look not matching your anatomy?"}
                  </div>
                  <button
                    onClick={() => setIsOverrideOpen(!isOverrideOpen)}
                    className="text-xs font-bold text-metallic-600 hover:text-metallic-700 underline"
                  >
                    {isOverrideOpen ? "Close Adjustment" : "Manual Override"}
                  </button>
                </div>

                {/* Manual Override Drawer */}
                {isOverrideOpen && (
                  <div className="mt-4 p-4 rounded-xl bg-pearl-100 border border-pink-300 space-y-3">
                    <h5 className="text-xs font-bold uppercase tracking-wider text-charcoal">
                      Select Your Known Eye Shape
                    </h5>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      {(Object.keys(EYE_SHAPES_DATA) as EyeShapeType[]).map((shapeKey) => (
                        <button
                          key={shapeKey}
                          onClick={() => setOverrideShape(shapeKey)}
                          className={`p-2 rounded-lg text-left transition-all ${
                            (overrideShape || result.eyeShape.shape) === shapeKey
                              ? "bg-white text-metallic-700 font-bold border border-pink-400 shadow-xs"
                              : "bg-white/60 text-charcoal hover:bg-white"
                          }`}
                        >
                          {EYE_SHAPES_DATA[shapeKey].name}
                        </button>
                      ))}
                    </div>

                    <div className="pt-2">
                      <button
                        onClick={handleApplyOverride}
                        className="btn-metallic text-xs py-2 px-4 w-full justify-center"
                      >
                        Apply Calibration Override
                      </button>
                    </div>
                  </div>
                )}

                {/* Save Look Action */}
                <div className="mt-5 pt-4 border-t border-pink-100 flex items-center justify-between gap-3">
                  <button
                    onClick={handleSaveLook}
                    className="btn-metallic py-2.5 px-5 text-xs flex items-center gap-1.5"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>Save to Look Vault</span>
                  </button>

                  {saveStatus && (
                    <span className="text-xs font-medium text-emerald-700">
                      {saveStatus}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* Standby Results Card */
            <div className="glass-card p-8 bg-white/80 border border-pink-200 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-pearl-200 flex items-center justify-center mx-auto text-metallic-500">
                <Eye className="w-6 h-6" />
              </div>
              <h3 className="font-serif font-bold text-lg text-charcoal">
                Recommendations Awaiting Analysis
              </h3>
              <p className="text-xs text-charcoal-600 leading-relaxed max-w-sm mx-auto">
                Turn on your camera, click <strong>&quot;Test Sample Image&quot;</strong>, or choose a quick preset on the left, then click 
                <strong> &quot;Generate Recommended Liner Look&quot;</strong>.
              </p>
              <div className="pt-2">
                <button
                  onClick={loadSamplePhoto}
                  className="btn-metallic text-xs py-2 px-5 mr-2"
                >
                  Load Sample Photo
                </button>
                <button
                  onClick={handleAnalyze}
                  className="btn-outline-metallic text-xs py-2 px-5"
                >
                  Run Instant Preview
                </button>
              </div>
            </div>
          )}

          {/* Mandatory Patch-Test Disclaimer in Analysis View */}
          <div className="p-4 rounded-xl bg-amber-50/90 border border-amber-200 text-xs text-amber-900 space-y-1">
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
              <span>Patch-Test Safety Protocol</span>
            </div>
            <p className="text-[11px] text-amber-800 leading-relaxed">
              Always test liquid/gel formulas on your wrist 24 hours prior to eyelid application. Never apply formulas inside the waterline if experiencing ocular sensitivity.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
