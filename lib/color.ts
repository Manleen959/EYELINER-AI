import { UndertoneType, COLOR_RECOMMENDATIONS, ColorRecommendation } from "@/data/styles";

export interface RGBColor {
  r: number;
  g: number;
  b: number;
}

export interface UndertoneAnalysis {
  undertone: UndertoneType;
  confidence: number;
  sampledRGB: RGBColor;
  recommendedColors: ColorRecommendation[];
  explanation: string;
}

/**
 * Samples average RGB from an image canvas at given relative coordinates
 */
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

  let totalR = 0;
  let totalG = 0;
  let totalB = 0;
  let count = 0;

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

/**
 * Analyzes RGB skin tones to classify Cool, Warm, or Neutral undertones
 */
export function classifyUndertoneFromRGB(rgb: RGBColor): UndertoneAnalysis {
  const { r, g, b } = rgb;
  
  // Calculate relative ratios
  const redToBlue = r / (b || 1);
  const redToGreen = r / (g || 1);
  const yellowness = (r + g) / (2 * (b || 1));

  let undertone: UndertoneType = "neutral";
  let confidence = 88;
  let explanation = "";

  if (yellowness > 1.45 && redToGreen > 1.15) {
    undertone = "warm";
    confidence = Math.min(95, Math.round(75 + yellowness * 12));
    explanation = "Warm golden-peachy undertone identified; enriched by bronze, copper, and warm espresso.";
  } else if (redToBlue < 1.3 || (r > g && b > (g * 0.95))) {
    undertone = "cool";
    confidence = Math.min(94, Math.round(80 + (1.3 - redToBlue) * 20));
    explanation = "Cool rosy-pink undertone detected; illuminated by obsidian, slate navy, and plum jewel tones.";
  } else {
    undertone = "neutral";
    confidence = 90;
    explanation = "Balanced chromatic harmony; versatile across both warm copper and cool slate pigments.";
  }

  // Filter color recommendations that match this undertone
  const matched = COLOR_RECOMMENDATIONS.filter((c) =>
    c.undertoneMatch.includes(undertone)
  );

  return {
    undertone,
    confidence,
    sampledRGB: rgb,
    recommendedColors: matched,
    explanation,
  };
}
