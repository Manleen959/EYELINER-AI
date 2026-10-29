/* eslint-disable @next/next/no-img-element */
"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Eye,
  Upload,
  Download,
  RotateCcw,
  Sparkles,
  Sliders,
  Check,
  SplitSquareVertical,
  Layers,
  ShieldCheck,
  AlertCircle,
  FileImage,
} from "lucide-react";
import {
  TRYON_LANDMARKS,
  TryOnConfig,
  TryOnStyle,
  FinishType,
  renderEyeliner,
  LandmarkPoint,
} from "@/lib/tryon";
import { getFaceLandmarker } from "@/lib/vision";
import { CanvasSkeleton } from "@/components/LoadingSkeleton";
import ErrorBanner from "@/components/ErrorBanner";

const PRESET_COLORS = [
  { name: "Obsidian Black", hex: "#1A1A1A" },
  { name: "Espresso Brown", hex: "#3D2B1F" },
  { name: "Deep Charcoal", hex: "#2B2B33" },
  { name: "Midnight Navy", hex: "#1B263B" },
  { name: "Metallic Bronze", hex: "#8C6239" },
  { name: "Burgundy Wine", hex: "#5E192D" },
  { name: "Emerald Glaze", hex: "#1B4332" },
  { name: "Rose Gold Shimmer", hex: "#B76E79" },
];

