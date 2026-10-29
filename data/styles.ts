export type EyeShapeType =
  | "hooded"
  | "almond"
  | "monolid"
  | "round"
  | "downturned"
  | "upturned";

export type UndertoneType = "cool" | "warm" | "neutral";

export interface EyelinerStyle {
  id: string;
  name: string;
  shapeMatch: EyeShapeType[];
  subtitle: string;
  description: string;
  technique: string[];
  mistakesToAvoid: string[];
  wingAngleDegrees: number;
  thickness: "ultra-fine" | "thin" | "medium" | "dramatic-bold";
  innerCornerDetail: boolean;
  lowerLashRule: string;
  svgPathData: string;
}

export interface ColorRecommendation {
  name: string;
  hex: string;
  undertoneMatch: UndertoneType[];
  finish: "Matte" | "Satin" | "Metallic" | "Shimmer";
  rationale: string;
}

export const EYE_SHAPES_DATA: Record<
  EyeShapeType,
  {
    name: string;
    description: string;
    keyLandmarks: string;
    primaryStyleId: string;
    canthalTiltRange: string;
    apertureRatioRange: string;
  }
> = {
  hooded: {
    name: "Hooded Eyes",
    description: "An extra fold of skin droops over the crease, obscuring the mobile eyelid when eyes are open.",
    keyLandmarks: "Superior eyelid fold (landmarks 159, 160) occluding upper lid margin (386, 387).",
    primaryStyleId: "batwing",
    canthalTiltRange: "-2° to +6°",
    apertureRatioRange: "0.28 - 0.35",
  },
  almond: {
    name: "Almond Eyes",
    description: "Oval-shaped with pointed canthi; the iris touches both upper and lower eyelids without sclera showing.",
    keyLandmarks: "Balanced medial (133) to lateral (33) horizontal axis with minimal eyelid fold obstruction.",
    primaryStyleId: "classic_cat",
    canthalTiltRange: "+2° to +5°",
    apertureRatioRange: "0.33 - 0.40",
  },
  monolid: {
    name: "Monolid",
    description: "No crease on the upper eyelid, creating a continuous, flat lid plane from brow bone to lash line.",
    keyLandmarks: "Absent supratarsal fold landmarks; epicanthic fold transition across medial canthus (133).",
    primaryStyleId: "floating_crease",
    canthalTiltRange: "0° to +4°",
    apertureRatioRange: "0.25 - 0.32",
  },
  round: {
    name: "Round Eyes",
    description: "Prominent, wide eyes where white sclera is visible beneath or above the iris when gazing forward.",
    keyLandmarks: "High palpebral aperture height relative to horizontal fissure length (> 0.42).",
    primaryStyleId: "elongated_smudge",
    canthalTiltRange: "-1° to +3°",
    apertureRatioRange: "> 0.42",
  },
  downturned: {
    name: "Downturned Eyes",
    description: "The outer corner (lateral canthus) drops lower than the inner corner (medial canthus).",
    keyLandmarks: "Negative canthal tilt angle (< -2.5°) from horizontal intercanthal baseline.",
    primaryStyleId: "lifted_flick",
    canthalTiltRange: "< -2.5°",
    apertureRatioRange: "0.30 - 0.38",
  },
  upturned: {
    name: "Upturned Eyes",
    description: "The outer corner naturally sits higher than the inner corner (natural feline tilt).",
    keyLandmarks: "High positive canthal tilt angle (> +6.5°) between landmarks 33/133 and 263/362.",
    primaryStyleId: "balanced_straight",
    canthalTiltRange: "> +6.5°",
    apertureRatioRange: "0.32 - 0.40",
  },
};

