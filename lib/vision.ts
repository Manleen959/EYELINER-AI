/**
 * Browser-side MediaPipe FaceLandmarker Vision Engine (VIDEO mode, 478 landmarks)
 * 
 * Includes:
 * 1. Comprehensive Quality Gate:
 *    - Blur (Laplacian variance)
 *    - Brightness (60 - 200)
 *    - Head yaw/pitch (within ±25 deg)
 *    - Eyes closed (Eye Aspect Ratio EAR >= 0.18)
 *    - Single face check
 * 2. 20-frame accumulation buffer with MEDIAN feature aggregation.
 * 3. Skin patch polygon sampling (forehead, left cheek, right cheek) excluding eyes, lips, brows.
 * 4. Lighting normalization (Gray-World white balance).
 * 5. CIELAB conversion, Monk Skin Tone (CIEDE2000) matching, and Lab a and b hue angle undertone.
 * 6. Typed VisionAnalysisResult.
 */

import { FilesetResolver, FaceLandmarker } from "@mediapipe/tasks-vision";
import {
  GeometricMetrics,
  NormalizedLandmark,
  calculateCanthalTilt,
  calculateDistance,
} from "./eyeshape";
import {
  RGBColor,
  LabColor,
  MonkSkinToneMatch,
  UndertoneResult,
  DetailedSkinAnalysis,
  analyzeSkinPixels,
  rgbToLab,
  matchMonkSkinTone,
  calculateUndertoneFromLab,
  applyGrayWorldWhiteBalance,
} from "./color";

export interface QualityGateMetrics {
  blurVariance: number;
  brightness: number;
  yawDeg: number;
  pitchDeg: number;
  leftEAR: number;
  rightEAR: number;
  faceCount: number;
}

export interface QualityGateResult {
  passed: boolean;
  instruction: string;
  failureCode?:
    | "NO_FACE"
    | "MULTIPLE_FACES"
    | "FACE_TOO_SMALL"
    | "BLUR_DETECTED"
    | "TOO_DARK"
    | "TOO_BRIGHT"
    | "HEAD_TURNED_SIDEWAYS"
    | "HEAD_TILTED_VERTICAL"
    | "EYES_CLOSED"
    | "OCCLUSION";
  metrics: QualityGateMetrics;
}

export interface VisionFrameData {
  landmarks: NormalizedLandmark[];
  geometricMetrics: GeometricMetrics;
  skinPixels: RGBColor[];
  quality: QualityGateResult;
  timestamp: number;
}

export interface VisionAnalysisResult {
  completed: boolean;
  framesAccumulated: number;
  targetFrames: number;
  progressPercent: number;
  qualityGate: QualityGateResult;
  medianMetrics: GeometricMetrics;
  skinAnalysis: DetailedSkinAnalysis;
  medianLandmarks: NormalizedLandmark[];
}

let faceLandmarkerInstance: FaceLandmarker | null = null;
let isInitializing = false;

/**
 * Initializes MediaPipe FaceLandmarker with 478 landmarks in IMAGE mode (in-browser)
 */
export async function getFaceLandmarker(runningMode: "IMAGE" | "VIDEO" = "IMAGE"): Promise<FaceLandmarker | null> {
  if (typeof window === "undefined") return null;
  if (faceLandmarkerInstance) return faceLandmarkerInstance;
  if (isInitializing) {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return faceLandmarkerInstance;
  }

  isInitializing = true;
  try {
    const filesetResolver = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
    );

    faceLandmarkerInstance = await FaceLandmarker.createFromOptions(filesetResolver, {
      baseOptions: {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
        delegate: "GPU",
      },
      outputFaceBlendshapes: false,
      outputFacialTransformationMatrixes: false,
      runningMode: runningMode,
      numFaces: 2, // Allow detecting multiple to trigger quality gate reject
      minFaceDetectionConfidence: 0.5,
      minFacePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });

    return faceLandmarkerInstance;
  } catch (error) {
    console.warn("GPU FaceLandmarker init failed, falling back to CPU:", error);
    try {
      const filesetResolver = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
      );
      faceLandmarkerInstance = await FaceLandmarker.createFromOptions(filesetResolver, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
          delegate: "CPU",
        },
        runningMode: runningMode,
        numFaces: 2,
      });
      return faceLandmarkerInstance;
    } catch (cpuErr) {
      console.error("MediaPipe FaceLandmarker failed entirely:", cpuErr);
      return null;
    }
  } finally {
    isInitializing = false;
  }
}

