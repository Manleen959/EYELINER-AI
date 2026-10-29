export interface CosmeticProduct {
  id: string;
  name: string;
  brand: string;
  type: "Liquid Felt Pen" | "Gel Pencil" | "Pot Gel & Brush" | "Powder Kohl";
  finish: "Matte" | "Satin" | "Metallic";
  waterproof: boolean;
  idealForShapes: string[];
  description: string;
  patchTestNote: string;
}

export const CURATED_PRODUCTS: CosmeticProduct[] = [
  {
    id: "prod_1",
    name: "Tattoo Waterproof Precision Liner",
    brand: "Studio Pro",
    type: "Liquid Felt Pen",
    finish: "Matte",
    waterproof: true,
    idealForShapes: ["hooded", "monolid", "almond"],
    description: "Ultra-fine 0.1mm micro-tip that dries down rapidly to resist friction against eyelid skin folds.",
    patchTestNote: "Contains carbon black pigment. Perform 24h forearm patch test before use.",
  },
  {
    id: "prod_2",
    name: "Silky Glide Gel Waterproof Pencil",
    brand: "Luxe Eye Art",
    type: "Gel Pencil",
    finish: "Satin",
    waterproof: true,
    idealForShapes: ["round", "downturned", "upturned"],
    description: "Creamy gel formula that sets in 45 seconds, allowing intentional smudging before setting budge-proof.",
    patchTestNote: "Ophthalmologist-tested. Safe for outer waterline after skin patch test.",
  },
  {
    id: "prod_3",
    name: "Architectural Cake Eyeliner Pot",
    brand: "Haute Contour",
    type: "Pot Gel & Brush",
    finish: "Matte",
    waterproof: true,
    idealForShapes: ["hooded", "monolid"],
    description: "High-density pigment activated with sealing drops for graphic batwing and floating liner designs.",
    patchTestNote: "Discontinue if conjunctival redness or stinging occurs.",
  },
];
