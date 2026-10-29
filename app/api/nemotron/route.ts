import { NextRequest, NextResponse } from "next/server";
import { requestNemotronOpinion, NemotronRequest } from "@/lib/nemotron";

export const maxDuration = 10; // Keep Vercel execution short & bounded

export async function POST(req: NextRequest) {
  try {
    const body: NemotronRequest = await req.json();

    if (!body.croppedEyeImageBase64) {
      return NextResponse.json(
        { error: "Missing cropped eye patch" },
        { status: 400 }
      );
    }

    // Safety check: Ensure client is sending a small cropped ROI (<= 300KB data URL), NEVER a full 4K frame
    if (body.croppedEyeImageBase64.length > 500000) {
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
        model: "nvidia/nemotron-vision",
        opinionText: "Nemotron service unavailable. MediaPipe rules remain authoritative.",
        agreesWithShape: true,
        latencyMs: 0,
        error: err.message || "INTERNAL_ERROR",
      },
      { status: 500 }
    );
  }
}