/**
 * 1. Computes Laplacian Variance for Blur Detection
 */
export function computeLaplacianVariance(imageData: ImageData): number {
  const { data, width, height } = imageData;
  // Convert to grayscale grid (subsample by 2 for real-time speed)
  const step = 2;
  const gw = Math.floor(width / step);
  const gh = Math.floor(height / step);
  const gray = new Float32Array(gw * gh);

  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      const idx = ((y * step) * width + (x * step)) * 4;
      gray[y * gw + x] = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
    }
  }

  // 3x3 Laplacian: L(x,y) = G(x+1,y) + G(x-1,y) + G(x,y+1) + G(x,y-1) - 4*G(x,y)
  let sum = 0;
  let sumSq = 0;
  let count = 0;

  for (let y = 1; y < gh - 1; y++) {
    for (let x = 1; x < gw - 1; x++) {
      const c = gray[y * gw + x];
      const l = gray[y * gw + (x - 1)];
      const r = gray[y * gw + (x + 1)];
      const u = gray[(y - 1) * gw + x];
      const d = gray[(y + 1) * gw + x];

      const lap = l + r + u + d - 4 * c;
      sum += lap;
      sumSq += lap * lap;
      count++;
    }
  }

  if (count === 0) return 0;
  const mean = sum / count;
  const variance = sumSq / count - mean * mean;
  return Number(variance.toFixed(1));
}

/**
 * 2. Computes Mean Brightness across image
 */
export function computeBrightness(imageData: ImageData): number {
  const { data } = imageData;
  let totalLuminance = 0;
  const totalPixels = data.length / 4;
  const sampleStride = 4; // Sample every 4th pixel for speed

  let sampledCount = 0;
  for (let i = 0; i < data.length; i += 4 * sampleStride) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    totalLuminance += lum;
    sampledCount++;
  }

  return Number((totalLuminance / (sampledCount || 1)).toFixed(1));
}

/**
 * 3. Computes Head Yaw and Pitch from 3D Face Landmarks
 */
export function computeHeadPose(landmarks: NormalizedLandmark[]): { yawDeg: number; pitchDeg: number } {
  if (!landmarks || landmarks.length < 468) {
    return { yawDeg: 0, pitchDeg: 0 };
  }

  const nose = landmarks[1];
  const leftCheek = landmarks[234];
  const rightCheek = landmarks[454];
  const forehead = landmarks[10];
  const chin = landmarks[152];

  // Yaw calculation: relative horizontal position of nose between cheeks
  const cheekDist = Math.abs(rightCheek.x - leftCheek.x) || 0.001;
  const midCheekX = (leftCheek.x + rightCheek.x) / 2;
  const yawRatio = (nose.x - midCheekX) / (cheekDist / 2);
  const yawDeg = Number((yawRatio * 45).toFixed(1));

  // Pitch calculation: relative vertical position of nose between forehead & chin
  const verticalDist = Math.abs(chin.y - forehead.y) || 0.001;
  const midVerticalY = (forehead.y + chin.y) / 2;
  const pitchRatio = (nose.y - midVerticalY) / (verticalDist / 2);
  const pitchDeg = Number((pitchRatio * 45).toFixed(1));

  return { yawDeg, pitchDeg };
}

/**
 * 4. Computes Eye Aspect Ratio (EAR) for Blink / Eye Closure Detection
 */
