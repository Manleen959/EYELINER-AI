import { EyeShapeType, EYE_SHAPES_DATA } from "@/data/styles";

export interface NormalizedLandmark {
  x: number;
  y: number;
  z?: number;
}

export interface GeometricMetrics {
  canthalTiltDegrees: number; // Positive = upturned, negative = downturned
  palpebralApertureRatio: number; // Height / Width (higher = rounder)
  creaseOcclusionRatio: number; // 0 = prominent monolid, 1 = deep set hooded
  interpupillaryDistance: number;
  confidence: number; // 0.0 - 1.0
}

export interface EyeShapeClassification {
  shape: EyeShapeType;
  confidence: number; // 0 - 100
  secondaryShape?: EyeShapeType;
  secondaryConfidence?: number;
  metrics: GeometricMetrics;
  isLowConfidence: boolean; // flag to trigger override suggestion
  explanation: string;
}

/**
 * Calculates Euclidean distance between two 2D/3D points
 */
export function calculateDistance(p1: NormalizedLandmark, p2: NormalizedLandmark): number {
  const dx = p1.x - p2.x;
  const dy = p1.y - p2.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Calculates canthal tilt angle in degrees.
 * MediaPipe indices:
 * Left eye medial canthus: 133, lateral canthus: 33
 * Right eye medial canthus: 362, lateral canthus: 263
 */
export function calculateCanthalTilt(
  medial: NormalizedLandmark,
  lateral: NormalizedLandmark
): number {
  // Lateral should be outer; medial is inner.
  const dx = Math.abs(lateral.x - medial.x);
  const dy = medial.y - lateral.y; // In screen space, smaller y is higher
  const rad = Math.atan2(dy, dx);
  return (rad * 180) / Math.PI;
}

/**
 * Classifies eye shape deterministically from MediaPipe landmarks
 * using geometric rule hierarchy:
 * 1. Canthal Tilt extremes (<-3° => downturned, >+6.5° => upturned)
 * 2. Palpebral Aperture ratio (>0.41 => round)
 * 3. Crease Occlusion (<0.22 => monolid, >0.65 => hooded)
 * 4. Almond default baseline (0.33-0.40 ratio, balanced tilt)
 */
export function classifyEyeShapeFromMetrics(metrics: GeometricMetrics): EyeShapeClassification {
  const { canthalTiltDegrees, palpebralApertureRatio, creaseOcclusionRatio } = metrics;

  let shape: EyeShapeType = "almond";
  let confidence = 85;
  let secondaryShape: EyeShapeType | undefined;
  let secondaryConfidence: number | undefined;
  let explanation = "";

  // Rule 1: High Canthal Tilt Extremes
  if (canthalTiltDegrees < -2.8) {
    shape = "downturned";
    confidence = Math.min(96, Math.round(75 + Math.abs(canthalTiltDegrees + 2.8) * 4));
    explanation = `Lateral canthus descends by ${Math.abs(canthalTiltDegrees).toFixed(1)}° below medial canthus baseline.`;
    if (creaseOcclusionRatio > 0.55) {
      secondaryShape = "hooded";
      secondaryConfidence = 65;
    }
  } else if (canthalTiltDegrees > 6.2) {
    shape = "upturned";
    confidence = Math.min(95, Math.round(75 + (canthalTiltDegrees - 6.2) * 3));
    explanation = `Pronounced positive canthal inclination of +${canthalTiltDegrees.toFixed(1)}°.`;
    if (palpebralApertureRatio > 0.39) {
      secondaryShape = "round";
      secondaryConfidence = 60;
    }
  }
  // Rule 2: Eyelid fold occlusion (Hooded vs Monolid)
  else if (creaseOcclusionRatio > 0.62) {
    shape = "hooded";
    confidence = Math.min(97, Math.round(78 + (creaseOcclusionRatio - 0.62) * 50));
    explanation = "Supratarsal dermatochalasis fold folds over the mobile eyelid margin.";
    if (palpebralApertureRatio < 0.32) {
      secondaryShape = "monolid";
      secondaryConfidence = 55;
    }
  } else if (creaseOcclusionRatio < 0.22) {
    shape = "monolid";
    confidence = Math.min(96, Math.round(80 + (0.22 - creaseOcclusionRatio) * 60));
    explanation = "Continuous lid plane without supratarsal crease indentation; epicanthic fold transition.";
    if (canthalTiltDegrees > 4.0) {
      secondaryShape = "upturned";
      secondaryConfidence = 58;
    }
  }
  // Rule 3: Aperture ratio (Round vs Almond)
  else if (palpebralApertureRatio > 0.40) {
    shape = "round";
    confidence = Math.min(94, Math.round(75 + (palpebralApertureRatio - 0.40) * 100));
    explanation = `High vertical-to-horizontal fissure index (${palpebralApertureRatio.toFixed(2)}) displaying prominent sclera.`;
    if (canthalTiltDegrees > 3.0) {
      secondaryShape = "almond";
      secondaryConfidence = 64;
    }
  } else {
    // Balanced almond shape
    shape = "almond";
    confidence = 91;
    explanation = `Balanced horizontal symmetry (${palpebralApertureRatio.toFixed(2)} aperture) with neutral-positive tilt (+${canthalTiltDegrees.toFixed(1)}°).`;
    if (creaseOcclusionRatio > 0.48) {
      secondaryShape = "hooded";
      secondaryConfidence = 52;
    }
  }

  // Low confidence flag (<70% triggers user override prompt)
  const isLowConfidence = confidence < 75;

  return {
    shape,
    confidence,
    secondaryShape,
    secondaryConfidence,
    metrics,
    isLowConfidence,
    explanation,
  };
}

/**
 * Extracts metrics from MediaPipe FaceLandmarker 468/478 landmarks array
 */
export function extractMetricsFromLandmarks(landmarks: NormalizedLandmark[]): GeometricMetrics {
  // If insufficient landmarks, return sensible defaults with low confidence
  if (!landmarks || landmarks.length < 400) {
    return {
      canthalTiltDegrees: 2.5,
      palpebralApertureRatio: 0.36,
      creaseOcclusionRatio: 0.4,
      interpupillaryDistance: 0.2,
      confidence: 0.5,
    };
  }

  // Left Eye landmarks
  // Medial canthus: 133, Lateral canthus: 33
  // Superior eyelid: 159, Inferior eyelid: 145
  // Crease landmark above lid: 27
  const leftMedial = landmarks[133];
  const leftLateral = landmarks[33];
  const leftSup = landmarks[159];
  const leftInf = landmarks[145];
  const leftCrease = landmarks[27] || landmarks[160];

  // Right Eye landmarks
  // Medial canthus: 362, Lateral canthus: 263
  // Superior eyelid: 386, Inferior eyelid: 374
  // Crease landmark: 257
  const rightMedial = landmarks[362];
  const rightLateral = landmarks[263];
  const rightSup = landmarks[386];
  const rightInf = landmarks[374];

  // Canthal tilt computation (average of both eyes)
  const leftTilt = calculateCanthalTilt(leftMedial, leftLateral);
  const rightTilt = calculateCanthalTilt(rightMedial, rightLateral);
  const canthalTiltDegrees = Number(((leftTilt + rightTilt) / 2).toFixed(1));

  // Palpebral aperture ratio: height / width
  const leftWidth = calculateDistance(leftMedial, leftLateral);
  const leftHeight = calculateDistance(leftSup, leftInf);
  const palpebralApertureRatio = Number((leftHeight / (leftWidth || 1)).toFixed(2));

  // Crease occlusion estimation: distance between superior lid and crease
  const creaseDist = calculateDistance(leftSup, leftCrease);
  const creaseOcclusionRatio = Number(Math.max(0.1, Math.min(0.95, 1 - (creaseDist / (leftHeight * 1.5 || 1)))).toFixed(2));

  // Interpupillary distance: approx landmark 468 to 473
  const leftPupil = landmarks[468] || leftSup;
  const rightPupil = landmarks[473] || rightSup;
  const interpupillaryDistance = calculateDistance(leftPupil, rightPupil);

  return {
    canthalTiltDegrees,
    palpebralApertureRatio,
    creaseOcclusionRatio,
    interpupillaryDistance,
    confidence: 0.94,
  };
}
