import Link from "next/link";
import { Sparkles, ShieldAlert, Heart, Lock, CheckCircle2 } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-pearl-100 border-t border-pink-200/70 pt-16 pb-12 mt-20 text-charcoal">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Disclaimer Box - Mandatory Patch Test Notice */}
        <div className="mb-12 bg-white/90 border border-amber-200 rounded-2xl p-6 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 left-0 w-2 h-full bg-amber-400" />
          <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200/60 shrink-0">
              <ShieldAlert className="w-6 h-6 text-amber-700" />
            </div>
            <div className="space-y-1">
              <h4 className="font-semibold text-charcoal text-sm tracking-wide flex items-center gap-2">
                <span>Cosmetic Safety & Medical Disclaimer</span>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                  Important Notice
                </span>
              </h4>
              <p className="text-xs text-charcoal-600 leading-relaxed">
                EyeLiner AI recommendations are purely algorithmic and intended for cosmetic styling aesthetics only. 
                <strong> No medical, ophthalmic, or dermatological guarantees are made.</strong> Always perform a 24-hour 
                skin patch test on the inner wrist or behind the ear before applying any new cosmetic liner or pigment formula, 
                especially around the delicate ocular region. Discontinue use immediately if irritation, stinging, or redness develops.
              </p>
            </div>
          </div>
        </div>

        {/* Main Footer Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-12 border-b border-pink-200/50">
          {/* Brand Info */}
          <div className="md:col-span-1 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-metallic-pink flex items-center justify-center shadow-xs">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <span className="font-serif text-xl font-bold tracking-tight text-charcoal">
                EyeLiner<span className="metallic-gradient-text ml-0.5">AI</span>
              </span>
            </div>
            <p className="text-xs text-charcoal-600 leading-relaxed">
              Precision geometric eyeliner recommendations powered by on-device MediaPipe 478 face mesh 
              and optional NVIDIA Nemotron vision refinement.
            </p>
            <div className="flex items-center gap-2 text-xs text-emerald-700 font-medium">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>Uploaded photos stay in your browser and are never saved to cloud storage.</span>
            </div>
          </div>

          {/* Navigation Links */}
          <div>
            <h5 className="text-xs font-bold uppercase tracking-widest text-charcoal-800 mb-4 font-sans">
              Studio & Tools
            </h5>
            <ul className="space-y-2.5 text-xs">
              <li>
                <Link href="/analyze" className="text-charcoal-600 hover:text-metallic-600 transition-colors">
                  Upload & Analyze
                </Link>
              </li>
              <li>
                <Link href="/tryon" className="text-charcoal-600 hover:text-metallic-600 transition-colors">
                  Virtual Try-On Canvas
                </Link>
              </li>
              <li>
                <Link href="/history" className="text-charcoal-600 hover:text-metallic-600 transition-colors">
                  Look Vault & History
                </Link>
              </li>
              <li>
                <Link href="/evaluation" className="text-charcoal-600 hover:text-metallic-600 transition-colors">
                  Evaluation & Benchmarks
                </Link>
              </li>
              <li>
                <Link href="/about" className="text-charcoal-600 hover:text-metallic-600 transition-colors">
                  Methodology & Ethics
                </Link>
              </li>
            </ul>
          </div>

          {/* Technical Architecture */}
          <div>
            <h5 className="text-xs font-bold uppercase tracking-widest text-charcoal-800 mb-4 font-sans">
              AI Architecture
            </h5>
            <ul className="space-y-2.5 text-xs text-charcoal-600">
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-metallic-400" />
                <span>MediaPipe 478 Face Mesh</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-metallic-400" />
                <span>Monk Skin Tone Scale (1-10)</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-metallic-400" />
                <span>Deterministic Geometric Rules</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-metallic-400" />
                <span>NVIDIA Nemotron (Consent-only second opinion)</span>
              </li>
            </ul>
          </div>

          {/* Privacy & Safety Pledge */}
          <div>
            <h5 className="text-xs font-bold uppercase tracking-widest text-charcoal-800 mb-4 font-sans">
              Privacy & Ethics
            </h5>
            <p className="text-xs text-charcoal-600 leading-relaxed mb-3">
              We uphold strict privacy-by-design. MediaPipe runs strictly in client WebAssembly. NVIDIA Nemotron vision receives only a small cropped eye/cheek image after explicit consent, never stored.
            </p>
            <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-metallic-600">
              <Heart className="w-3 h-3 text-metallic-400 fill-metallic-400" />
              <span>Inclusive design across all tones & shapes</span>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-charcoal-400 gap-4">
          <p>© {new Date().getFullYear()} EyeLiner AI Studio. Final-Year Research Project.</p>
          <div className="flex items-center gap-6">
            <Link href="/about" className="hover:text-charcoal-800 transition-colors">
              Privacy Protocol
            </Link>
            <Link href="/about#patch-test" className="hover:text-charcoal-800 transition-colors">
              Patch Test Guide
            </Link>
            <Link href="/evaluation" className="hover:text-charcoal-800 transition-colors">
              Fairness Transparency
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
