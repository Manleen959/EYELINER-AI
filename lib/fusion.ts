import { RecommendationResult } from "./recommend";
import { NemotronSecondOpinion } from "./nemotron";

export interface FusedRecommendation extends RecommendationResult {
  nemotronOpinion?: NemotronSecondOpinion;
  fusionSummary: string;
  hasSecondOpinion: boolean;
  overriddenByUser?: boolean;
}

/**
 * Merges primary MediaPipe recommendation with optional Nemotron second opinion.
 * Strictly adheres to rule: Nemotron is an OPTIONAL second opinion, never an override.
 */
export function fusePredictions(
  primary: RecommendationResult,
  secondOpinion?: NemotronSecondOpinion | null
): FusedRecommendation {
  if (!secondOpinion || !secondOpinion.success) {
    return {
      ...primary,
      nemotronOpinion: secondOpinion || undefined,
      hasSecondOpinion: false,
      fusionSummary: "Primary recommendation powered exclusively by MediaPipe 468 landmark geometry.",
    };
  }

  // Adjust confidence slightly if Nemotron agrees
  let adjustedConfidence = primary.overallConfidence;
  if (secondOpinion.agreesWithShape) {
    adjustedConfidence = Math.min(99, primary.overallConfidence + 2);
  }

  // If Nemotron provided an interesting finish nuance, enrich the formulas
  const enrichedFormulas = [...primary.productFormulas];
  if (secondOpinion.suggestedFinish && !enrichedFormulas.some(f => f.includes(secondOpinion.suggestedFinish!))) {
    enrichedFormulas.push(`Nemotron Suggestion: ${secondOpinion.suggestedFinish}`);
  }

  return {
    ...primary,
    overallConfidence: adjustedConfidence,
    productFormulas: enrichedFormulas,
    nemotronOpinion: secondOpinion,
    hasSecondOpinion: true,
    fusionSummary: `MediaPipe geometry verified with NVIDIA Nemotron second opinion (${secondOpinion.latencyMs}ms).`,
  };
}
