import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const ALLOWED_EYE_SHAPES = new Set([
  "almond",
  "round",
  "hooded",
  "monolid",
  "upturned",
  "downturned",
  "skip",
]);

function normalizeAnnotator(value: string | null | undefined): "A" | "B" {
  return value === "B" ? "B" : "A";
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const annotator = normalizeAnnotator(searchParams.get("annotator"));

  const fairfaceDir = path.join(process.cwd(), "dataset", "fairface");
  if (!fs.existsSync(fairfaceDir)) {
    return NextResponse.json({ images: [], labels: {} });
  }

  const files = fs
    .readdirSync(fairfaceDir)
    .filter((f) => f.endsWith(".jpg") || f.endsWith(".jpeg") || f.endsWith(".png"))
    .sort();

  // Read existing annotator labels
  const annotatorFile = path.join(
    process.cwd(),
    "dataset",
    `labels_annotator_${annotator}.csv`
  );

  const labels: Record<string, string> = {};
  if (fs.existsSync(annotatorFile)) {
    const content = fs.readFileSync(annotatorFile, "utf-8");
    const lines = content.split("\n");
    for (const line of lines) {
      const parts = line.split(",");
      if (parts.length >= 2 && parts[0].trim()) {
        labels[parts[0].trim()] = parts[1].trim();
      }
    }
  }

  return NextResponse.json({
    images: files,
    labels,
    total: files.length,
    completed: Object.keys(labels).length,
  });
}

export async function POST(req: NextRequest) {
  try {
    const { annotator, filename, eyeShape } = await req.json();

    if (!annotator || !filename || !eyeShape) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const cleanFilename = path.basename(String(filename));
    if (!/^[a-zA-Z0-9._-]+$/.test(cleanFilename)) {
      return NextResponse.json({ error: "Invalid filename" }, { status: 400 });
    }

    if (!ALLOWED_EYE_SHAPES.has(String(eyeShape))) {
      return NextResponse.json({ error: "Invalid eyeShape label" }, { status: 400 });
    }

    const fairfaceDir = path.join(process.cwd(), "dataset", "fairface");
    const targetImagePath = path.join(fairfaceDir, cleanFilename);
    if (!fs.existsSync(targetImagePath)) {
      return NextResponse.json({ error: "Image not found in dataset" }, { status: 404 });
    }

    const cleanAnnotator = normalizeAnnotator(String(annotator));
    const annotatorFile = path.join(
      process.cwd(),
      "dataset",
      `labels_annotator_${cleanAnnotator}.csv`
    );

    // Read current mappings
    const labels: Record<string, string> = {};
    if (fs.existsSync(annotatorFile)) {
      const content = fs.readFileSync(annotatorFile, "utf-8");
      content.split("\n").forEach((line) => {
        const parts = line.split(",");
        if (parts.length >= 2 && parts[0].trim() && parts[0].trim() !== "filename") {
          labels[parts[0].trim()] = parts[1].trim();
        }
      });
    }

    // Update label
    labels[cleanFilename] = String(eyeShape);

    // Write back CSV
    const rows = ["filename,eye_shape"];
    Object.keys(labels)
      .sort()
      .forEach((file) => {
        rows.push(`${file},${labels[file]}`);
      });

    fs.writeFileSync(annotatorFile, rows.join("\n") + "\n", "utf-8");

    return NextResponse.json({
      success: true,
      completed: Object.keys(labels).length,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to save label" }, { status: 500 });
  }
}
