# EyeLiner AI ✦ Precision Geometric Eyeliner Studio

A production-grade, privacy-first computer vision web application providing personalized eyeliner styling recommendations tailored to your exact eyelid anatomy, canthal tilt, and Monk Skin Tone.

Built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **Google MediaPipe Tasks Vision**, and optional server-side **NVIDIA Nemotron Multimodal Vision**.

---

## 🎨 Theme: "Pearl & Metallic Pink"
- **Base Background:** Clean White (`#FFFFFF`)
- **Pearl Surfaces:** Soft Iridescent Pearl (`#FFF7FA`, `#FEEFF4`)
- **Metallic Pink Gradient:** `linear-gradient(135deg, #F7C6D9, #E8A1BF, #D4789F, #F4D2E1)`
- **Typography:** Charcoal text (`#2B2B33`), with **Playfair Display** for headings and **Inter** for UI/body text
- **Components:** Rounded-2xl glass cards (`backdrop-blur-md`), pearl shadows, and subtle sheen micro-animations.

---

## 🏛️ System Architecture

```mermaid
flowchart TD
    User([User uploads photo]) --> EXIF[EXIF orientation & 1280px downscale]
    EXIF --> Gate{Quality Gate Check}
    Gate -- Fails --> Reject[Friendly quality error prompt]
    Gate -- Passes --> MP[MediaPipe 478 FaceMesh in IMAGE mode]
    
    MP --> Geo[Bilateral Eye Geometry:\nCanthal tilt, aperture, crease occlusion]
    MP --> Color[Cheek & Forehead Patches:\nGray-World WB, CIEDE2000 Monk Skin Tone 1-10]
    
    Geo --> Rules[Rule Engine: eyeshape-rules.json]
    Color --> RulesRec[Recommender: rules.json]
    
    Rules --> Result[Predicted Eye Shape + Confidence + Explainability]
    RulesRec --> RecResult[Ranked Colors, Type, Hardness, Smudge Band]
    
    Result --> Consent{User Nemotron Opt-in?}
    Consent -- No --> Primary[Pure MediaPipe Rule Output]
    Consent -- Yes --> Crop[256px Crop Eye/Cheek < 300KB]
    Crop --> NemoAPI[/api/verify: NVIDIA Nemotron Vision 8s timeout]
    NemoAPI --> Fusion[Multimodal Agreement Fusion]
    
    Primary --> Canvas[Virtual Try-On 2D Canvas Engine]
    Fusion --> Canvas
    Canvas --> UserPreview([Interactive Slider, Finish Controls & PNG Export])
    Canvas --> CloudSave[Firebase Anonymous Auth & Firestore]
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

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ (tested on Node v20/v24)
- npm or yarn

### Installation
```bash
git clone https://github.com/manleen/eyeliner-ai.git
cd eyeliner-ai
npm install
```

### Environment Configuration
Create a `.env.local` file in the root directory:
```bash
# NVIDIA Nemotron Vision API (Server-side ONLY)
NVIDIA_API_KEY=your_nvidia_api_key_here
NEMOTRON_MODEL=nvidia/nemotron-3.5-bolt-e4b

# Firebase Configuration (Anonymous Auth & Firestore)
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
