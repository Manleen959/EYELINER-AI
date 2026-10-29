import {
  EyeShapeType,
  UndertoneType,
  EyelinerStyle,
  STYLES_CATALOG,
  ColorRecommendation,
} from "@/data/styles";
import rulesData from "@/data/rules.json";

export interface UserPreferences {
  skillLevel: "beginner" | "intermediate" | "expert";
  desiredFinish?: "matte" | "satin" | "metallic";
  occasion?: "everyday" | "office" | "glam" | "editorial";
  sensitiveEyes?: boolean;
  contactLenses?: boolean;
  hotHumidClimate?: boolean;
  longWear?: boolean;
  allergies?: string[];
}

export interface FormulaRecommendation {
  type: "pencil" | "kajal" | "gel" | "liquid";
  hardness: "soft" | "medium-firm" | "firm";
  smudgeResistance: "Medium" | "High" | "Ultra-Waterproof";
  safetyRating: "Standard" | "High";
  safetyNote: string;
}

export interface RecommendationResult {
  recommendedStyle: EyelinerStyle;
  recommendedColors: { name: string; hex: string; rationale: string }[];
  formula: FormulaRecommendation;
  confidence: number;
  triggeredRuleIds: string[];
}

/**
 * Deterministic Rule Engine for Eyeliner Recommendations (No ML)
 */
export function generateRecommendation(
  mstLevel: number,
  undertone: UndertoneType,
  eyeShape: EyeShapeType,
  preferences: UserPreferences
): RecommendationResult {
  const triggeredRuleIds: string[] = [];

  // 1. Determine Recommended Style based on Eye Shape
  const matchingStyles = STYLES_CATALOG.filter((s) => s.shapeMatch.includes(eyeShape));
  const recommendedStyle = matchingStyles[0] || STYLES_CATALOG[0];

  // 2. Default Formula
  let formulaType: "pencil" | "kajal" | "gel" | "liquid" = "gel";
  let hardness: "soft" | "medium-firm" | "firm" = "medium-firm";
  let smudgeResistance: "Medium" | "High" | "Ultra-Waterproof" = "Medium";
  let safetyRating: "Standard" | "High" = "Standard";
  let safetyNote = "Standard cosmetic safety. Always perform a 24h skin patch test before first use.";

  // Rule: Sensitive Eyes / Contacts
  if (preferences.sensitiveEyes || preferences.contactLenses) {
    triggeredRuleIds.push("RULE_SENSITIVITY_CONTACTS");
    safetyRating = "High";
    formulaType = preferences.skillLevel === "beginner" ? "pencil" : "gel";
    hardness = "soft";
    safetyNote = "High ocular safety: gentle, ophthalmologist-tested formula recommended. Avoid loose micro-glitter.";
  }

  // Rule: Climate / Long Wear
  if (preferences.hotHumidClimate || preferences.longWear) {
    triggeredRuleIds.push("RULE_CLIMATE_LONGWEAR");
    smudgeResistance = "High";
    hardness = "medium-firm";
    if (!preferences.sensitiveEyes) {
      formulaType = "liquid";
    }
  }

  // Rule: Hooded / Monolid
  if (eyeShape === "hooded" || eyeShape === "monolid") {
    triggeredRuleIds.push("RULE_HOODED_MONOLID_FORMULA");
    smudgeResistance = "High";
    if (formulaType === "pencil" && !preferences.sensitiveEyes) {
      formulaType = "gel";
    }
  }

  // Rule: Beginner
  if (preferences.skillLevel === "beginner") {
    triggeredRuleIds.push("RULE_BEGINNER_FORMULA");
    if (!preferences.hotHumidClimate && !preferences.longWear && eyeShape !== "hooded") {
      formulaType = "pencil";
      hardness = "soft";
    }
  }

  // 3. Recommended Colors based on MST Level and Undertone
  let recommendedColors: { name: string; hex: string; rationale: string }[] = [];

  if (mstLevel <= 3 && undertone === "cool") {
    triggeredRuleIds.push("RULE_FAIR_COOL_SHADES");
    recommendedColors = [
      { name: "Deep Slate Grey", hex: "#4A4E54", rationale: "Soft definition avoiding harsh contrast on fair cool tones" },
      { name: "Espresso Brown", hex: "#3D2B1F", rationale: "Warm-cool balance for natural day definition" },
      { name: "Midnight Charcoal", hex: "#2B2B33", rationale: "Refined evening depth without overwhelming lightness" },
    ];
  } else if (mstLevel >= 7) {
    triggeredRuleIds.push("RULE_DEEP_TONE_SHADES");
    recommendedColors = [
      { name: "Obsidian Jet Black", hex: "#0D0D0D", rationale: "Rich carbon contrast highlighting deep melanin richness" },
      { name: "Metallic Bronze", hex: "#8C6239", rationale: "Gleaming warm metallic accent that radiates on deep skin" },
      { name: "Deep Royal Navy", hex: "#1B263B", rationale: "Jewel sapphire pop that brightens ocular contrast" },
      { name: "Burgundy Plum", hex: "#4A154B", rationale: "Velvety jewel tone harmonizing with rich undertones" },
    ];
  } else if (undertone === "warm") {
    triggeredRuleIds.push("RULE_MEDIUM_WARM_SHADES");
    recommendedColors = [
      { name: "Roasted Espresso", hex: "#3D2B1F", rationale: "Rich golden-brown harmony with warm golden skin" },
      { name: "Polished Copper", hex: "#8C6239", rationale: "Warm metallic sparkle illuminating hazel and brown irises" },
      { name: "Forest Emerald", hex: "#1B4332", rationale: "Earth jewel contrast that complements warm undertones" },
    ];
  } else {
    recommendedColors = [
      { name: "Classic Charcoal", hex: "#2B2B33", rationale: "Versatile neutral intensity providing crisp definition" },
      { name: "Deep Chocolate", hex: "#352317", rationale: "Universally flattering neutral-warm depth" },
      { name: "Midnight Onyx", hex: "#1A1A1A", rationale: "High-contrast definition for dramatic day or evening wear" },
    ];
  }

  return {
    recommendedStyle,
    recommendedColors,
    formula: {
      type: formulaType,
      hardness,
      smudgeResistance,
      safetyRating,
      safetyNote,
    },
    confidence: 0.94,
    triggeredRuleIds,
  };
}
