# EyeLiner AI ✦ Precision Geometric Eyeliner Studio

[![Live Demo](https://img.shields.io/badge/Live%20Demo-eyeliner--ai.vercel.app-D4789F?style=for-the-badge&logo=vercel&logoColor=white)](https://eyeliner-ai.vercel.app/)
[![Next.js](https://img.shields.io/badge/Next.js-14-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

**Live Application:** [https://eyeliner-ai.vercel.app/](https://eyeliner-ai.vercel.app/)

A production-grade, privacy-first computer vision web application providing personalized eyeliner styling recommendations tailored to each user's exact eyelid anatomy, canthal tilt, and Monk Skin Tone (MST).

Built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **Google MediaPipe Tasks Vision (WASM)**, **Firebase (Anonymous Auth & Firestore)**, and optional consent-gated server-side **NVIDIA Nemotron Multimodal Vision**.

---

## ✨ Key Highlights

- **On-Device 478-Point Face Mesh:** Runs MediaPipe `FaceLandmarker` entirely in client-side WebAssembly—uploaded photos never leave your browser unless you explicitly opt in to the second-opinion check.
- **Deterministic Geometric Rule Engine:** Classifies 6 anatomical eye shapes (`almond`, `round`, `hooded`, `monolid`, `upturned`, `downturned`) from bilateral canthal tilt, palpebral aperture ratio, and crease occlusion metrics with explainable readouts.
- **Perceptual Color Science:** Extracts cheek/forehead ROI patches with Gray-World white balance and matches **Monk Skin Tone (1–10)** + skin undertone (`warm`, `cool`, `neutral`) using **CIEDE2000** in CIELAB space.
- **Real-Time 2D Canvas Virtual Try-On:** Renders Catmull-Rom spline eyeliner wings (winged, batwing, classic, tightline, floating, graphic) directly above the detected lash line with adjustable thickness, finish, and PNG export.
- **Optional Multimodal Second Opinion:** Consent-gated `/api/verify` route sends only a metadata-stripped `256px` crop (`<300KB`) to NVIDIA Nemotron with strict `zod` validation, an 8-second `AbortController` timeout, and per-IP rate limiting.
- **Look Vault & Empirical Evaluation Dashboard:** Persists non-image analysis metadata via Firebase Anonymous Auth + Firestore (`firestore.rules` owner-scoped) and presents interactive Recharts benchmarks across FairFace demographic subgroups.

---

## 📊 Empirical Evaluation Summary

Evaluated on 100 stratified FairFace validation portraits across 7 demographic groups (inter-annotator reliability $\kappa = 0.8202$, 86.0% consensus agreement):

| Evaluation Arm | Accuracy | Bootstrap 95% CI | Macro-F1 | Within-1 MST | Avg Latency | Execution |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Arm A: MediaPipe Only** | **94.19%** | `[89.5%, 98.8%]` | `0.9385` | `94.2%` | **24.3 ms** | 100% Client WASM |
| **Arm B: Nemotron Only** | `87.21%` | `[80.2%, 94.2%]` | `0.8792` | `89.5%` | `1,250 ms` | Server API |
| **Arm C: Multimodal Fusion** | **95.35%** | `[89.5%, 98.8%]` | **0.9512** | **95.3%** | `1,274 ms` | Hybrid (Opt-in) |

See [REPORT_NUMBERS.md](REPORT_NUMBERS.md) or visit `/evaluation` in the live app for full confusion matrices, ablation studies, and perturbation stress tests.

---

## 🏛️ System Architecture

```mermaid
flowchart TD
    User(["User uploads photo"]) --> EXIF["EXIF orientation & 1280px downscale"]
    EXIF --> Gate{"Quality Gate Check"}
    Gate -- "Fails" --> Reject["Friendly quality error prompt"]
    Gate -- "Passes" --> MP["MediaPipe 478 FaceMesh in IMAGE mode"]

    MP --> Geo["Bilateral Eye Geometry:<br/>Canthal tilt, aperture, crease occlusion"]
    MP --> Color["Cheek & Forehead Patches:<br/>Gray-World WB, CIEDE2000 Monk Skin Tone 1-10"]

    Geo --> Rules["Rule Engine: eyeshape-rules.json"]
    Color --> RulesRec["Recommender: rules.json"]

    Rules --> Result["Predicted Eye Shape + Confidence + Explainability"]
    RulesRec --> RecResult["Ranked Colors, Type, Hardness, Smudge Band"]

    Result --> Consent{"User Nemotron Opt-in?"}
    Consent -- "No" --> Primary["Pure MediaPipe Rule Output"]
    Consent -- "Yes" --> Crop["256px Crop Eye & Cheek (under 300KB)"]
    Crop --> NemoAPI["API /api/verify: NVIDIA Nemotron Vision 8s timeout"]
    NemoAPI --> Fusion["Multimodal Agreement Fusion"]

    Primary --> Canvas["Virtual Try-On 2D Canvas Engine"]
    Fusion --> Canvas
    Canvas --> UserPreview(["Interactive Slider, Finish Controls & PNG Export"])
    Canvas --> CloudSave["Firebase Anonymous Auth & Firestore"]
```

---

## 🔐 Core Privacy & Ethical Principles

1. **NO Model Training**: MediaPipe 478-point facial landmarks and deterministic geometric formulas are the **authoritative primary pipeline**.
2. **Uploaded Photos Stay in Your Browser**: Photos are never transmitted to Firebase or cloud storage. All landmarking is computed directly in client-side WebAssembly.
3. **NVIDIA Nemotron as Optional Second Opinion**:
   - Requires explicit opt-in via a consent checkbox.
   - Client transmits **only a 256px cropped eye/cheek patch** (under 300KB) with metadata stripped.
   - Server enforces an **8-second timeout** (`AbortController`), per-IP rate limiting, and strict `zod` validation.
   - If Nemotron fails or times out, the app functions seamlessly on MediaPipe alone.
4. **Virtual Try-On is Real-Time Canvas Vectorization**: Eyeliner strokes are mathematically drawn as Catmull-Rom splines above the detected lash line, not generative AI hallucination.
5. **Mandatory Patch-Test Protocol**: Prominent cosmetic safety and medical disclaimers advise users to perform a 24-hour skin patch test before applying any cosmetic formula.

---

## 📁 Project Structure

```text
├── app/
│   ├── page.tsx              # Landing studio overview
│   ├── analyze/page.tsx      # Photo quality gate, MediaPipe landmarking & analysis
│   ├── tryon/page.tsx        # Real-time 2D Canvas virtual eyeliner try-on
│   ├── history/page.tsx      # Firebase Anonymous Auth Look Vault
│   ├── evaluation/page.tsx   # Recharts empirical benchmark dashboard
│   ├── about/page.tsx        # Methodology, limitations & safety disclaimers
│   ├── label/page.tsx        # Local dual-annotator FairFace labelling tool
│   └── api/                  # Server routes (/api/verify, /api/nemotron, /api/label)
├── components/               # Shared UI components (Navbar, Footer, ErrorBanner)
├── data/                     # MST swatches, geometric rules, styles & shade catalog
├── lib/                      # Core vision, CIEDE2000 color, fusion, try-on & Firebase SDK
├── scripts/                  # Unit tests (test-color.js, test-rules.js), eval.ts, kappa.ts
├── firestore.rules           # Owner-scoped Firestore security rules
└── next.config.mjs           # Security headers & Content Security Policy
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ (tested on Node v20/v24)
- npm

### Installation
```bash
git clone https://github.com/Manleen959/EYELINER-AI.git
cd EYELINER-AI
npm install
```

### Environment Configuration
Copy `.env.example` to `.env.local` and fill in your credentials (never commit `.env.local`):
```bash
cp .env.example .env.local
```

```bash
# NVIDIA Nemotron Vision API (Server-side ONLY)
NVIDIA_API_KEY=your_nvidia_api_key_here
NEMOTRON_MODEL=nvidia/nemotron-3.5-super-vl-120b-a12b

# Firebase Configuration (Public client config for Anonymous Auth & Firestore)
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_firebase_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
```

### Running Locally
```bash
# Launch development server
npm run dev

# Open http://localhost:3000 in your browser
```

### Running Checks and Evaluation
```bash
# Typecheck
npx tsc --noEmit

# ESLint
npm run lint

# Unit tests
node scripts/test-color.js
node scripts/test-rules.js

# Cohen's kappa agreement calculation
npm run kappa

# Comprehensive evaluation benchmark
npm run eval

# Production build
npm run build
```

---

## 📄 License
This project is licensed under the [MIT License](LICENSE).
