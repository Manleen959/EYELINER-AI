import {
  EyeShapeType,
  UndertoneType,
  EyelinerStyle,
  STYLES_CATALOG,
  ColorRecommendation,
  COLOR_RECOMMENDATIONS,
} from "@/data/styles";
import { EyeShapeClassification } from "./eyeshape";
import { UndertoneAnalysis } from "./color";

export interface UserPreferences {
  skillLevel: "beginner" | "intermediate" | "expert";
  desiredFinish: "liquid-sharp" | "soft-smudge" | "gel-glam" | "natural-fine";
  occasion: "everyday" | "office" | "glam" | "editorial";
}

export interface RecommendationResult {
  primaryStyle: EyelinerStyle;
  alternativeStyles: EyelinerStyle[];
  eyeShape: EyeShapeClassification;
  undertone: UndertoneAnalysis;
  recommendedColors: ColorRecommendation[];
  customizedTechnique: string[];
  productFormulas: string[];
  overallConfidence: number;
}

export function generateRecommendation(
  shapeClassification: EyeShapeClassification,
  undertoneAnalysis: UndertoneAnalysis,
  preferences?: Partial<UserPreferences>
): RecommendationResult {
  const shape = shapeClassification.shape;
  const undertone = undertoneAnalysis.undertone;

  // Find styles that match this shape
  const matchingStyles = STYLES_CATALOG.filter((s) => s.shapeMatch.includes(shape));
  const primaryStyle = matchingStyles[0] || STYLES_CATALOG[0];
  const alternativeStyles = STYLES_CATALOG.filter((s) => s.id !== primaryStyle.id).slice(0, 2);

  // Filter colors matching undertone
  const recommendedColors = COLOR_RECOMMENDATIONS.filter((c) =>
    c.undertoneMatch.includes(undertone)
  );

  // Tailor techniques according to user skill level
  const customizedTechnique = [...primaryStyle.technique];
  if (preferences?.skillLevel === "beginner") {
    customizedTechnique.unshift("Tip for beginners: Rest your elbow on a flat desk to steady your hand.");
    customizedTechnique.push("Use small dashed strokes rather than one continuous sweep.");
  } else if (preferences?.skillLevel === "expert") {
    customizedTechnique.push("Pro tip: Sharpen the lower wing edge using a flat concealer brush with micellar water.");
  }

  // Recommended formula types based on shape and preference
  const productFormulas: string[] = [];
  if (shape === "hooded" || shape === "monolid") {
    productFormulas.push("Quick-drying waterproof liquid pen (prevents crease smudging)");
    productFormulas.push("Transfer-proof gel pencil for tightlining");
  } else if (preferences?.desiredFinish === "soft-smudge") {
    productFormulas.push("Blendable kohl pencil + dense angled smudge brush");
    productFormulas.push("Matte eyeshadow powder to set and diffuse");
  } else {
    productFormulas.push("Ultra-fine 0.1mm felt-tip precision liquid liner");
    productFormulas.push("Satin gel pot liner with fine angled brush");
  }

  // Confidence calculation
  const overallConfidence = Math.round(
    shapeClassification.confidence * 0.7 + undertoneAnalysis.confidence * 0.3
  );

  return {
    primaryStyle,
    alternativeStyles,
    eyeShape: shapeClassification,
    undertone: undertoneAnalysis,
    recommendedColors,
    customizedTechnique,
    productFormulas,
    overallConfidence,
  };
}