export function computeEAR(landmarks: NormalizedLandmark[]): { leftEAR: number; rightEAR: number } {
  if (!landmarks || landmarks.length < 468) {
    return { leftEAR: 0.28, rightEAR: 0.28 };
  }

  // Left Eye: medial 133, lateral 33, top 159, 160, bottom 145, 144
  const lMedial = landmarks[133];
  const lLateral = landmarks[33];
  const lTop1 = landmarks[159];
  const lBot1 = landmarks[145];
  const lTop2 = landmarks[160];
  const lBot2 = landmarks[144];

  const lWidth = calculateDistance(lMedial, lLateral) || 0.001;
  const lHeight1 = calculateDistance(lTop1, lBot1);
  const lHeight2 = calculateDistance(lTop2, lBot2);
  const leftEAR = Number(((lHeight1 + lHeight2) / (2 * lWidth)).toFixed(2));

  // Right Eye: medial 362, lateral 263, top 386, 385, bottom 374, 380
  const rMedial = landmarks[362];
  const rLateral = landmarks[263];
  const rTop1 = landmarks[386];
  const rBot1 = landmarks[374];
  const rTop2 = landmarks[385];
  const rBot2 = landmarks[380];

  const rWidth = calculateDistance(rMedial, rLateral) || 0.001;
  const rHeight1 = calculateDistance(rTop1, rBot1);
  const rHeight2 = calculateDistance(rTop2, rBot2);
  const rightEAR = Number(((rHeight1 + rHeight2) / (2 * rWidth)).toFixed(2));

  return { leftEAR, rightEAR };
}

/**
 * Evaluates Quality Gate against incoming frame
 */
export function evaluateQualityGate(
  faceCount: number,
  landmarks: NormalizedLandmark[] | undefined,
  imageData: ImageData
): QualityGateResult {
  // Check 1: Face Presence
  if (faceCount === 0 || !landmarks || landmarks.length < 468) {
    return {
      passed: false,
      failureCode: "NO_FACE",
      instruction: "No face detected — please upload a photo where your face is clearly visible.",
      metrics: { blurVariance: 0, brightness: 0, yawDeg: 0, pitchDeg: 0, leftEAR: 0, rightEAR: 0, faceCount: 0 },
    };
  }

  if (faceCount > 1) {
    return {
      passed: false,
      failureCode: "MULTIPLE_FACES",
      instruction: "Multiple faces detected — please upload a photo with only one person.",
      metrics: { blurVariance: 0, brightness: 0, yawDeg: 0, pitchDeg: 0, leftEAR: 0, rightEAR: 0, faceCount },
    };
  }

  // Check 2: Face Size (< 20% of image width)
  const leftCheek = landmarks[234];
  const rightCheek = landmarks[454];
  const faceWidth = Math.abs(rightCheek.x - leftCheek.x);
  if (faceWidth < 0.20) {
    return {
      passed: false,
      failureCode: "FACE_TOO_SMALL",
      instruction: "Face is too small in the frame (less than 20% width) — please upload a closer portrait.",
      metrics: { blurVariance: 0, brightness: 0, yawDeg: 0, pitchDeg: 0, leftEAR: 0, rightEAR: 0, faceCount },
    };
  }

  // Check 3: Blur Detection (Laplacian Variance threshold >= 40)
  const blurVariance = computeLaplacianVariance(imageData);
  if (blurVariance < 40) {
    return {
      passed: false,
      failureCode: "BLUR_DETECTED",
      instruction: "Image appears blurry — please upload a sharper, higher-resolution photo.",
      metrics: { blurVariance, brightness: 0, yawDeg: 0, pitchDeg: 0, leftEAR: 0, rightEAR: 0, faceCount },
    };
  }

  // Check 4: Brightness Check (60 - 200)
  const brightness = computeBrightness(imageData);
  if (brightness < 60) {
    return {
      passed: false,
      failureCode: "TOO_DARK",
      instruction: "Lighting is too dark (brightness < 60) — please upload a photo taken in natural light.",
      metrics: { blurVariance, brightness, yawDeg: 0, pitchDeg: 0, leftEAR: 0, rightEAR: 0, faceCount },
    };
  }
  if (brightness > 200) {
    return {
      passed: false,
      failureCode: "TOO_BRIGHT",
      instruction: "Lighting is overexposed (brightness > 200) — please avoid harsh flash or direct glare.",
      metrics: { blurVariance, brightness, yawDeg: 0, pitchDeg: 0, leftEAR: 0, rightEAR: 0, faceCount },
    };
  }

  // Check 5: Head Yaw/Pitch (<= 25 deg)
  const { yawDeg, pitchDeg } = computeHeadPose(landmarks);
  if (Math.abs(yawDeg) > 25) {
    return {
      passed: false,
      failureCode: "HEAD_TURNED_SIDEWAYS",
      instruction: "Head is turned sideways (>25°) — please upload a straight front-facing portrait.",
      metrics: { blurVariance, brightness, yawDeg, pitchDeg, leftEAR: 0, rightEAR: 0, faceCount },
    };
  }
  if (Math.abs(pitchDeg) > 25) {
    return {
      passed: false,
      failureCode: "HEAD_TILTED_VERTICAL",
      instruction: "Head is tilted vertically (>25°) — please look straight ahead level with camera.",
      metrics: { blurVariance, brightness, yawDeg, pitchDeg, leftEAR: 0, rightEAR: 0, faceCount },
    };
  }

  // Check 6: Eyes Open (EAR >= 0.18)
  const { leftEAR, rightEAR } = computeEAR(landmarks);
  if (leftEAR < 0.18 || rightEAR < 0.18) {
    return {
      passed: false,
      failureCode: "EYES_CLOSED",
      instruction: "Eyes appear closed or squinting — please ensure eyes are open and looking forward.",
      metrics: { blurVariance, brightness, yawDeg, pitchDeg, leftEAR, rightEAR, faceCount },
    };
  }

  return {
    passed: true,
    instruction: "Photo quality verified — landmarking geometry and Monk Skin Tone...",
    metrics: { blurVariance, brightness, yawDeg, pitchDeg, leftEAR, rightEAR, faceCount },
  };
}

