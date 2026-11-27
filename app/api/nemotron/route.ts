import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requestNemotronOpinion } from "@/lib/nemotron";
import { checkIpRateLimit, getClientIp } from "@/lib/rate-limit";

export const maxDuration = 10; // Keep execution short & bounded within 10s

const NemotronRequestSchema = z.object({
  croppedEyeImageBase64: z.string().max(450000).optional(),
  mediaPipeShape: z.enum(["almond", "round", "hooded", "monolid", "upturned", "downturned"]),
  canthalTilt: z.number().min(-45).max(45),
  apertureRatio: z.number().min(0).max(2).optional(),
  monkSkinScale: z.number().int().min(1).max(10).optional(),
  detectedUndertone: z.enum(["warm", "cool", "neutral"]),
});

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    if (!checkIpRateLimit(ip)) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Please wait a few minutes before trying again." },
        { status: 429 }
      );
    }

    const rawBody = await req.json().catch(() => null);
    const parsed = NemotronRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request payload." },
        { status: 400 }
      );
    }

    const opinion = await requestNemotronOpinion(parsed.data);

    return NextResponse.json(opinion);
  } catch {
    return NextResponse.json(
      {
        success: false,
        model: process.env.NEMOTRON_MODEL || "nvidia/nemotron-3.5-super-vl-120b-a12b",
        opinionText: "Nemotron service unavailable. MediaPipe rules remain authoritative.",
        agreesWithShape: true,
        latencyMs: 0,
        error: "INTERNAL_ERROR",
      },
      { status: 500 }
    );
  }
}
