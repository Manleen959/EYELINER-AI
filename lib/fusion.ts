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
  let adjustedConfidence = primary.confidence;
  if (secondOpinion.agreesWithShape) {
    adjustedConfidence = Math.min(0.99, primary.confidence + 0.02);
  }

  return {
    ...primary,
    confidence: adjustedConfidence,
    nemotronOpinion: secondOpinion,
    hasSecondOpinion: true,
    fusionSummary: `MediaPipe geometry verified with NVIDIA Nemotron second opinion (${secondOpinion.latencyMs}ms).`,
  };
}