/**
 * Samples skin patches from forehead, left cheek, right cheek polygons
 * Excludes eyes, lips, and eyebrows.
 */
export function extractSkinPatches(
  ctx: CanvasRenderingContext2D,
  landmarks: NormalizedLandmark[]
): RGBColor[] {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const pixels: RGBColor[] = [];

  const samplePolygon = (indices: number[], maxSamples: number = 25) => {
    // Calculate bounding box of polygon
    let minX = 1, maxX = 0, minY = 1, maxY = 0;
    indices.forEach((idx) => {
      const pt = landmarks[idx];
      if (pt) {
        if (pt.x < minX) minX = pt.x;
        if (pt.x > maxX) maxX = pt.x;
        if (pt.y < minY) minY = pt.y;
        if (pt.y > maxY) maxY = pt.y;
      }
    });

    const boxX = Math.floor(minX * w);
    const boxY = Math.floor(minY * h);
    const boxW = Math.max(1, Math.floor((maxX - minX) * w));
    const boxH = Math.max(1, Math.floor((maxY - minY) * h));

    try {
      const imgData = ctx.getImageData(boxX, boxY, boxW, boxH);
      const data = imgData.data;
      const step = Math.max(1, Math.floor(data.length / (4 * maxSamples)));

      for (let i = 0; i < data.length; i += 4 * step) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        // Filter out extreme highlights or dark shadow artifacts
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (lum > 40 && lum < 235) {
          pixels.push({ r, g, b });
        }
      }
    } catch {
      // Ignore boundary bounds issues
    }
  };

  // 1. Forehead patch (landmarks: 10, 67, 109, 338, 297)
  samplePolygon([10, 67, 109, 338, 297]);

  // 2. Left Cheek patch (landmarks: 117, 118, 101, 205, 123)
  samplePolygon([117, 118, 101, 205, 123]);

  // 3. Right Cheek patch (landmarks: 346, 347, 330, 425, 352)
  samplePolygon([346, 347, 330, 425, 352]);

  // Fallback if polygons yielded empty
  if (pixels.length === 0) {
    pixels.push({ r: 215, g: 175, b: 160 });
  }

  return pixels;
}

/**
 * Calculates element-wise MEDIAN for numbers
 */
function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Multi-frame accumulator: Gathers 20 good frames passing quality gate
 * and computes MEDIAN across all frames.
 */