export const STYLES_CATALOG: EyelinerStyle[] = [
  {
    id: "batwing",
    name: "The Geometric Batwing Wing",
    shapeMatch: ["hooded"],
    subtitle: "Stepped architecture that stays flawless open or shut",
    description:
      "A stepped wing design that bridges over the eyelid fold. When eyes are open, the visual step straightens into a continuous, razor-sharp flick.",
    technique: [
      "Keep eyes relaxed and looking straight forward into the mirror.",
      "Draw the bottom wing line from the lower lash line extending outward at 35°.",
      "Draw the top line from the tip back toward the crease, stopping precisely at the fold margin.",
      "Draw a sharp notch inward along the fold line before joining the lash line.",
      "Fill in the triangular step.",
    ],
    mistakesToAvoid: [
      "Drawing the wing while closing or pulling the eyelid tight.",
      "Extending too far inward into the inner crease.",
      "Using runny formulas that smudge into hooded skin folds.",
    ],
    wingAngleDegrees: 35,
    thickness: "medium",
    innerCornerDetail: false,
    lowerLashRule: "Keep lower waterline clean; soft neutral pencil only.",
    svgPathData: "M 20,60 Q 90,48 140,52 L 180,30 L 165,48 L 175,54 Q 100,52 20,60 Z",
  },
  {
    id: "classic_cat",
    name: "The Classic Audrey Cat-Eye",
    shapeMatch: ["almond"],
    subtitle: "Harmonious elongation matching natural canthal tilt",
    description:
      "Starts micro-fine at the inner lash margin and gradually builds in thickness through the outer third, culminating in a balanced flick.",
    technique: [
      "Tightline between upper lashes starting at the pupil's inner edge.",
      "Gradually thicken the line past the outer iris border.",
      "Extend a diagonal line following the imaginary trajectory of the lower waterline.",
      "Connect the wing apex down to the outer lash border in one fluid motion.",
    ],
    mistakesToAvoid: [
      "Starting with a thick line in the inner canthus.",
      "Creating an overly vertical wing that fights natural almond curvature.",
    ],
    wingAngleDegrees: 40,
    thickness: "thin",
    innerCornerDetail: false,
    lowerLashRule: "Optional tightlining on outer 1/3 only.",
    svgPathData: "M 25,60 Q 90,46 150,50 L 185,28 Q 155,48 140,51 Q 90,52 25,60 Z",
  },
  {
    id: "floating_crease",
    name: "Architectural Floating Liner",
    shapeMatch: ["monolid"],
    subtitle: "Graphic visibility unconstrained by eyelid folds",
    description:
      "A graphic liner applied either just above where the eye opens or as a bold, graduated gradient that peeks strikingly above the lash bed.",
    technique: [
      "With eyes open, use a light pencil to trace the visible threshold 2mm above the lash base.",
      "Construct a crisp graphic arch or graphic floating crescent.",
      "Set with a transfer-proof liquid matte finish.",
    ],
    mistakesToAvoid: [
      "Applying standard thin liner that completely disappears under the monolid.",
      "Using non-waterproof formulas that transfer during blinking.",
    ],
    wingAngleDegrees: 30,
    thickness: "dramatic-bold",
    innerCornerDetail: true,
    lowerLashRule: "Soft kohl on outer lower waterline to frame iris.",
    svgPathData: "M 30,55 Q 100,28 170,45 L 185,32 Q 100,18 30,55 Z",
  },
  {
    id: "elongated_smudge",
    name: "Horizontal Smudged Wing",
    shapeMatch: ["round"],
    subtitle: "Horizontal balance that adds sultry length",
    description:
      "Softens vertical aperture height by extending the eye outward with a smoked gel or shadow wing, keeping the center lid minimal.",
    technique: [
      "Keep the center portion of the upper eyelid lined with an ultra-thin line only.",
      "Extend the outer flick horizontally (15°-20° angle) rather than upward.",
      "Gently smudge the outer boundary with a dense angled brush.",
    ],
    mistakesToAvoid: [
      "Thick liner above the pupil (which makes the eye look even rounder).",
      "Full dark lower rim liner.",
    ],
    wingAngleDegrees: 20,
    thickness: "medium",
    innerCornerDetail: false,
    lowerLashRule: "Highlight center waterline with champagne pencil.",
    svgPathData: "M 35,58 Q 95,50 145,52 L 190,45 L 155,55 Q 95,54 35,58 Z",
  },
  {
    id: "lifted_flick",
    name: "Optical 45° Lift Flick",
    shapeMatch: ["downturned"],
    subtitle: "Early-lifting angle that counteracts outer descent",
    description:
      "Breaks away from the lash line just before the downward droop starts, swooping upward at 45° to provide an instant visual eye-lift.",
    technique: [
      "Locate where the eyelid begins its downward slope (approx. 2mm before the true corner).",
      "End the upper liner line at that early pivot point.",
      "Flick upward at a confident 45° angle towards the temple.",
      "Leave the outer lower triangle blank or lightly highlighted.",
    ],
    mistakesToAvoid: [
      "Following the actual downward crease to the end.",
      "Lining the outer lower rim with dark liner.",
    ],
    wingAngleDegrees: 45,
    thickness: "thin",
    innerCornerDetail: false,
    lowerLashRule: "Nude brightening pencil on lower waterline.",
    svgPathData: "M 30,58 Q 90,46 138,50 L 175,22 L 152,48 Q 90,52 30,58 Z",
  },
  {
    id: "balanced_straight",
    name: "Straight Horizon Wing",
    shapeMatch: ["upturned"],
    subtitle: "Harmonizing wing that grounds high canthal tilt",
    description:
      "A straight or slightly downward-level flick that balances an already lifted lateral canthus, creating siren-eye symmetry.",
    technique: [
      "Draw along the upper lash line with even, steady thickness.",
      "Extend the wing straight out toward the hairline rather than sweeping up.",
      "Apply dark brown shadow along the outer third of the lower lash line.",
    ],
    mistakesToAvoid: [
      "Steep 60° wings that exaggerate tilt excessively.",
      "Leaving the lower outer corner completely bare.",
    ],
    wingAngleDegrees: 15,
    thickness: "medium",
    innerCornerDetail: true,
    lowerLashRule: "Brown shadow smudge on outer 1/3 lower lash line.",
    svgPathData: "M 30,55 Q 90,44 145,46 L 188,42 L 155,50 Q 90,50 30,55 Z",
  },
];

export const COLOR_RECOMMENDATIONS: ColorRecommendation[] = [
  {
    name: "Midnight Obsidian",
    hex: "#1A1A22",
    undertoneMatch: ["cool", "neutral"],
    finish: "Matte",
    rationale: "Crisp architectural contrast for fair-to-deep cool skin; defines eye whites.",
  },
  {
    name: "Rich Espresso Bronze",
    hex: "#3D271D",
    undertoneMatch: ["warm", "neutral"],
    finish: "Satin",
    rationale: "Softens harsh lines while warming hazel, brown, and green eye hues.",
  },
  {
    name: "Deep Burgundy Plum",
    hex: "#4E1A2D",
    undertoneMatch: ["cool", "warm", "neutral"],
    finish: "Metallic",
    rationale: "Flattering contrasting chromatic for green, hazel, and deep brown irises.",
  },
  {
    name: "Polished Copper Amber",
    hex: "#7A3E1D",
    undertoneMatch: ["warm"],
    finish: "Metallic",
    rationale: "Reflective metallic sheen complements olive and golden undertones.",
  },
  {
    name: "Slate Navy Sapphire",
    hex: "#1E2A3A",
    undertoneMatch: ["cool"],
    finish: "Matte",
    rationale: "Striking jewel tone that illuminates cool, pink, and neutral complexions.",
  },
];
