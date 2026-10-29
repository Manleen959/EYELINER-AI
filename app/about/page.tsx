import {
  ShieldAlert,
  Sparkles,
  Eye,
  AlertTriangle,
  Heart,
  Scale,
  Lock,
  Compass,
  CheckCircle2,
} from "lucide-react";

export default function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
      {/* Page Title */}
      <div className="text-center space-y-3">
        <span className="metallic-badge">Scientific Rigor & Ethics</span>
        <h1 className="text-3xl sm:text-5xl font-serif font-bold text-charcoal">
          Methodology, Limitations & Ethics
        </h1>
        <p className="text-sm text-charcoal-600 max-w-2xl mx-auto leading-relaxed">
          EyeLiner AI replaces opaque guessing with interpretable geometric vision, strict client-side privacy,
          and transparent medical disclosures.
        </p>
      </div>

      {/* Mandatory Cosmetic Safety & Patch Test Notice (Prominent Card) */}
      <div id="patch-test" className="p-6 sm:p-8 rounded-3xl bg-amber-50/90 border-2 border-amber-300 shadow-sm relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start gap-4">
          <div className="p-3 rounded-2xl bg-amber-100 text-amber-800 shrink-0">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider bg-amber-200 text-amber-900 px-2.5 py-0.5 rounded-full">
                Medical & Ophthalmic Disclaimer
              </span>
            </div>
            <h3 className="font-serif text-xl sm:text-2xl font-bold text-charcoal">
              No Medical Guarantees — Mandatory 24-Hour Patch Test Protocol
            </h3>
            <p className="text-xs sm:text-sm text-charcoal-700 leading-relaxed">
              EyeLiner AI provides purely algorithmic cosmetic recommendations for aesthetic styling. 
              <strong> We make no medical, dermatological, or ophthalmic safety guarantees.</strong> The ocular region 
              has the thinnest and most sensitive dermal barrier on the human body. Certain pigments, preservatives 
              (such as phenoxyethanol), and synthetic colorants (such as D&amp;C red dyes) can trigger contact dermatitis, 
              blepharitis, or corneal irritation.
            </p>

            <div className="p-4 rounded-xl bg-white/90 border border-amber-200 space-y-2 mt-2">
              <h4 className="text-xs font-bold text-charcoal uppercase tracking-wider">
                How to Perform a Proper Patch Test:
              </h4>
              <ol className="text-xs text-charcoal-700 space-y-1.5 list-decimal pl-4">
                <li>Apply a small coin-sized stroke of the cosmetic liner onto your inner forearm or behind the ear.</li>
                <li>Allow it to dry and leave undisturbed for 24 hours. Keep the site dry.</li>
                <li>Monitor for redness, burning, itching, swelling, or rash. If any symptom occurs, do not apply to the eyes.</li>
                <li>Avoid tightlining (applying product on the inner mucosal waterline) if you wear contact lenses or have dry eye syndrome.</li>
              </ol>
            </div>
          </div>
        </div>
      </div>

      {/* Section 1: Methodology */}
      <section className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-pearl-200 text-metallic-600">
            <Compass className="w-5 h-5" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-charcoal">
            The Geometric Vision Methodology
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-charcoal-600">
          <div className="glass-card p-6 bg-white/90 space-y-3 border border-pink-200">
            <h3 className="text-base font-serif font-bold text-charcoal">
              1. 468-Point MediaPipe Face Mesh
            </h3>
            <p className="leading-relaxed">
              Google MediaPipe FaceLandmarker provides sub-pixel normalized coordinates (x, y, z) for 468 anatomical facial vertices. 
              Key indices used for eye geometry include:
            </p>
            <ul className="list-disc pl-4 space-y-1">
              <li><strong>Medial Canthi:</strong> 133 (left), 362 (right)</li>
              <li><strong>Lateral Canthi:</strong> 33 (left), 263 (right)</li>
              <li><strong>Palpebral Fissures:</strong> 159 &amp; 145 (left), 386 &amp; 374 (right)</li>
              <li><strong>Supratarsal Crease / Lid Folds:</strong> 27, 160, 257</li>
            </ul>
          </div>

          <div className="glass-card p-6 bg-white/90 space-y-3 border border-pink-200">
            <h3 className="text-base font-serif font-bold text-charcoal">
              2. Mathematical Rule Hierarchy
            </h3>
            <p className="leading-relaxed">
              Eye shapes are derived deterministically using calibrated optical ratios rather than opaque deep classification:
            </p>
            <ul className="list-disc pl-4 space-y-1">
              <li><strong>Canthal Tilt Angle (θ):</strong> <code>atan2(Δy, Δx)</code> between canthi. Angle &lt; -2.8° indicates downturned; &gt; +6.2° indicates upturned.</li>
              <li><strong>Palpebral Aperture Ratio:</strong> <code>Height / Width</code>. Ratio &gt; 0.40 denotes round eye architecture.</li>
              <li><strong>Crease Occlusion Index:</strong> Fold proximity to lid margin. Index &gt; 0.62 denotes hooded; &lt; 0.22 denotes monolid.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Section 2: Technical Limitations */}
      <section className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-pearl-200 text-metallic-600">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-charcoal">
            Known Technical Limitations
          </h2>
        </div>

        <div className="glass-card p-6 bg-white/90 border border-pink-200 space-y-4 text-xs text-charcoal-600">
          <p className="leading-relaxed">
            While MediaPipe FaceLandmarker is remarkably resilient, browser-based vision has inherent physical bounds:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="p-3.5 rounded-xl bg-pearl-50 border border-pink-100 space-y-1">
              <strong className="text-charcoal block">Severe Asymmetry</strong>
              Up to 30% of individuals have mixed eye shapes (e.g., one hooded eyelid and one almond eyelid). 
              Our manual override drawer allows calibrating individual eye needs.
            </div>

            <div className="p-3.5 rounded-xl bg-pearl-50 border border-pink-100 space-y-1">
              <strong className="text-charcoal block">Harsh Downward Shadows</strong>
              Direct overhead lighting can cast false crease shadows over the eyelid, artificially inflating 
              the crease occlusion index.
            </div>

            <div className="p-3.5 rounded-xl bg-pearl-50 border border-pink-100 space-y-1">
              <strong className="text-charcoal block">Eyeglasses Refraction</strong>
              Thick corrective lenses distort canthal angles through optical refraction. We recommend scanning 
              without glasses under diffuse, even front lighting.
            </div>

            <div className="p-3.5 rounded-xl bg-pearl-50 border border-pink-100 space-y-1">
              <strong className="text-charcoal block">Extreme Head Pitch &amp; Roll</strong>
              Tilting your head backwards or sideways alters the horizontal canthal plane. Keep your head straight 
              and gaze directly into the camera lens.
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Ethics & Privacy Guarantees */}
      <section className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-pearl-200 text-metallic-600">
            <Lock className="w-5 h-5" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-charcoal">
            Privacy &amp; AI Ethics Policy
          </h2>
        </div>

        <div className="glass-card p-6 sm:p-8 bg-white/90 border border-pink-200 space-y-4 text-xs text-charcoal-700">
          <div className="space-y-3 leading-relaxed">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong>Zero Biometric Facial Storing:</strong> Camera frames are decoded into temporary 
                canvas bitmaps in local browser memory and discarded every frame. No facial photographs are saved to any cloud database.
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong>NVIDIA Nemotron Consent Separation:</strong> Invoking NVIDIA Nemotron requires a separate, explicit user checkbox. 
                Even when opted-in, our client sends only a tiny 128x128px cropped eye patch, never the full face or background.
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong>Inclusivity Across Eye Geometries:</strong> Conventional western beauty tutorials frequently overlook monolids, 
                deep hooded folds, and negative canthal tilts. EyeLiner AI celebrates all eye architectures with tailored, flattering techniques.
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
