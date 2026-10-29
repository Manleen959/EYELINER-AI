import fs from "fs";
import path from "path";

interface AnnotationRow {
  filename: string;
  eyeShape: string;
}

function parseCSV(filePath: string): Record<string, string> {
  if (!fs.existsSync(filePath)) {
    return {};
  }
  const content = fs.readFileSync(filePath, "utf-8");
  const lines = content.split("\n");
  const result: Record<string, string> = {};

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("filename")) continue;
    const [file, shape] = trimmed.split(",");
    if (file && shape) {
      result[file.trim()] = shape.trim().toLowerCase();
    }
  }
  return result;
}

export function computeCohensKappa() {
  const rootDir = process.cwd();
  const fileA = path.join(rootDir, "dataset", "labels_annotator_A.csv");
  const fileB = path.join(rootDir, "dataset", "labels_annotator_B.csv");
  const mainLabelsFile = path.join(rootDir, "dataset", "labels.csv");

  console.log("=== EyeLiner AI: Cohen's Kappa Inter-Annotator Agreement ===");

  if (!fs.existsSync(fileA)) {
    console.error(`Error: Annotator A file not found at ${fileA}`);
    console.log("Please label images on /label as Annotator A first.");
    return;
  }
  if (!fs.existsSync(fileB)) {
    console.error(`Error: Annotator B file not found at ${fileB}`);
    console.log("Please label images on /label as Annotator B first.");
    return;
  }

  const mapA = parseCSV(fileA);
  const mapB = parseCSV(fileB);

  const sharedKeys = Object.keys(mapA).filter((k) => mapB[k] && mapA[k] !== "skip" && mapB[k] !== "skip");

  if (sharedKeys.length === 0) {
    console.warn("No shared labeled images found between Annotator A and B.");
    return;
  }

  const categories = ["almond", "round", "hooded", "monolid", "upturned", "downturned"];
  const matrix: Record<string, Record<string, number>> = {};

  categories.forEach((c1) => {
    matrix[c1] = {};
    categories.forEach((c2) => {
      matrix[c1][c2] = 0;
    });
  });

  let agreements = 0;
  const disagreements: { filename: string; a: string; b: string }[] = [];
  const agreedMap: Record<string, string> = {};

  sharedKeys.forEach((key) => {
    const a = mapA[key];
    const b = mapB[key];

    if (categories.includes(a) && categories.includes(b)) {
      matrix[a][b] = (matrix[a][b] || 0) + 1;
      if (a === b) {
        agreements++;
        agreedMap[key] = a;
      } else {
        disagreements.push({ filename: key, a, b });
      }
    }
  });

  const N = sharedKeys.length;
  const Po = agreements / N; // Observed agreement

  // Marginal probabilities for chance agreement Pe
  let Pe = 0;
  categories.forEach((c) => {
    let rowSum = 0; // A's total for c
    let colSum = 0; // B's total for c
    categories.forEach((other) => {
      rowSum += matrix[c][other] || 0;
      colSum += matrix[other][c] || 0;
    });
    Pe += (rowSum / N) * (colSum / N);
  });

  const kappa = Pe === 1 ? 1 : (Po - Pe) / (1 - Pe);

  console.log(`\nEvaluated: ${N} dual-annotated images`);
  console.log(`Agreements: ${agreements} / ${N} (${(Po * 100).toFixed(1)}%)`);
  console.log(`Observed Agreement (Po): ${Po.toFixed(4)}`);
  console.log(`Chance Expected Agreement (Pe): ${Pe.toFixed(4)}`);
  console.log(`Cohen's Kappa (κ): ${kappa.toFixed(4)}`);

  let interpretation = "";
  if (kappa < 0.2) interpretation = "Slight agreement";
  else if (kappa < 0.4) interpretation = "Fair agreement";
  else if (kappa < 0.6) interpretation = "Moderate agreement";
  else if (kappa < 0.8) interpretation = "Substantial agreement (Standard academic threshold passed!)";
  else interpretation = "Almost perfect agreement";

  console.log(`Interpretation: ${interpretation}`);

  if (disagreements.length > 0) {
    console.log(`\nDisagreements (${disagreements.length}):`);
    disagreements.slice(0, 10).forEach((d) => {
      console.log(` - ${d.filename}: Annotator A [${d.a}] vs Annotator B [${d.b}]`);
    });
    if (disagreements.length > 10) {
      console.log(` ... and ${disagreements.length - 10} more`);
    }
  }

  // Copy agreed labels into dataset/labels.csv
  if (fs.existsSync(mainLabelsFile)) {
    const originalCSV = fs.readFileSync(mainLabelsFile, "utf-8");
    const lines = originalCSV.split("\n");
    const updatedLines: string[] = [];

    lines.forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      if (trimmed.startsWith("filename")) {
        updatedLines.push(trimmed);
        return;
      }

      const parts = trimmed.split(",");
      const fileKey = path.basename(parts[0] || "");
      if (agreedMap[fileKey]) {
        parts[4] = agreedMap[fileKey]; // column 4 is eye_shape
      }
      updatedLines.push(parts.join(","));
    });

    fs.writeFileSync(mainLabelsFile, updatedLines.join("\n") + "\n", "utf-8");
    console.log(`\n✔ Successfully copied ${Object.keys(agreedMap).length} consensus ground-truth labels into dataset/labels.csv`);
  }
}

if (require.main === module) {
  computeCohensKappa();
}
