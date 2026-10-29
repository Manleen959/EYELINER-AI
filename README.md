# EyeLiner AI ✦ Camera-Based Geometric Eyeliner Recommendation

A production-ready web application providing personalized eyeliner styling recommendations tailored to your individual eyelid anatomy, canthal tilt, and skin undertone.

Built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **Google MediaPipe Tasks Vision**, and optional server-side **NVIDIA Nemotron Multimodal Vision**.

---

## 🎨 Theme: Pearl & Metallic Pink

- **Base Background:** Clean White (`#FFFFFF`)
- **Pearl Surfaces:** Soft Iridescent Pearl (`#FFF7FA`, `#FEEFF4`)
- **Metallic Pink Accents:** `linear-gradient(135deg, #F7C6D9, #E8A1BF, #D4789F, #F4D2E1)`
- **Typography:** Charcoal (`#2B2B33`), with **Playfair Display** for headings and **Inter** for UI/body text
- **Component Design:** Rounded-2xl subtle glass cards (`backdrop-blur-md`), gentle box-shadows, and a high-sheen hover transition effect on interactive elements.

---

## 🏛️ Core Architectural Principles

1. **NO Model Training**: MediaPipe 468-point facial landmarks and deterministic anatomical formulas are the **authoritative primary pipeline**.
2. **NVIDIA Nemotron as Optional Second Opinion**:
   - Requires a separate, explicit user opt-in consent checkbox.
   - Client sends **only a 128x128px cropped eye patch**, never the full video frame or face.
   - Ephemeral processing; zero biometric storage.
   - Enforces a strict **8-second server-side timeout (`AbortController`)** with automatic graceful degradation to MediaPipe alone if unreachable.
   - **Never overrides** geometric shape classifications; provides subtle formula and finish suggestions only.
3. **Transparent Confidence & Manual Override**: Every prediction shows confidence metrics; users can manually calibrate their eye shape and undertone at any time.
4. **Mandatory Patch-Test Protocol**: Prominent cosmetic and medical disclaimers guiding users on safe 24-hour skin patch testing before applying pigments.

---

## 📂 Project Structure

```
├── app/
│   ├── layout.tsx         # Root layout with fonts, SEO tags, Navbar & Footer
│   ├── globals.css        # Pearl & Metallic Pink design tokens & sheen effects
│   ├── icon.tsx           # Dynamic edge favicon
│   ├── page.tsx           # Landing page (hero, how-it-works, eye catalog, privacy)
│   ├── analyze/
│   │   └── page.tsx       # Live camera studio, questionnaire, results & manual override
│   ├── history/
│   │   └── page.tsx       # Look Vault (saved looks from Firestore/local cache)
│   ├── evaluation/
│   │   └── page.tsx       # Precision metrics dashboard, latency SLAs, benchmarks
│   ├── about/
│   │   └── page.tsx       # Methodology, geometric rules, limitations & ethics
│   └── api/
│       └── nemotron/
│           └── route.ts   # Secure server-side route for optional Nemotron second opinion
├── components/
│   ├── Navbar.tsx         # Navigation bar with mobile drawer and privacy badges
│   ├── Footer.tsx         # Footer with mandatory patch-test cosmetic disclaimer
│   ├── LoadingSkeleton.tsx# Shimmer skeletons for camera and data cards
│   └── ErrorBanner.tsx    # Accessible error notifications with retry callbacks
├── lib/
│   ├── vision.ts          # MediaPipe FaceLandmarker loader and 128px eye cropper
│   ├── eyeshape.ts        # Canthal tilt, palpebral aperture, and crease calculations
│   ├── color.ts           # RGB skin undertone calibration and palette matching
│   ├── recommend.ts       # Eyeliner style, stroke, and formula recommendation engine
│   ├── nemotron.ts        # NVIDIA Nemotron client with 8-second AbortController
│   ├── fusion.ts          # Safe prediction fusion prioritizing MediaPipe rules
│   └── firebase.ts        # Firebase Anonymous Auth & Firestore persistence
├── data/
│   ├── styles.ts          # Eye shape taxonomy, SVG strokes, and color database
│   └── products.ts        # Curated eyeliner formulas with safety patch notes
├── scripts/
│   └── test-rules.js      # Automated validation script for geometric rule precision
├── .env.example           # Template for server and client environment variables
└── README.md
```

---

## 🚀 Getting Started

### 1. Prerequisites
- Node.js 18+ (tested on v20 and v24)
- npm 9+

### 2. Installation
```bash
npm install
```

### 3. Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

Configure your credentials:
- `NVIDIA_API_KEY`: Required only for the optional server-side Nemotron second opinion (`https://integrate.api.nvidia.com/v1`).
- `NEXT_PUBLIC_FIREBASE_*`: Firebase Anonymous Authentication & Firestore credentials. *(If omitted, the app gracefully falls back to local storage automatically.)*

### 4. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to view the application.

### 5. Automated Rule Validation
Run the benchmark test suite to verify geometric classification rules:
```bash
node scripts/test-rules.js
```

### 6. Production Build & Typecheck
```bash
npm run build
```

---

## 🛡️ Privacy & Compliance
- **Zero Cloud Video Storage**: Video frames are decoded into WebAssembly memory on your client device and never leave your browser.
- **Cropped ROI Enforcement**: Server API rejects any payload exceeding 128px crop bounds.
- **Ophthalmic Safety Notice**: Cosmetic algorithms provide aesthetic guidance only. Always conduct a 24-hour forearm patch test before applying any new eyeliner formula.