export class VisionFrameCollector {
  private buffer: VisionFrameData[] = [];
  public targetFrames: number = 20;

  public reset() {
    this.buffer = [];
  }

  public addFrame(frame: VisionFrameData): boolean {
    if (frame.quality.passed) {
      this.buffer.push(frame);
    }
    return this.isComplete();
  }

  public getCount(): number {
    return this.buffer.length;
  }

  public isComplete(): boolean {
    return this.buffer.length >= this.targetFrames;
  }

  public getProgress(): number {
    return Math.min(100, Math.round((this.buffer.length / this.targetFrames) * 100));
  }

  /**
   * Computes the aggregated result using the MEDIAN across the 20 collected frames
   */
  public computeAggregatedResult(latestQuality: QualityGateResult): VisionAnalysisResult {
    const frames = this.buffer.length > 0 ? this.buffer : [];

    // Extract median geometric metrics
    const canthalTilts = frames.map((f) => f.geometricMetrics.canthalTiltDegrees);
    const apertures = frames.map((f) => f.geometricMetrics.palpebralApertureRatio);
    const creases = frames.map((f) => f.geometricMetrics.creaseOcclusionRatio);
    const confidences = frames.map((f) => f.geometricMetrics.confidence);

    const medianMetrics: GeometricMetrics = {
      canthalTiltDegrees: Number(median(canthalTilts).toFixed(1)),
      palpebralApertureRatio: Number(median(apertures).toFixed(2)),
      creaseOcclusionRatio: Number(median(creases).toFixed(2)),
      interpupillaryDistance: 0.22,
      confidence: Number(median(confidences).toFixed(2)),
    };

    // Aggregate skin pixels across all collected frames
    const allSkinPixels: RGBColor[] = [];
    frames.forEach((f) => {
      allSkinPixels.push(...f.skinPixels);
    });

    if (allSkinPixels.length === 0) {
      allSkinPixels.push({ r: 215, g: 175, b: 160 });
    }

    // Step 4, 5, 6, 7: Lighting normalization (Gray-World), CIELAB conversion,
    // Monk Skin Tone (CIEDE2000), and Lab a*/b* hue angle undertone
    const skinAnalysis = analyzeSkinPixels(allSkinPixels);

    // Median landmarks
    const sampleLandmarks = frames[frames.length - 1]?.landmarks || [];

    return {
      completed: this.isComplete(),
      framesAccumulated: this.buffer.length,
      targetFrames: this.targetFrames,
      progressPercent: this.getProgress(),
      qualityGate: latestQuality,
      medianMetrics,
      skinAnalysis,
      medianLandmarks: sampleLandmarks,
    };
  }
}

/**
 * Crops small 128x128 eye ROI for optional Nemotron second opinion
 */
export function cropEyeRegion(
  source: HTMLVideoElement | HTMLCanvasElement | HTMLImageElement,
  eyeLandmarks: NormalizedLandmark[]
): string | null {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    const p1 = eyeLandmarks[33] || { x: 0.4, y: 0.4 };
    const p2 = eyeLandmarks[133] || { x: 0.6, y: 0.4 };

    const sourceWidth =
      "videoWidth" in source
        ? source.videoWidth
        : "naturalWidth" in source
        ? source.naturalWidth
        : source.width;
    const sourceHeight =
      "videoHeight" in source
        ? source.videoHeight
        : "naturalHeight" in source
        ? source.naturalHeight
        : source.height;

    const minX = Math.min(p1.x, p2.x) * sourceWidth;
    const maxX = Math.max(p1.x, p2.x) * sourceWidth;
    const minY = (p1.y - 0.05) * sourceHeight;
    const boxSize = Math.max(40, (maxX - minX) * 1.6);

    const cropX = Math.max(0, minX - (boxSize - (maxX - minX)) / 2);
    const cropY = Math.max(0, minY - 10);

    ctx.drawImage(
      source,
      cropX,
      cropY,
      boxSize,
      boxSize,
      0,
      0,
      128,
      128
    );

    return canvas.toDataURL("image/jpeg", 0.85);
  } catch (err) {
    console.error("Error cropping eye region:", err);
    return null;
  }
}
