import Link from "next/link";
import {
  Sparkles,
  Upload,
  ScanFace,
  Eye,
  ShieldCheck,
  Zap,
  Sliders,
  ArrowRight,
  Palette,
  Layers,
  HeartHandshake,
  AlertTriangle,
  Lock,
  CheckCircle2,
  FileCheck,
} from "lucide-react";

export default function HomePage() {
  const eyeShapes = [
    {
      shape: "Hooded Eyes",
      style: "Batwing Eyeliner",
      description: "Stepped wing that remains crisp and visible when the lid fold relaxes over the crease.",
      tip: "Apply with eyes open and looking straight forward to bypass fold occlusion.",
      badge: "Occlusion Compensated",
    },
    {
      shape: "Almond Eyes",
      style: "Classic Cat-Eye",
      description: "Natural upward sweep following the projection of the lower waterline outward.",
      tip: "Thin along inner two-thirds, flaring dynamically at the lateral canthus.",
      badge: "High Canthal Symmetry",
    },
    {
      shape: "Monolid",
      style: "Floating or Defined Rim",
      description: "Pigmented upper lash line or floating graphic line that stays prominent above the epicanthic fold.",
      tip: "Smudge-resistant gel or liquid prevents pigment transfer onto the upper lid.",
      badge: "Fold-Resistant",
    },
    {
      shape: "Round Eyes",
      style: "Elongated Smudge Wing",
      description: "Horizontal elongation that diffuses circular roundness for balanced ocular symmetry.",
      tip: "Keep the center lash line fine; extend outer corners outward horizontally.",
      badge: "Horizontal Focus",
    },
    {
      shape: "Downturned Eyes",
      style: "Lifted 45° Flick",
      description: "Early-lifting wing starting slightly before the lateral corner to visually elevate the eye axis.",
      tip: "Never follow the downward slope of the outer crease.",
      badge: "Visual Lift",
    },
    {
      shape: "Upturned Eyes",
      style: "Straight Counter-Flick",
      description: "Low-angle or level wing that harmonizes high canthal tilt with balanced proportions.",
      tip: "Pair with soft brown or bronze on the outer lower lash line.",
      badge: "Tilt Balanced",
    },
  ];

  return (
    <div className="relative overflow-hidden">
      {/* Decorative Pearl Glow Background */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[600px] bg-radial-pearl pointer-events-none -z-10" />

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 md:pt-20 md:pb-24">
        <div className="text-center max-w-3xl mx-auto space-y-6">
          {/* Tag Pill */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-pearl-100 border border-pink-200/80 shadow-xs">
            <span className="flex h-2 w-2 rounded-full bg-metallic-400 animate-ping" />
            <span className="text-xs font-semibold uppercase tracking-wider text-charcoal-800">
              Zero Webcam • Client-Side Photo Analysis • MediaPipe 478
            </span>
          </div>

          {/* Main Title */}
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-serif font-bold text-charcoal tracking-tight leading-[1.15]">
            Flawless Eyeliner, Designed for Your{" "}
            <span className="metallic-gradient-text">Exact Eye Geometry</span>
          </h1>

          {/* Subtitle */}
          <p className="text-base sm:text-lg text-charcoal-600 font-sans leading-relaxed max-w-2xl mx-auto">
            Upload a portrait photo to analyze canthal tilt, crease depth, and Monk Skin Tone in your browser. 
            Receive tailored liner shades, textures, and test virtual eyeliner wings drawn on your photo.
          </p>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link
              href="/analyze"
              className="btn-metallic w-full sm:w-auto text-sm sm:text-base py-3.5 px-8 shadow-lg shadow-pink-300/40 flex items-center justify-center gap-2"
            >
              <Upload className="w-5 h-5" />
              <span>Upload Face Photo</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </Link>
            <Link
              href="/tryon"
              className="btn-outline-metallic w-full sm:w-auto text-sm sm:text-base py-3.5 px-7 flex items-center justify-center gap-2"
            >
              <Eye className="w-5 h-5 text-metallic-600" />
              <span>Try-On Canvas</span>
            </Link>
          </div>

          {/* Privacy Banner Pill */}
          <div className="pt-4 flex items-center justify-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-50/80 border border-emerald-200 text-xs text-emerald-800 font-medium">
              <Lock className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                <strong>Privacy by Design:</strong> Your uploaded photo is processed entirely in your browser. No webcam is activated, and photos are never saved to cloud storage.
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Architecture Flow */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-pink-100">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-xs font-bold uppercase tracking-widest text-metallic-600 mb-2 font-sans">
            How It Works
          </h2>
          <h3 className="font-serif text-3xl font-bold text-charcoal">
            Three Steps to Your Signature Wing
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Step 1: Upload */}
          <div className="glass-card p-8 rounded-2xl relative group hover:border-pink-300 transition-all">
            <div className="w-12 h-12 rounded-2xl bg-pearl-200 border border-pink-200 flex items-center justify-center mb-6 group-hover:scale-105 transition-transform">
              <Upload className="w-6 h-6 text-metallic-600" />
            </div>
            <div className="text-xs font-bold text-metallic-500 uppercase tracking-wider mb-1">
              Step 1
            </div>
            <h4 className="font-serif text-xl font-bold text-charcoal mb-3">
              1. Upload Your Photo
            </h4>
            <p className="text-xs sm:text-sm text-charcoal-600 leading-relaxed">
              Drag and drop any front-facing portrait (JPG/PNG/WebP) or choose a license-free sample photo. 
              Our vision engine auto-corrects EXIF rotation and scales images for optimal landmarking.
            </p>
          </div>

          {/* Step 2: Analyze */}
          <div className="glass-card p-8 rounded-2xl relative group hover:border-pink-300 transition-all">
            <div className="w-12 h-12 rounded-2xl bg-pearl-200 border border-pink-200 flex items-center justify-center mb-6 group-hover:scale-105 transition-transform">
              <ScanFace className="w-6 h-6 text-metallic-600" />
            </div>
            <div className="text-xs font-bold text-metallic-500 uppercase tracking-wider mb-1">
              Step 2
            </div>
            <h4 className="font-serif text-xl font-bold text-charcoal mb-3">
              2. Landmark & Tone Analysis
            </h4>
            <p className="text-xs sm:text-sm text-charcoal-600 leading-relaxed">
              MediaPipe extracts 478 face landmarks to compute canthal tilt, lid depth, and aperture ratio. 
              Cheek patches undergo gray-world white balance and CIEDE2000 Monk Skin Tone matching.
            </p>
          </div>

          {/* Step 3: Try On */}
          <div className="glass-card p-8 rounded-2xl relative group hover:border-pink-300 transition-all">
            <div className="w-12 h-12 rounded-2xl bg-pearl-200 border border-pink-200 flex items-center justify-center mb-6 group-hover:scale-105 transition-transform">
              <Eye className="w-6 h-6 text-metallic-600" />
            </div>
            <div className="text-xs font-bold text-metallic-500 uppercase tracking-wider mb-1">
              Step 3
            </div>
            <h4 className="font-serif text-xl font-bold text-charcoal mb-3">
              3. Virtual Canvas Try-On
            </h4>
            <p className="text-xs sm:text-sm text-charcoal-600 leading-relaxed">
              Experience dynamic spline eyeliner strokes drawn directly above your lash line on an HTML5 canvas. 
              Customize wing length, angle, thickness, and finish, then download your preview.
            </p>
          </div>
        </div>
      </section>

      {/* Eye Shape Intelligence Section */}
      <section className="bg-pearl-100/60 py-16 border-y border-pink-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-widest text-metallic-600 mb-2 font-sans">
                Ocular Classification
              </h2>
              <h3 className="font-serif text-3xl font-bold text-charcoal">
                Designed for All 6 Anatomical Eye Shapes
              </h3>
            </div>
            <Link
              href="/analyze"
              className="text-xs font-semibold text-metallic-600 hover:text-metallic-700 flex items-center gap-1.5"
            >
              <span>Detect your eye shape</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {eyeShapes.map((item) => (
              <div
                key={item.shape}
                className="bg-white rounded-2xl p-6 border border-pink-100 shadow-pearl hover:shadow-pearl-lg transition-all space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-serif text-lg font-bold text-charcoal">
                    {item.shape}
                  </h4>
                  <span className="text-[10px] font-semibold bg-pearl-200 text-metallic-600 px-2.5 py-1 rounded-full">
                    {item.badge}
                  </span>
                </div>
                <div className="text-xs font-semibold text-charcoal-800">
                  Recommended: <span className="text-metallic-600">{item.style}</span>
                </div>
                <p className="text-xs text-charcoal-600 leading-relaxed">
                  {item.description}
                </p>
                <div className="pt-2 border-t border-pink-100/80 text-[11px] text-charcoal-500 italic">
                  💡 {item.tip}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Ethical Guardrails & Safety Notice */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-white border border-pink-200/80 rounded-3xl p-8 sm:p-10 shadow-pearl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-100 text-metallic-700 text-xs font-semibold">
                <HeartHandshake className="w-3.5 h-3.5" />
                <span>Academic Project Ethics & Privacy</span>
              </div>
              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-charcoal">
                Transparent Science. Zero Model Training on User Faces.
              </h3>
              <p className="text-xs sm:text-sm text-charcoal-600 leading-relaxed">
                EyeLiner AI is an academic final-year computer vision project. 
                We adhere to strict ethical standards: deterministic rules and 478 MediaPipe landmarks are our primary pipeline. 
                NVIDIA Nemotron is an optional second opinion that requires explicit user opt-in and operates only on a cropped eye patch with all metadata stripped.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <div className="flex items-center gap-1.5 text-xs text-charcoal-700 bg-pearl-100 px-3 py-1.5 rounded-full border border-pink-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>No Camera / Webcam Required</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-charcoal-700 bg-pearl-100 px-3 py-1.5 rounded-full border border-pink-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Monk Skin Tone Scale (1-10)</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-charcoal-700 bg-pearl-100 px-3 py-1.5 rounded-full border border-pink-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Manual Overrides on All Predictions</span>
                </div>
              </div>
            </div>

            <div className="bg-pearl-100/80 border border-pink-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-charcoal font-semibold text-sm">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>Patch-Test Notice & Health Guidelines</span>
              </div>
              <p className="text-xs text-charcoal-600 leading-relaxed">
                Recommendations are algorithmic aesthetic suggestions and do not constitute ophthalmological or dermatological medical advice. 
                Always perform a 24-hour patch test before applying any new cosmetic liner or pigment formula, particularly near the tear duct or waterline.
              </p>
              <div className="pt-2">
                <Link
                  href="/about"
                  className="btn-outline-metallic text-xs py-2 px-4 inline-flex items-center gap-1.5"
                >
                  <FileCheck className="w-3.5 h-3.5" />
                  <span>Read Full Methodology & Ethics</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
