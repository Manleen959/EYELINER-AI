import mstSwatches from "@/data/mst.json";
import { UndertoneType, COLOR_RECOMMENDATIONS, ColorRecommendation } from "@/data/styles";

export interface RGBColor {
  r: number;
  g: number;
  b: number;
}

export interface LabColor {
  L: number;
  a: number;
  b: number;
}

export interface MonkSkinToneMatch {
  scale: number;
  hex: string;
  name: string;
  label: string;
  deltaE: number;
  confidenceMargin: number; // Percentage margin over 2nd best swatch
  secondBest: {
    scale: number;
    hex: string;
    deltaE: number;
  };
}

export interface UndertoneResult {
  undertone: UndertoneType;
  hueAngleDegrees: number;
  thresholds: {
    coolMax: number;
    warmMin: number;
  };
  explanation: string;
}

export interface DetailedSkinAnalysis {
  rawRGB: RGBColor;
  whiteBalancedRGB: RGBColor;
  lab: LabColor;
  monkMatch: MonkSkinToneMatch;
  undertoneResult: UndertoneResult;
  recommendedColors: ColorRecommendation[];
}

/**
 * Converts Hex string to RGBColor
 */
export function hexToRgb(hex: string): RGBColor {
  let clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    clean = clean.split("").map((c) => c + c).join("");
  }
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

/**
 * Converts RGBColor to Hex string
 */
export function rgbToHex(rgb: RGBColor): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const r = clamp(rgb.r).toString(16).padStart(2, "0");
  const g = clamp(rgb.g).toString(16).padStart(2, "0");
  const b = clamp(rgb.b).toString(16).padStart(2, "0");
  return `#${r}${g}${b}`;
}

/**
 * Gray-World White Balance Algorithm on Face Region
 * Adjusts channel gains assuming the average reflectance in a neutral scene is gray.
 */
export function applyGrayWorldWhiteBalance(
  pixels: RGBColor[],
  faceMean?: RGBColor
): { balancedPixels: RGBColor[]; meanRGB: RGBColor } {
  if (!pixels || pixels.length === 0) {
    const fallback = { r: 128, g: 128, b: 128 };
    return { balancedPixels: [], meanRGB: fallback };
  }

  // Calculate mean of the region if not provided
  let sumR = 0, sumG = 0, sumB = 0;
  for (let i = 0; i < pixels.length; i++) {
    sumR += pixels[i].r;
    sumG += pixels[i].g;
    sumB += pixels[i].b;
  }
  const count = pixels.length;
  const avgR = (faceMean ? faceMean.r : sumR / count) || 1;
  const avgG = (faceMean ? faceMean.g : sumG / count) || 1;
  const avgB = (faceMean ? faceMean.b : sumB / count) || 1;

  // Gray target value
  const gray = (avgR + avgG + avgB) / 3;

  const gainR = gray / avgR;
  const gainG = gray / avgG;
  const gainB = gray / avgB;

  let balR = 0, balG = 0, balB = 0;
  const balancedPixels: RGBColor[] = new Array(count);

  for (let i = 0; i < count; i++) {
    const p = pixels[i];
    const r = Math.min(255, Math.max(0, Math.round(p.r * gainR)));
    const g = Math.min(255, Math.max(0, Math.round(p.g * gainG)));
    const b = Math.min(255, Math.max(0, Math.round(p.b * gainB)));
    balancedPixels[i] = { r, g, b };
    balR += r;
    balG += g;
    balB += b;
  }

  return {
    balancedPixels,
    meanRGB: {
      r: Math.round(balR / count),
      g: Math.round(balG / count),
      b: Math.round(balB / count),
    },
  };
}

/**
 * Converts sRGB (0-255) to CIELAB under D65 standard illuminant
 */
export function rgbToLab(rgb: RGBColor): LabColor {
  // Step 1: Normalize sRGB to [0, 1] and linearize (gamma inverse)
  const linearize = (c: number): number => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };

  const lr = linearize(rgb.r);
  const lg = linearize(rgb.g);
  const lb = linearize(rgb.b);

  // Step 2: Convert linear sRGB to XYZ (D65 matrix)
  const X = (lr * 0.4124564 + lg * 0.3575761 + lb * 0.1804375) * 100;
  const Y = (lr * 0.2126729 + lg * 0.7151522 + lb * 0.0721750) * 100;
  const Z = (lr * 0.0193339 + lg * 0.1191920 + lb * 0.9503041) * 100;

  // Step 3: Convert XYZ to CIELAB using D65 reference white (Xn=95.047, Yn=100.0, Zn=108.883)
  const Xn = 95.047;
  const Yn = 100.0;
  const Zn = 108.883;

  const f = (t: number): number => {
    return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  };

  const fx = f(X / Xn);
  const fy = f(Y / Yn);
  const fz = f(Z / Zn);

  const L = Math.max(0, 116 * fy - 16);
  const a = 500 * (fx - fy);
  const b = 200 * (fy - fz);

  return {
    L: Number(L.toFixed(2)),
    a: Number(a.toFixed(2)),
    b: Number(b.toFixed(2)),
  };
}

