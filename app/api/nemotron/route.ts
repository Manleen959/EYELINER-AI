import { NextRequest, NextResponse } from "next/server";
import { requestNemotronOpinion, NemotronRequest } from "@/lib/nemotron";

export const maxDuration = 10; // Keep execution short & bounded within 10s

export async function POST(req: NextRequest) {
  try {
    const body: NemotronRequest = await req.json();

    // Privacy check: If image is provided, ensure client is sending a small cropped ROI (<= 500KB), NEVER a full uncompressed 4K video frame
    if (body.croppedEyeImageBase64 && body.croppedEyeImageBase64.length > 500000) {
      return NextResponse.json(
        {
          error: "Payload exceeds 128px crop privacy limit. Only small cropped eye/cheek ROI is allowed.",
        },
        { status: 413 }
      );
    }

    const opinion = await requestNemotronOpinion(body);

    return NextResponse.json(opinion);
  } catch (err: any) {
    console.error("API /api/nemotron error:", err);
    return NextResponse.json(
      {
        success: false,
        model: "nvidia/nemotron-3.5-bolt-e4b",
        opinionText: "Nemotron service unavailable. MediaPipe rules remain authoritative.",
        agreesWithShape: true,
        latencyMs: 0,
        error: err.message || "INTERNAL_ERROR",
      },
      { status: 500 }
    );
  }
}