export default function TryOnPage() {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [landmarks, setLandmarks] = useState<LandmarkPoint[] | null>(null);
  const [isLandmarking, setIsLandmarking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Canvas refs
  const baseImageRef = useRef<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Try-on configuration
  const [config, setConfig] = useState<TryOnConfig>({
    style: "winged",
    color: "#1A1A1A",
    thickness: 3.5,
    wingLength: 10,
    wingAngle: 25,
    opacity: 0.9,
    finish: "satin",
    feathering: 0.8,
  });

  // Comparison modes: "single" | "slider" | "three-look"
  const [viewMode, setViewMode] = useState<"single" | "slider" | "three-look">("single");
  const [sliderPosition, setSliderPosition] = useState(50);

  // Initialize with sample photo or load stored analysis photo
  useEffect(() => {
    const savedImg = sessionStorage.getItem("eyeliner_uploaded_image");
    const savedLandmarks = sessionStorage.getItem("eyeliner_landmarks");

    if (savedImg && savedLandmarks) {
      try {
        setImageSrc(savedImg);
        setLandmarks(JSON.parse(savedLandmarks));
      } catch {
        loadSampleImage();
      }
    } else {
      loadSampleImage();
    }
  }, []);

  const loadSampleImage = () => {
    setImageSrc("/sample-face.jpg");
  };

  // Run landmark detection whenever an image is loaded if landmarks aren't cached
  useEffect(() => {
    if (!imageSrc) return;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = imageSrc;
    img.onload = async () => {
      baseImageRef.current = img;
      if (!landmarks) {
        setIsLandmarking(true);
        setError(null);
        try {
          const landmarker = await getFaceLandmarker();
          if (landmarker) {
            const result = landmarker.detect(img);
            if (result.faceLandmarks && result.faceLandmarks.length > 0) {
              const pts = result.faceLandmarks[0] as LandmarkPoint[];
              setLandmarks(pts);
            } else {
              setError("No face detected in the image. Please try a clearer front-facing portrait.");
            }
          }
        } catch (err: any) {
          setError(`Face landmarking error: ${err?.message || "Detection failed"}`);
        } finally {
          setIsLandmarking(false);
        }
      }
    };
  }, [imageSrc, landmarks]);

  // Redraw canvas whenever landmarks or configuration changes
  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    const img = baseImageRef.current;
    if (!canvas || !img) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;

    // Draw base photograph
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    // If landmarks exist, draw eyeliner overlay
    if (landmarks && landmarks.length >= 468) {
      renderEyeliner(ctx, landmarks, canvas.width, canvas.height, config);
    }
  }, [landmarks, config]);

  useEffect(() => {
    redraw();
  }, [redraw]);

  // Handle local image upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
      setError("File exceeds 8MB maximum size limit.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setImageSrc(dataUrl);
      setLandmarks(null); // Force re-detection
    };
    reader.readAsDataURL(file);
  };

  // Reset to default style
  const handleReset = () => {
    setConfig({
      style: "winged",
      color: "#1A1A1A",
      thickness: 3.5,
      wingLength: 10,
      wingAngle: 25,
      opacity: 0.9,
      finish: "satin",
      feathering: 0.8,
    });
  };

  // Apply recommended look preset
  const handleApplyRecommended = () => {
    setConfig({
      style: "classic",
      color: "#3D2B1F",
      thickness: 2.8,
      wingLength: 8,
      wingAngle: 20,
      opacity: 0.95,
      finish: "satin",
      feathering: 0.6,
    });
  };

  // Download high-resolution PNG with watermark
  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Create export canvas with watermark
    const exportCanvas = document.createElement("canvas");
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    const ctx = exportCanvas.getContext("2d");
    if (!ctx) return;

    // Draw the image with eyeliner
    ctx.drawImage(canvas, 0, 0);

    // Draw subtle watermark at bottom right
    const text = "EyeLiner AI • Virtual Preview";
    ctx.font = "bold 20px sans-serif";
    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    ctx.shadowColor = "rgba(0, 0, 0, 0.6)";
    ctx.shadowBlur = 6;
    const textWidth = ctx.measureText(text).width;
    ctx.fillText(text, exportCanvas.width - textWidth - 24, exportCanvas.height - 24);

    const link = document.createElement("a");
    link.download = `eyeliner-tryon-${Date.now()}.png`;
    link.href = exportCanvas.toDataURL("image/png");
    link.click();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-8 border-b border-pink-100 gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pearl-100 border border-pink-200 text-xs font-semibold text-metallic-600 mb-2">
            <Eye className="w-3.5 h-3.5" />
            <span>Interactive Canvas Eyeliner Engine</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-charcoal">
            Virtual Eyeliner Try-On Studio
          </h1>
          <p className="text-xs sm:text-sm text-charcoal-600 mt-1">
            Real-time spline contours mapped directly to your 478 face landmarks.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="btn-outline-metallic text-xs py-2 px-4 flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload New Photo</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={handleFileUpload}
          />
          <button
            onClick={handleDownload}
            className="btn-metallic text-xs py-2 px-4 flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Look</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="my-6">
          <ErrorBanner message={error} onRetry={() => setLandmarks(null)} />
        </div>
      )}

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-8">
        {/* Left Column: Canvas Preview */}
        <div className="lg:col-span-7 flex flex-col items-center">
          <div className="w-full bg-pearl-100 rounded-3xl p-4 sm:p-6 border border-pink-200 shadow-pearl relative flex flex-col items-center">
            {/* View Mode Toolbar */}
            <div className="w-full flex items-center justify-between mb-4 px-2">
              <span className="text-[11px] font-semibold text-charcoal-500 uppercase tracking-wider">
                Interactive Canvas Preview
              </span>
              <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-pink-200 text-xs">
                <button
                  onClick={() => setViewMode("single")}
                  className={`px-3 py-1 rounded-lg font-medium transition-all ${
                    viewMode === "single"
                      ? "bg-metallic-pink text-white font-semibold shadow-xs"
                      : "text-charcoal-600 hover:bg-pearl-100"
                  }`}
                >
                  Standard
                </button>
                <button
                  onClick={() => setViewMode("slider")}
                  className={`px-3 py-1 rounded-lg font-medium transition-all ${
                    viewMode === "slider"
                      ? "bg-metallic-pink text-white font-semibold shadow-xs"
                      : "text-charcoal-600 hover:bg-pearl-100"
                  }`}
                >
                  Before / After
                </button>
              </div>
            </div>

            {/* Canvas Container */}
            <div className="relative w-full max-w-lg aspect-square rounded-2xl overflow-hidden bg-charcoal-900 shadow-inner flex items-center justify-center">
              {isLandmarking && (
                <div className="absolute inset-0 bg-white/80 backdrop-blur-xs flex flex-col items-center justify-center z-20 space-y-3">
                  <div className="w-10 h-10 border-3 border-pink-300 border-t-metallic-500 rounded-full animate-spin" />
                  <span className="text-xs font-semibold text-charcoal-800">
                    Computing 478 Landmark Coordinates...
                  </span>
                </div>
              )}

              {/* Standard Canvas View */}
              {viewMode === "single" && (
                <canvas
                  ref={canvasRef}
                  className="w-full h-full object-contain"
                />
              )}

              {/* Before/After Split Slider View */}
              {viewMode === "slider" && (
                <div className="relative w-full h-full overflow-hidden select-none">
                  {/* Base Unmodified Image */}
                  {imageSrc && (
                    <img
                      src={imageSrc}
                      alt="Original photograph"
                      className="absolute inset-0 w-full h-full object-contain"
                    />
                  )}
                  {/* Try-on Canvas clipped by slider */}
                  <div
                    className="absolute inset-0 overflow-hidden"
                    style={{ clipPath: `inset(0 0 0 ${sliderPosition}%)` }}
                  >
                    <canvas
                      ref={canvasRef}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  {/* Slider Divider Bar */}
                  <div
                    className="absolute top-0 bottom-0 w-1 bg-white shadow-lg cursor-ew-resize z-10"
                    style={{ left: `${sliderPosition}%` }}
                  >
                    <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-white border border-pink-300 shadow-md flex items-center justify-center text-charcoal-700 text-[10px] font-bold">
                      ↔
                    </div>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={sliderPosition}
                    onChange={(e) => setSliderPosition(Number(e.target.value))}
                    className="absolute inset-0 opacity-0 cursor-ew-resize z-20 w-full h-full"
                    aria-label="Before/After split slider"
                  />
                </div>
              )}
            </div>

            {/* Notice Footer */}
            <div className="w-full mt-4 flex items-center justify-between text-[11px] text-charcoal-500 px-2">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Notice: Preview Only • Algorithmic Canvas Vectorization</span>
              </span>
              <button
                onClick={loadSampleImage}
                className="text-metallic-600 hover:underline font-medium"
              >
                Reset to Sample Face
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Customization Controls */}
        <div className="lg:col-span-5 space-y-6">
          <div className="glass-card p-6 rounded-3xl space-y-6">
            {/* Quick Actions */}
            <div className="flex items-center justify-between pb-4 border-b border-pink-100">
              <h3 className="font-serif text-lg font-bold text-charcoal">
                Styling Controls
              </h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleApplyRecommended}
                  className="text-xs font-semibold text-metallic-600 hover:text-metallic-700 flex items-center gap-1 bg-pearl-100 px-2.5 py-1 rounded-lg border border-pink-200"
                >
                  <Sparkles className="w-3 h-3 text-metallic-500" />
                  <span>Apply Recommended</span>
                </button>
                <button
                  onClick={handleReset}
                  className="p-1.5 rounded-lg text-charcoal-400 hover:text-charcoal-700 hover:bg-pearl-100 transition-colors"
                  title="Reset defaults"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Eyeliner Style Selector */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-charcoal-700 uppercase tracking-wider">
                Style Archetype
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "thin", label: "Thin Rim" },
                    { id: "classic", label: "Classic" },
                    { id: "winged", label: "Winged" },
                    { id: "cat-eye", label: "Cat-Eye" },
                    { id: "smoky-lower", label: "Smoky Lower" },
                    { id: "kajal-waterline", label: "Kajal Tightline" },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setConfig({ ...config, style: s.id })}
                    className={`py-2 px-2.5 rounded-xl text-xs font-medium border text-center transition-all ${
                      config.style === s.id
                        ? "bg-metallic-pink text-white border-transparent font-semibold shadow-xs"
                        : "bg-white text-charcoal-700 border-pink-200 hover:bg-pearl-50"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Color Palette & Custom Picker */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-charcoal-700 uppercase tracking-wider">
                  Pigment Shade
                </label>
                <span className="text-[11px] font-mono text-charcoal-500 uppercase">
                  {config.color}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {PRESET_COLORS.map((c) => {
                  const isSelected = config.color.toLowerCase() === c.hex.toLowerCase();
                  return (
                    <button
                      key={c.name}
                      onClick={() => setConfig({ ...config, color: c.hex })}
                      className={`h-9 rounded-xl border flex items-center justify-center transition-transform ${
                        isSelected ? "scale-105 border-charcoal-800 shadow-xs" : "border-pink-200/60"
                      }`}
                      style={{ backgroundColor: c.hex }}
                      title={c.name}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                    </button>
                  );
                })}
              </div>
              <div className="pt-2 flex items-center gap-3">
                <input
                  type="color"
                  value={config.color}
                  onChange={(e) => setConfig({ ...config, color: e.target.value })}
                  className="w-8 h-8 rounded-lg cursor-pointer border-0 bg-transparent"
                />
                <span className="text-xs text-charcoal-600">Custom shade picker</span>
              </div>
            </div>

            {/* Thickness Slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-charcoal-700">Stroke Thickness</span>
                <span className="font-mono text-charcoal-500">{config.thickness}px</span>
              </div>
              <input
                type="range"
                min="1"
                max="8"
                step="0.5"
                value={config.thickness}
                onChange={(e) => setConfig({ ...config, thickness: parseFloat(e.target.value) })}
                className="w-full accent-metallic-500 cursor-pointer"
              />
            </div>

            {/* Wing Length & Angle (if style includes wing) */}
            {(config.style === "winged" || config.style === "cat-eye") && (
              <>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-charcoal-700">Wing Extension</span>
                    <span className="font-mono text-charcoal-500">{config.wingLength}px</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="22"
                    step="1"
                    value={config.wingLength}
                    onChange={(e) => setConfig({ ...config, wingLength: parseInt(e.target.value) })}
                    className="w-full accent-metallic-500 cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-charcoal-700">Wing Elevation Angle</span>
                    <span className="font-mono text-charcoal-500">{config.wingAngle}°</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="45"
                    step="1"
                    value={config.wingAngle}
                    onChange={(e) => setConfig({ ...config, wingAngle: parseInt(e.target.value) })}
                    className="w-full accent-metallic-500 cursor-pointer"
                  />
                </div>
              </>
            )}

            {/* Finish Type */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-charcoal-700 uppercase tracking-wider">
                Texture & Finish
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(["matte", "satin", "metallic"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setConfig({ ...config, finish: f })}
                    className={`py-2 px-3 rounded-xl text-xs capitalize transition-all ${
                      config.finish === f
                        ? "bg-metallic-pink text-white font-semibold shadow-xs"
                        : "bg-white text-charcoal-700 border border-pink-200 hover:bg-pearl-50"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {/* Opacity Slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-charcoal-700">Pigment Density (Opacity)</span>
                <span className="font-mono text-charcoal-500">{Math.round(config.opacity * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.2"
                max="1.0"
                step="0.05"
                value={config.opacity}
                onChange={(e) => setConfig({ ...config, opacity: parseFloat(e.target.value) })}
                className="w-full accent-metallic-500 cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