/**
 * Full implementation of CIEDE2000 (ΔE00) Color Difference Formula
 * Reference: Sharma, Wu, Dalal (2005)
 */
export function ciede2000(lab1: LabColor, lab2: LabColor): number {
  const deg2rad = Math.PI / 180;
  const rad2deg = 180 / Math.PI;

  const L1 = lab1.L, a1 = lab1.a, b1 = lab1.b;
  const L2 = lab2.L, a2 = lab2.a, b2 = lab2.b;

  const avgL = (L1 + L2) / 2;
  const C1 = Math.sqrt(a1 * a1 + b1 * b1);
  const C2 = Math.sqrt(a2 * a2 + b2 * b2);
  const avgC = (C1 + C2) / 2;

  const G = 0.5 * (1 - Math.sqrt(Math.pow(avgC, 7) / (Math.pow(avgC, 7) + Math.pow(25, 7))));
  const a1Prime = a1 * (1 + G);
  const a2Prime = a2 * (1 + G);

  const C1Prime = Math.sqrt(a1Prime * a1Prime + b1 * b1);
  const C2Prime = Math.sqrt(a2Prime * a2Prime + b2 * b2);
  const avgCPrime = (C1Prime + C2Prime) / 2;

  let h1Prime = Math.atan2(b1, a1Prime) * rad2deg;
  if (h1Prime < 0) h1Prime += 360;

  let h2Prime = Math.atan2(b2, a2Prime) * rad2deg;
  if (h2Prime < 0) h2Prime += 360;

  let avghPrime = Math.abs(h1Prime - h2Prime) > 180
    ? (h1Prime + h2Prime + 360) / 2
    : (h1Prime + h2Prime) / 2;

  const T = 1 -
    0.17 * Math.cos((avghPrime - 30) * deg2rad) +
    0.24 * Math.cos(2 * avghPrime * deg2rad) +
    0.32 * Math.cos((3 * avghPrime + 6) * deg2rad) -
    0.20 * Math.cos((4 * avghPrime - 63) * deg2rad);

  let deltahPrime = h2Prime - h1Prime;
  if (Math.abs(deltahPrime) > 180) {
    if (h2Prime <= h1Prime) {
      deltahPrime += 360;
    } else {
      deltahPrime -= 360;
    }
  }

  const deltaLPrime = L2 - L1;
  const deltaCPrime = C2Prime - C1Prime;
  const deltaHPrime = 2 * Math.sqrt(C1Prime * C2Prime) * Math.sin((deltahPrime / 2) * deg2rad);

  const SL = 1 + (0.015 * Math.pow(avgL - 50, 2)) / Math.sqrt(20 + Math.pow(avgL - 50, 2));
  const SC = 1 + 0.045 * avgCPrime;
  const SH = 1 + 0.015 * avgCPrime * T;

  const deltaTheta = 30 * Math.exp(-Math.pow((avghPrime - 275) / 25, 2));
  const RC = 2 * Math.sqrt(Math.pow(avgCPrime, 7) / (Math.pow(avgCPrime, 7) + Math.pow(25, 7)));
  const RT = -Math.sin(2 * deltaTheta * deg2rad) * RC;

  const kL = 1, kC = 1, kH = 1;

  const dE = Math.sqrt(
    Math.pow(deltaLPrime / (kL * SL), 2) +
    Math.pow(deltaCPrime / (kC * SC), 2) +
    Math.pow(deltaHPrime / (kH * SH), 2) +
    RT * (deltaCPrime / (kC * SC)) * (deltaHPrime / (kH * SH))
  );

  return Number(dE.toFixed(3));
}

/**
 * Matches target Lab skin color to the nearest Monk Skin Tone (MST 1-10)
 * Confidence margin calculated as percentage difference between 1st and 2nd closest matches.
 */
export function matchMonkSkinTone(targetLab: LabColor): MonkSkinToneMatch {
  const ranked = mstSwatches.map((swatch) => {
    const swatchRgb = hexToRgb(swatch.hex);
    const swatchLab = rgbToLab(swatchRgb);
    const deltaE = ciede2000(targetLab, swatchLab);
    return {
      scale: swatch.scale,
      hex: swatch.hex,
      name: swatch.name,
      label: swatch.label,
      deltaE,
    };
  });

  ranked.sort((a, b) => a.deltaE - b.deltaE);

  const best = ranked[0];
  const second = ranked[1];

  // Margin formula: (d2 - d1) / d2 * 100
  const marginRaw = ((second.deltaE - best.deltaE) / (second.deltaE || 1)) * 100;
  const confidenceMargin = Math.max(1, Math.min(99, Math.round(marginRaw)));

  return {
    scale: best.scale,
    hex: best.hex,
    name: best.name,
    label: best.label,
    deltaE: best.deltaE,
    confidenceMargin,
    secondBest: {
      scale: second.scale,
      hex: second.hex,
      deltaE: second.deltaE,
    },
  };
}

