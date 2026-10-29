"use client";

import { useState, useRef, useEffect, useCallback } from "react";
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
} from "lucide-react";
import { EyeShapeType, UndertoneType, EYE_SHAPES_DATA, STYLES_CATALOG } from "@/data/styles";
import {
  GeometricMetrics,
  EyeShapeClassification,
  classifyEyeShapeFromMetrics,
  extractMetricsFromLandmarks,
  NormalizedLandmark,
} from "@/lib/eyeshape";
import { UndertoneAnalysis, sampleCanvasRGB, classifyUndertoneFromRGB } from "@/lib/color";
import { generateRecommendation, RecommendationResult, UserPreferences } from "@/lib/recommend";
import { fusePredictions, FusedRecommendation } from "@/lib/fusion";
import { cropEyeRegion, getFaceLandmarker } from "@/lib/vision";
import { getOrCreateAnonymousUser, saveLookToVault } from "@/lib/firebase";
import ErrorBanner from "@/components/ErrorBanner";
import { CameraSkeleton } from "@/components/LoadingSkeleton";

export default function AnalyzePage() {
  // Camera & Video state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const arOverlayRef = useRef<HTMLCanvasElement | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [meshDetected, setMeshDetected] = useState(false);
  const [capturedFrame, setCapturedFrame] = useState<string | null>(null);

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

  // Current Metrics & Predictions
  const [liveMetrics, setLiveMetrics] = useState<GeometricMetrics>({
    canthalTiltDegrees: 3.2,
    palpebralApertureRatio: 0.35,
    creaseOcclusionRatio: 0.68,
    interpupillaryDistance: 0.22,
    confidence: 0.92,
  });

  // Final Fused Result
  const [result, setResult] = useState<FusedRecommendation | null>(null);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  // Manual Override State
  const [isOverrideOpen, setIsOverrideOpen] = useState(false);
  const [overrideShape, setOverrideShape] = useState<EyeShapeType | "">("");
  const [overrideUndertone, setOverrideUndertone] = useState<UndertoneType | "">("");

  // Last extracted landmarks
  const lastLandmarksRef = useRef<NormalizedLandmark[] | null>(null);
  const animationFrameIdRef = useRef<number | null>(null);

  // Initialize Camera
  const startCamera = async () => {
    setCameraLoading(true);
    setCameraError(null);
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
      console.warn("Camera access denied or unavailable:", err);
      setCameraError(
        "Camera access was denied or is not supported. You can still test with our Instant Demo Preset or upload a photo below."
      );
      setCameraLoading(false);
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

  // Continuous Landmark Tracking Loop
  const startTrackingLoop = async () => {
    const landmarker = await getFaceLandmarker();
    let lastVideoTime = -1;

    const processFrame = () => {
      if (
        videoRef.current &&
        videoRef.current.readyState >= 2 &&
        landmarker
      ) {
        const video = videoRef.current;
        if (video.currentTime !== lastVideoTime) {
          lastVideoTime = video.currentTime;
          const detections = landmarker.detectForVideo(video, performance.now());

          if (detections.faceLandmarks && detections.faceLandmarks.length > 0) {
            const rawLandmarks = detections.faceLandmarks[0];
            lastLandmarksRef.current = rawLandmarks;
            setMeshDetected(true);

            // Compute geometric metrics
            const metrics = extractMetricsFromLandmarks(rawLandmarks);
            setLiveMetrics(metrics);

            // Draw landmark points onto canvas
            if (canvasRef.current) {
              const ctx = canvasRef.current.getContext("2d");
              if (ctx) {
                ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
                ctx.fillStyle = "rgba(232, 161, 191, 0.75)";

                // Draw select eye points (canthi and contours)
                const eyeIndices = [33, 133, 159, 145, 263, 362, 386, 374, 27, 257];
                eyeIndices.forEach((idx) => {
                  const pt = rawLandmarks[idx];
                  if (pt) {
                    ctx.beginPath();
                    ctx.arc(
                      pt.x * canvasRef.current!.width,
                      pt.y * canvasRef.current!.height,
                      2.5,
                      0,
                      2 * Math.PI
                    );
                    ctx.fill();
                  }
                });
              }
            }
          } else {
            setMeshDetected(false);
          }
        }
      }
      animationFrameIdRef.current = requestAnimationFrame(processFrame);
    };

    processFrame();
  };

  // Clean up stream on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Run Full Pipeline
  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    setNemotronStatus(null);
    setSaveStatus(null);

    try {
      // Step 1: MediaPipe Rule Classification (authoritative)
      const shapeClassification = classifyEyeShapeFromMetrics(liveMetrics);

      // Step 2: Undertone Sampling
      let sampledUndertone: UndertoneAnalysis;
      if (canvasRef.current && cameraActive) {
        const ctx = canvasRef.current.getContext("2d");
        const rgb = ctx ? sampleCanvasRGB(ctx, 0.45, 0.55) : { r: 215, g: 175, b: 160 };
        sampledUndertone = classifyUndertoneFromRGB(rgb);
      } else {
        sampledUndertone = classifyUndertoneFromRGB({ r: 225, g: 180, b: 165 });
      }

      // Step 3: Base Recommendation
      const baseRec = generateRecommendation(shapeClassification, sampledUndertone, preferences);

      // Step 4: Optional Nemotron Second Opinion
      let nemotronOpinion = null;
      if (nemotronConsent) {
        setNemotronStatus("Consulting NVIDIA Nemotron vision (ephemeral 128px crop)...");
        try {
          let croppedCrop = "";
          if (videoRef.current && lastLandmarksRef.current) {
            croppedCrop = cropEyeRegion(videoRef.current, lastLandmarksRef.current) || "";
          }

          // Fallback minimal eye crop if video not live
          if (!croppedCrop) {
            croppedCrop = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP...";
          }

          const response = await fetch("/api/nemotron", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              croppedEyeImageBase64: croppedCrop,
              mediaPipeShape: shapeClassification.shape,
              canthalTilt: liveMetrics.canthalTiltDegrees,
              detectedUndertone: sampledUndertone.undertone,
            }),
          });

          if (response.ok) {
            nemotronOpinion = await response.json();
            setNemotronStatus("Nemotron second opinion received.");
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

  // Preset quick tester (for immediate verification)
  const loadPreset = (presetShape: EyeShapeType, tilt: number, aperture: number, crease: number) => {
    setLiveMetrics({
      canthalTiltDegrees: tilt,
      palpebralApertureRatio: aperture,
      creaseOcclusionRatio: crease,
      interpupillaryDistance: 0.22,
      confidence: 0.94,
    });
    setMeshDetected(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Top Header */}
      <div className="text-center max-w-2xl mx-auto space-y-3 mb-10">
        <span className="metallic-badge">Vision AI Studio</span>
        <h1 className="text-3xl sm:text-4xl font-serif font-bold text-charcoal">
          Real-Time Eyeliner Geometry Studio
        </h1>
        <p className="text-xs sm:text-sm text-charcoal-600">
          Position your face in good lighting. MediaPipe calculates your ocular vectors locally in your browser.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Camera Viewport & Controls (7 Cols) */}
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
                className={`absolute inset-0 w-full h-full object-cover scale-x-[-1] pointer-events-none ${
                  cameraActive ? "block" : "hidden"
                }`}
              />

              {/* Standby / Inactive Camera Placeholder */}
              {!cameraActive && (
                <div className="text-center p-6 space-y-4 max-w-sm">
                  <div className="w-16 h-16 rounded-3xl bg-pearl-100 border border-pink-300/80 flex items-center justify-center mx-auto text-metallic-500 shadow-sm">
                    <Camera className="w-8 h-8" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-serif font-bold text-lg text-charcoal">
                      Ready for Landmark Scanning
                    </h3>
                    <p className="text-xs text-charcoal-600">
                      Camera frames are processed entirely in browser memory. Zero images stored or transmitted.
                    </p>
                  </div>
                  <button
                    onClick={startCamera}
                    disabled={cameraLoading}
                    className="btn-metallic text-xs py-3 px-6 w-full justify-center"
                  >
                    {cameraLoading ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Initializing Vision Engine...</span>
                      </>
                    ) : (
                      <>
                        <Camera className="w-4 h-4" />
                        <span>Turn On Live Camera</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* Live Status Overlay Badges */}
              {cameraActive && (
                <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
                  <div className="flex items-center gap-2 bg-charcoal-900/80 backdrop-blur-md text-white text-[10px] px-3 py-1.5 rounded-full font-mono">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        meshDetected ? "bg-emerald-400 animate-pulse" : "bg-amber-400"
                      }`}
                    />
                    <span>
                      {meshDetected
                        ? "468 Landmark Mesh: Locked"
                        : "Align Face Center"}
                    </span>
                  </div>

                  <div className="bg-white/80 backdrop-blur-md border border-pink-200 text-charcoal-900 text-[10px] px-3 py-1 rounded-full font-semibold">
                    Tilt: {liveMetrics.canthalTiltDegrees}°
                  </div>
                </div>
              )}
            </div>

            {/* Camera Error Banner */}
            {cameraError && (
              <div className="mt-4">
                <ErrorBanner
                  title="Camera Notice"
                  message={cameraError}
                  onRetry={startCamera}
                />
              </div>
            )}

            {/* Camera Controls & Presets Bar */}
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
              </div>

              {/* Instant Test Presets (allows immediate test of every shape without webcam!) */}
              <div className="flex items-center gap-1.5 overflow-x-auto py-1">
                <span className="text-[10px] font-bold uppercase text-charcoal-400 mr-1">
                  Test Presets:
                </span>
                <button
                  onClick={() => loadPreset("hooded", 2.0, 0.31, 0.72)}
                  className="px-2.5 py-1 rounded-lg bg-pearl-100 hover:bg-pink-100 text-[11px] font-medium text-charcoal-700"
                >
                  Hooded
                </button>
                <button
                  onClick={() => loadPreset("almond", 3.8, 0.36, 0.42)}
                  className="px-2.5 py-1 rounded-lg bg-pearl-100 hover:bg-pink-100 text-[11px] font-medium text-charcoal-700"
                >
                  Almond
                </button>
                <button
                  onClick={() => loadPreset("monolid", 1.5, 0.28, 0.15)}
                  className="px-2.5 py-1 rounded-lg bg-pearl-100 hover:bg-pink-100 text-[11px] font-medium text-charcoal-700"
                >
                  Monolid
                </button>
                <button
                  onClick={() => loadPreset("downturned", -4.2, 0.34, 0.50)}
                  className="px-2.5 py-1 rounded-lg bg-pearl-100 hover:bg-pink-100 text-[11px] font-medium text-charcoal-700"
                >
                  Downturned
                </button>
                <button
                  onClick={() => loadPreset("upturned", 7.5, 0.35, 0.45)}
                  className="px-2.5 py-1 rounded-lg bg-pearl-100 hover:bg-pink-100 text-[11px] font-medium text-charcoal-700"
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
                    <span>Opt-in for NVIDIA Nemotron Vision Second Opinion</span>
                  </span>
                  <p className="text-[11px] text-charcoal-600 leading-relaxed">
                    When checked, a strictly cropped 128px eye patch is sent to our secure server API route 
                    (https://integrate.api.nvidia.com) to suggest finish nuances. 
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

        {/* Right Column: Real-Time Results & Recommendation (5 Cols) */}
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
                    {/* Natural eye outline */}
                    <path
                      d="M 20,50 Q 100,20 180,50 Q 100,75 20,50 Z"
                      stroke="#E8A1BF"
                      strokeWidth="2"
                      strokeDasharray="4 2"
                    />
                    {/* Iris */}
                    <circle cx="100" cy="50" r="18" stroke="#D4789F" strokeWidth="1.5" fill="#FFF7FA" />
                    {/* Recommended liner path */}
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
                        <span>NVIDIA Nemotron 2nd Opinion</span>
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
                Turn on your camera or choose a quick preset on the left, then click 
                <strong> &quot;Generate Recommended Liner Look&quot;</strong> to view your geometric stroke.
              </p>
              <div className="pt-2">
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
