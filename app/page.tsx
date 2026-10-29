import Link from "next/link";
import {
  Sparkles,
  Camera,
  ShieldCheck,
  Zap,
  Eye,
  Sliders,
  CheckCircle,
  ArrowRight,
  Palette,
  Layers,
  HeartHandshake,
  AlertTriangle,
} from "lucide-react";

export default function HomePage() {
  const eyeShapes = [
    {
      shape: "Hooded Eyes",
      style: "Batwing Wing",
      description: "Stepped wing that remains crisp and visible when the lid fold relaxes over the crease.",
      tip: "Apply with eyes open and looking straight forward to avoid fold distortion.",
      badge: "Highest Popularity",
    },
    {
      shape: "Almond Eyes",
      style: "Classic Cat-Eye",
      description: "Natural upsweep following the projection of the lower waterline outward.",
      tip: "Thin along inner two-thirds, flaring dynamically at the outer third.",
      badge: "High Symmetry",
    },
    {
      shape: "Monolid",
      style: "Floating or Soft Smudge",
      description: "Thicker pigmented upper line or floating crease liner that crowns the lash bed.",
      tip: "Waterproof gel or liquid avoids transfer onto epicanthic folds.",
      badge: "Lid Architecture",
    },
    {
      shape: "Round Eyes",
      style: "Elongated Smudge Wing",
      description: "Horizontal elongation that diffuses circular roundness for balanced symmetry.",
      tip: "Avoid lining the center waterline; extend the outer corners horizontally.",
      badge: "Elongating",
    },
    {
      shape: "Downturned Eyes",
      style: "Lifted 45° Flick",
      description: "Early-lifting wing starting slightly before the outer corner to elevate the eye plane.",
      tip: "Never follow the downward slope of the outer crease.",
      badge: "Lifting Angle",
    },
    {
      shape: "Upturned Eyes",
      style: "Balanced Straight Wing",
      description: "Subtle level or slight downward counter-angle wing that harmonizes high canthal tilt.",
      tip: "Balance with light brown or bronze on the outer lower lash line.",
      badge: "High Canthal Tilt",
    },
  ];

  return (
    <div className="relative overflow-hidden">
      {/* Decorative Pearl Glow Background */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[600px] bg-radial-pearl pointer-events-none -z-10" />

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-20 md:pt-20 md:pb-28">
        <div className="text-center max-w-3xl mx-auto space-y-6">
          {/* Tag Pill */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-pearl-100 border border-pink-200/80 shadow-xs">
            <span className="flex h-2 w-2 rounded-full bg-metallic-400 animate-ping" />
            <span className="text-xs font-semibold uppercase tracking-wider text-charcoal-800">
              On-Device Geometric AI • MediaPipe 468 Mesh
            </span>
          </div>

          {/* Main Title */}
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-serif font-bold text-charcoal tracking-tight leading-[1.15]">
            Flawless Eyeliner, Designed for Your{" "}
            <span className="metallic-gradient-text">Unique Eye Geometry</span>
          </h1>

          {/* Subtitle */}
          <p className="text-base sm:text-lg text-charcoal-600 font-sans leading-relaxed max-w-2xl mx-auto">
            Say goodbye to smudged wings and hidden creases. Our in-browser computer vision analyzes your
            canthal tilt, lid depth, and undertone to map the mathematically optimal liner stroke in real time.
          </p>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link
              href="/analyze"
              className="btn-metallic w-full sm:w-auto text-sm sm:text-base py-3.5 px-8 shadow-lg shadow-pink-300/40"
            >
              <Camera className="w-5 h-5" />
              <span>Launch Live Camera Studio</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </Link>

            <Link
              href="/about"
              className="btn-outline-metallic w-full sm:w-auto text-sm sm:text-base py-3.5 px-7"
            >
              <span>Explore The Geometric Rules</span>
            </Link>
          </div>

          {/* Privacy Badges Strip */}
          <div className="pt-6 flex flex-wrap items-center justify-center gap-4 sm:gap-8 text-xs text-charcoal-600">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>100% Client-Side Detection</span>
            </div>
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-metallic-500" />
              <span>Sub-30ms Real-Time Inference</span>
            </div>
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-pink-500" />
              <span>No Images Saved Ever</span>
            </div>
          </div>
        </div>

        {/* Hero Interactive Visual Showcase Card */}
        <div className="mt-16 max-w-5xl mx-auto">
          <div className="glass-card p-6 sm:p-10 border border-pink-200/80 shadow-pearl-lg relative overflow-hidden">
            <div className="flex flex-col lg:flex-row items-center gap-8 justify-between">
              <div className="space-y-4 max-w-md">
                <span className="metallic-badge">Live Geometric Analysis Demo</span>
                <h3 className="text-2xl sm:text-3xl font-serif font-bold text-charcoal">
                  Deterministic Facial Landmarking
                </h3>
                <p className="text-sm text-charcoal-600 leading-relaxed">
                  Rather than guessing with uninterpretable black-box models, EyeLiner AI measures precise 3D landmark
                  coordinates across your medial and lateral canthi, iris ratio, and eyelid hooding depth.
                </p>
                <div className="space-y-2 pt-2">
                  <div className="flex items-center gap-2 text-xs text-charcoal-700">
                    <CheckCircle className="w-4 h-4 text-metallic-400" />
                    <span>Canthal Tilt Angle (degrees positive/negative)</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-charcoal-700">
                    <CheckCircle className="w-4 h-4 text-metallic-400" />
                    <span>Palpebral Aperture Height-to-Width Ratio</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-charcoal-700">
                    <CheckCircle className="w-4 h-4 text-metallic-400" />
                    <span>Cheek & Forehead RGB Skin Undertone Calibration</span>
                  </div>
                </div>
              </div>

              {/* Graphic Mock of the 468-point mesh */}
              <div className="w-full lg:w-96 bg-pearl-100 rounded-2xl p-6 border border-pink-200/60 text-center relative">
                <div className="w-full aspect-[4/3] rounded-xl bg-white border border-pink-100 flex flex-col items-center justify-center p-4 relative shadow-inner">
                  {/* Eye Contour SVG Illustration */}
                  <svg className="w-48 h-28 text-metallic-400" viewBox="0 0 200 100" fill="none">
                    {/* Almond Eye Outline */}
                    <path
                      d="M 20,50 Q 100,10 180,50 Q 100,90 20,50 Z"
                      stroke="#E8A1BF"
                      strokeWidth="2.5"
                      strokeDasharray="4 2"
                    />
                    {/* Iris */}
                    <circle cx="100" cy="50" r="22" stroke="#D4789F" strokeWidth="2" fill="#FFF7FA" />
                    <circle cx="100" cy="50" r="9" fill="#2B2B33" />
                    {/* Batwing / Recommended Liner Vector */}
                    <path
                      d="M 30,50 Q 95,28 160,42 L 185,25 L 175,44 Q 100,32 30,50 Z"
                      fill="#C45885"
                      opacity="0.85"
                    />
                    {/* Landmark dots */}
                    <circle cx="20" cy="50" r="3.5" fill="#2B2B33" />
                    <circle cx="180" cy="50" r="3.5" fill="#2B2B33" />
                    <circle cx="100" cy="20" r="3.5" fill="#D4789F" />
                    <circle cx="100" cy="80" r="3.5" fill="#D4789F" />
                  </svg>
                  <span className="text-[11px] font-semibold text-charcoal-800 mt-2">
                    MediaPipe 468 Mesh + Canthal Vector
                  </span>
                  <span className="text-[10px] text-metallic-500 font-mono">
                    Tilt: +5.2° • Ratio: 0.38 • Shape: Almond
                  </span>
                </div>
                <div className="mt-4 flex items-center justify-between text-xs text-charcoal-600 px-1">
                  <span>Confidence: <strong className="text-emerald-700">96.4%</strong></span>
                  <span>Liner: <strong className="text-charcoal-900">Classic Wing</strong></span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="bg-pearl-100/60 py-20 border-y border-pink-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto space-y-3 mb-16">
            <span className="metallic-badge">Transparent Engineering</span>
            <h2 className="text-3xl sm:text-4xl font-serif font-bold text-charcoal">
              How EyeLiner AI Works
            </h2>
            <p className="text-sm text-charcoal-600 leading-relaxed">
              Three synchronized steps combining verified anatomical mathematics with optional NVIDIA multimodal vision.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Step 1 */}
            <div className="glass-card p-8 space-y-4 bg-white/90">
              <div className="w-12 h-12 rounded-2xl bg-pearl-200 flex items-center justify-center text-metallic-600 font-bold font-serif text-lg border border-pink-200">
                01
              </div>
              <h3 className="text-xl font-serif font-bold text-charcoal">
                Real-Time Mesh Extraction
              </h3>
              <p className="text-xs text-charcoal-600 leading-relaxed">
                Your webcam feeds directly into a local WebAssembly instance of Google MediaPipe FaceLandmarker. 
                Zero video frames or facial photographs ever leave your browser.
              </p>
              <div className="text-[11px] font-semibold text-metallic-600 flex items-center gap-1.5 pt-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Zero Cloud Storage Policy</span>
              </div>
            </div>

            {/* Step 2 */}
            <div className="glass-card p-8 space-y-4 bg-white/90">
              <div className="w-12 h-12 rounded-2xl bg-pearl-200 flex items-center justify-center text-metallic-600 font-bold font-serif text-lg border border-pink-200">
                02
              </div>
              <h3 className="text-xl font-serif font-bold text-charcoal">
                Deterministic Eye Geometry
              </h3>
              <p className="text-xs text-charcoal-600 leading-relaxed">
                Rules compute canthal angle, palpebral curvature, and eyelid fold obstruction to identify 
                hooded, almond, monolid, round, downturned, or upturned eye structures with verified confidence.
              </p>
              <div className="text-[11px] font-semibold text-metallic-600 flex items-center gap-1.5 pt-2">
                <Sliders className="w-4 h-4 text-metallic-500" />
                <span>Mathematical Rules Hierarchy</span>
              </div>
            </div>

            {/* Step 3 */}
            <div className="glass-card p-8 space-y-4 bg-white/90">
              <div className="w-12 h-12 rounded-2xl bg-pearl-200 flex items-center justify-center text-metallic-600 font-bold font-serif text-lg border border-pink-200">
                03
              </div>
              <h3 className="text-xl font-serif font-bold text-charcoal">
                Optional Nemotron Second Opinion
              </h3>
              <p className="text-xs text-charcoal-600 leading-relaxed">
                With your explicit one-click consent, an ephemeral cropped 128px eye patch is sent to 
                NVIDIA Nemotron vision API for color nuance confirmation. Never overrides primary geometry.
              </p>
              <div className="text-[11px] font-semibold text-metallic-600 flex items-center gap-1.5 pt-2">
                <Sparkles className="w-4 h-4 text-metallic-500" />
                <span>Strict 8s Fallback Guarantee</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Eye Shape Taxonomy Catalog */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-16">
          <span className="metallic-badge">The Style Catalog</span>
          <h2 className="text-3xl sm:text-4xl font-serif font-bold text-charcoal">
            Engineered For Every Eyelid Architecture
          </h2>
          <p className="text-sm text-charcoal-600 leading-relaxed">
            Every eye shape requires distinct vector lines to prevent hooded folds from swallowing the wing 
            or round shapes from looking startled.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {eyeShapes.map((item) => (
            <div
              key={item.shape}
              className="glass-card p-6 bg-white/80 flex flex-col justify-between hover:scale-[1.01] transition-transform"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-metallic-600 bg-pearl-100 px-3 py-1 rounded-full border border-pink-200/60">
                    {item.badge}
                  </span>
                  <span className="text-xs font-mono text-charcoal-400">Geometry-Matched</span>
                </div>
                <h3 className="text-xl font-serif font-bold text-charcoal">{item.shape}</h3>
                <div className="inline-block px-3 py-1 bg-pearl-100 text-charcoal-900 rounded-lg text-xs font-semibold">
                  Recommended: <span className="text-metallic-600 font-bold">{item.style}</span>
                </div>
                <p className="text-xs text-charcoal-600 leading-relaxed">{item.description}</p>
              </div>

              <div className="pt-4 mt-4 border-t border-pink-100/80 text-[11px] text-charcoal-500 flex items-start gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-metallic-400 shrink-0 mt-0.5" />
                <span>Pro Tip: {item.tip}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Big CTA Banner */}
        <div className="mt-16 glass-card p-8 sm:p-12 text-center bg-metallic-pink/15 border border-pink-300 relative overflow-hidden">
          <div className="max-w-2xl mx-auto space-y-5">
            <h3 className="text-2xl sm:text-4xl font-serif font-bold text-charcoal">
              Discover Your Personalized Liner Geometry
            </h3>
            <p className="text-sm text-charcoal-600">
              No downloads, no logins required to test. Completely private, running directly on your device.
            </p>
            <div className="pt-2">
              <Link href="/analyze" className="btn-metallic py-3.5 px-8 text-sm">
                <Camera className="w-4 h-4" />
                <span>Open Camera Studio Now</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Safety & Patch Test Disclaimer Notice */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        <div className="p-6 rounded-2xl bg-pearl-100 border border-pink-200 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-white border border-pink-200 shrink-0">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-charcoal">
                Patch Test Reminder
              </h4>
              <p className="text-xs text-charcoal-600">
                EyeLiner AI recommendations are purely aesthetic suggestions. Always test cosmetic formulas 24h prior to use.
              </p>
            </div>
          </div>
          <Link
            href="/about#patch-test"
            className="text-xs font-semibold text-metallic-600 hover:text-metallic-700 underline shrink-0"
          >
            Read Safety Protocol &rarr;
          </Link>
        </div>
      </section>
    </div>
  );
}