/**
 * Determines Undertone (Cool, Neutral, Warm) from CIELAB a* / b* hue angle
 * 
 * In human skin optics:
 * - a* represents red/rosy pigment
 * - b* represents yellow/golden carotene/melanin
 * - Hue Angle h° = atan2(b*, a*) * (180 / π)
 * 
 * Documented Thresholds:
 * - Cool: h° < 50.0° (prominent red chroma over yellow -> rosy/pink undertone)
 * - Neutral: 50.0° <= h° <= 60.0° (balanced red and yellow chromaticity)
 * - Warm: h° > 60.0° (prominent yellow chroma -> golden/peachy/olive undertone)
 */
export function calculateUndertoneFromLab(lab: LabColor): UndertoneResult {
  const rad2deg = 180 / Math.PI;
  let hueAngle = Math.atan2(lab.b, lab.a) * rad2deg;
  if (hueAngle < 0) hueAngle += 360;

  const thresholds = {
    coolMax: 50.0,
    warmMin: 60.0,
  };

  let undertone: UndertoneType = "neutral";
  let explanation = "";

  if (hueAngle < thresholds.coolMax) {
    undertone = "cool";
    explanation = `Skin hue angle ${hueAngle.toFixed(1)}° (< ${thresholds.coolMax}°) indicates a dominant rosy/pink cool chromaticity.`;
  } else if (hueAngle > thresholds.warmMin) {
    undertone = "warm";
    explanation = `Skin hue angle ${hueAngle.toFixed(1)}° (> ${thresholds.warmMin}°) indicates a dominant golden/peachy warm chromaticity.`;
  } else {
    undertone = "neutral";
    explanation = `Skin hue angle ${hueAngle.toFixed(1)}° falls within the balanced neutral interval [${thresholds.coolMax}°, ${thresholds.warmMin}°].`;
  }

  return {
    undertone,
    hueAngleDegrees: Number(hueAngle.toFixed(1)),
    thresholds,
    explanation,
  };
}

/**
 * Full Pipeline: Analyzes an array of skin pixels
 */
export function analyzeSkinPixels(rawPixels: RGBColor[]): DetailedSkinAnalysis {
  // Step 1: Gray-world white balance
  const { balancedPixels, meanRGB: whiteBalancedRGB } = applyGrayWorldWhiteBalance(rawPixels);

  // Raw median
  const rawR = Math.round(rawPixels.reduce((acc, p) => acc + p.r, 0) / (rawPixels.length || 1));
  const rawG = Math.round(rawPixels.reduce((acc, p) => acc + p.g, 0) / (rawPixels.length || 1));
  const rawB = Math.round(rawPixels.reduce((acc, p) => acc + p.b, 0) / (rawPixels.length || 1));
  const rawRGB: RGBColor = { r: rawR, g: rawG, b: rawB };

  // Step 2: Convert to CIELAB
  const lab = rgbToLab(whiteBalancedRGB);

  // Step 3: Match nearest Monk Skin Tone
  const monkMatch = matchMonkSkinTone(lab);

  // Step 4: Undertone from hue angle
  const undertoneResult = calculateUndertoneFromLab(lab);

  // Step 5: Matched recommendations
  const recommendedColors = COLOR_RECOMMENDATIONS.filter((c) =>
    c.undertoneMatch.includes(undertoneResult.undertone)
  );

  return {
    rawRGB,
    whiteBalancedRGB,
    lab,
    monkMatch,
    undertoneResult,
    recommendedColors,
  };
}

/**
 * Legacy compatible adapter for existing callers
 */
export interface UndertoneAnalysis {
  undertone: UndertoneType;
  confidence: number;
  sampledRGB: RGBColor;
  recommendedColors: ColorRecommendation[];
  explanation: string;
  detailedAnalysis?: DetailedSkinAnalysis;
}

export function sampleCanvasRGB(
  ctx: CanvasRenderingContext2D,
  relX: number,
  relY: number,
  radius: number = 8
): RGBColor {
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;
  const centerX = Math.floor(relX * width);
  const centerY = Math.floor(relY * height);

  const startX = Math.max(0, centerX - radius);
  const startY = Math.max(0, centerY - radius);
  const sampleW = Math.min(width - startX, radius * 2);
  const sampleH = Math.min(height - startY, radius * 2);

  const imgData = ctx.getImageData(startX, startY, sampleW, sampleH);
  const data = imgData.data;

  let totalR = 0, totalG = 0, totalB = 0, count = 0;
  for (let i = 0; i < data.length; i += 4) {
    totalR += data[i];
    totalG += data[i + 1];
    totalB += data[i + 2];
    count++;
  }

  return {
    r: Math.round(totalR / (count || 1)),
    g: Math.round(totalG / (count || 1)),
    b: Math.round(totalB / (count || 1)),
  };
}

export function classifyUndertoneFromRGB(rgb: RGBColor): UndertoneAnalysis {
  const detailed = analyzeSkinPixels([rgb]);
  return {
    undertone: detailed.undertoneResult.undertone,
    confidence: Math.min(98, 70 + detailed.monkMatch.confidenceMargin / 2),
    sampledRGB: rgb,
    recommendedColors: detailed.recommendedColors,
    explanation: detailed.undertoneResult.explanation,
    detailedAnalysis: detailed,
  };
}
