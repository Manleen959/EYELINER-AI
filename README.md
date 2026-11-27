# EyeLiner AI ✦ Precision Geometric Eyeliner Studio

[![Live Demo](https://img.shields.io/badge/Live%20Demo-eyeliner--ai.vercel.app-D4789F?style=for-the-badge&logo=vercel&logoColor=white)](https://eyeliner-ai.vercel.app/)
[![Next.js](https://img.shields.io/badge/Next.js-14-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

**Live Version 1 Web Application:** [https://eyeliner-ai.vercel.app/](https://eyeliner-ai.vercel.app/)  
**Research Context:** Software & analysis core for **EyeLiner AI v2: A Camera-and-Ring-Light Smart Mirror for Eyeliner Recommendation** (*Manleen Singh — B.Tech CSE, PCTE Institute of Engineering and Technology*).

EyeLiner AI is a privacy-first, explainable cosmetic recommendation studio. **Version 1** (this web application) analyzes a single front-facing photograph in the browser using **Google MediaPipe Face Landmarker (478 landmarks)**, **CIEDE2000 Monk Skin Tone matching**, and an **expert-reviewed geometric rule engine** to recommend eyeliner color, formula type, hardness, safety level, and a real-time 2D Canvas virtual try-on—with user overrides on every prediction. **Version 2** extends this pipeline into a 3D-printed **ESP32-CAM and LED ring-light smart mirror** designed to replace uncontrolled room lighting and camera angles with fixed capture geometry.

Built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **Google MediaPipe Tasks Vision (WASM)**, **Firebase (Anonymous Auth & Firestore)**, and optional consent-gated server-side **NVIDIA Nemotron Multimodal Vision**.

---

## ✨ Key Highlights

- **On-Device 478-Point Face Mesh:** Runs MediaPipe `FaceLandmarker` directly in client-side WebAssembly (`IMAGE` mode) to extract bilateral canthal tilt, palpebral aperture ratio, and crease occlusion metrics.
- **Explainable Rule Engine & User Overrides:** Maps 6 eye shapes (`hooded`, `almond`, `monolid`, `round`, `downturned`, `upturned`) and questionnaire answers into tailored liner color, formula type, hardness, and safety guidance with clear reasons and manual overrides for every prediction.
- **Perceptual Skin-Tone Color Science:** Samples bilateral cheek and forehead ROI patches with Gray-World white balance and matches **Monk Skin Tone (1–10)** + undertone (`warm`, `cool`, `neutral`) via **CIEDE2000** in CIELAB space.
- **Real-Time 2D Canvas Virtual Try-On:** Draws Catmull-Rom spline eyeliner strokes above the detected lash line with interactive wing length, angle, thickness, finish controls, and PNG export.
- **Optional Multimodal Second Opinion:** Consent-gated `/api/verify` route sends only a metadata-stripped `256px` eye/cheek crop (under 300KB) to NVIDIA Nemotron with strict `zod` validation, an 8-second `AbortController` timeout, and per-IP rate limiting.
- **Look Vault & Derived-Only Storage:** Persists derived non-image records (Monk level, eye shape, recommendation, date) via Firebase Anonymous Auth + Firestore (`firestore.rules` owner-scoped) with one-click data deletion.

---

## 🪞 Version 1 Web App → Version 2 Smart Mirror Hardware

| Aspect | Version 1 (This Web App) | Version 2 (Smart Mirror Prototype) |
| :--- | :--- | :--- |
| **Image Source** | Photo uploaded by the user on any device | **ESP32-CAM** mounted at a fixed position on top of the mirror ring |
| **Lighting** | Uncontrolled room lighting; app warns on dark/blurry photos | **Warm-white LED strip** around the mirror frame for even illumination |
| **Distance & Angle** | Left to the user | Fixed by a **3D-printed stand, pole, and ball-joint tilt mount** |
| **User Feedback** | Photo preview + virtual try-on canvas | User sees their own face in the mirror pane while being captured |
| **Output & Storage** | Shown on page; user can override every prediction | Shown and saved (derived values only, no camera frames) after computation |
| **Analysis & Rules** | MediaPipe 478 landmarks, CIEDE2000 MST, geometric & expert rules | Reuses Version 1 analysis pipeline and rule engine |
| **Evaluation Status** | Skin-tone module evaluated on 260 FairFace photos (see below) | Prototype assembled; paired volunteer evaluation not yet measured |

### Prototype Gallery & 3D Fabrication

| Assembled Smart Mirror (LED Ring On) | Assembled Smart Mirror (LED Ring Off) | ESP32-CAM Capture Module |
| :---: | :---: | :---: |
| <img src="docs/images/prototype-led-on.jpg" alt="Assembled EyeLiner AI v2 prototype with LED ring lit" width="260"/> | <img src="docs/images/prototype-led-off.jpg" alt="Assembled EyeLiner AI v2 prototype with LED ring unlit" width="260"/> | <img src="docs/images/esp32-cam-unit.jpg" alt="ESP32-CAM capture board beside ruler" width="200"/> |

| Ring Frame 3D Printing | Stand & Ball-Joint Slicer View | Layer Preview & Printed Base |
| :---: | :---: | :---: |
| <img src="docs/images/ring-frame-3d-print.jpg" alt="3D printing the circular ring frame" width="280"/> | <img src="docs/images/stand-slicer-view.jpg" alt="Slicer view of base, pole, lock nut, and socket plate" width="240"/> | <img src="docs/images/stand-layer-preview.jpg" alt="Layer preview of stand and ball joint" width="220"/><br/><img src="docs/images/printed-stand-base.jpg" alt="Printed base and pole with three-hole mount plate" width="180"/> |

#### Version 2 Smart Mirror Data Flow
![EyeLiner AI v2 Data Flow](docs/images/v2-dataflow.png)

---

## 📊 Empirical Evaluation & Honest Limitations (Version 1)

Testing the Version 1 skin-tone module against human labels on **260 FairFace photographs** (face detected in 260 of 306 labelled images, single labeller) revealed the core limitation motivating Version 2's fixed ring-light hardware:

| Condition (260 FairFace Images) | Exact Agreement | Within-1 Monk Level | MAE (Levels) | 3-Group Balanced Acc. |
| :--- | :---: | :---: | :---: | :---: |
| **Full Pipeline (Patches + White Balance)** | **16.2%** (`0.119–0.212` CI) | **37.7%** (`0.319–0.435` CI) | **2.53** | `0.477` |
| **Without White Balance** | `11.5%` | `37.7%` | `2.57` | `0.416` |
| **Whole Face Instead of Patches** | `9.2%` | `27.3%` | `3.22` | `0.483` |
| **Mean RGB of Face (Baseline)** | `10.8%` | `30.8%` | `3.08` | `0.460` |

### Key Findings & Scope Disclosures
- **Lighting & Swatch Mismatch:** Uncontrolled room lighting caused light skin (Monk levels 1–3) to read `3.2–3.7` levels too dark on average (within-1 agreement: `0.22` light, `0.45` medium, `0.64` deep), and idealized Monk swatches are lighter than skin in real photographs.
- **What Has Not Yet Been Measured:** Eye-shape classification rules have not yet been validated against human labels, and no user study has been run. The Version 2 ESP32-CAM smart mirror is assembled, but its color accuracy, LED warm-cast calibration, mirror glare, and latency have not yet been evaluated on volunteers—so no claim is made that Version 2 improves accuracy until the paired volunteer study is completed.

![Version 1 FairFace Skin-Lightness and Mean Error Evaluation](docs/images/v1-fairface-skin-tone-eval.png)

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

1. **Pre-Trained Landmarks & Explainable Rules (No User-Photo Model Training in v1)**: Version 1 performs **no model training on uploaded user photos**—it uses pre-trained **MediaPipe Face Landmarker (478 landmarks)**, **CIEDE2000 nearest-swatch Monk Skin Tone matching**, and **deterministic geometric + expert-reviewed rules** with full user overrides on every prediction. *(In Version 2's planned smart-mirror evaluation, only device-specific Monk reference colors are learned from consenting volunteer captures under the fixed LED ring light, using cross-validation grouped by volunteer.)*
2. **No Raw Frame Storage (Derived Values Only)**: In Version 1, uploaded photos remain in your browser and are never sent to Firebase or cloud storage. Only derived analysis metadata (Monk level, eye shape, recommendation, timestamp) is saved to Look Vault, with user-controlled deletion. For Version 2's mirror hardware, the design likewise mandates storing derived values only—never raw camera frames—alongside a visible camera-active indicator and delete function.
3. **NVIDIA Nemotron as Optional Second Opinion**:
   - Requires explicit opt-in via a consent checkbox.
   - Client transmits **only a 256px cropped eye/cheek patch** (under 300KB) with metadata stripped.
   - Server enforces an **8-second timeout** (`AbortController`), per-IP rate limiting, and strict `zod` validation.
   - If Nemotron fails or times out, the app functions seamlessly on MediaPipe alone.
4. **Virtual Try-On is Real-Time Canvas Vectorization**: Eyeliner strokes are mathematically drawn as Catmull-Rom splines above the detected lash line, not generative AI hallucination.
5. **Cosmetic Safety & Patch-Test Protocol**: The system cannot detect allergies or eye health conditions; prominent disclaimers advise users to perform a 24-hour skin patch test before applying any cosmetic formula.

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
├── docs/images/              # Prototype hardware photos, 3D fabrication & eval figures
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
