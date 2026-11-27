/**
 * Server-Side NVIDIA Nemotron Second Opinion Client
 * 
 * HARD CONSTRAINTS:
 * - Server env only (NVIDIA_API_KEY). Never exposed to browser.
 * - Receives geometric features and cropped eye patch; ephemeral, zero storage.
 * - Strict 8-second timeout with AbortController.
 * - Second opinion only; never overrides MediaPipe geometric classification.
 */

export interface NemotronRequest {
  croppedEyeImageBase64?: string; // Small cropped ROI data URL
  mediaPipeShape: string;
  canthalTilt: number;
  apertureRatio?: number;
  monkSkinScale?: number;
  detectedUndertone: string;
}

export interface NemotronSecondOpinion {
  success: boolean;
  model: string;
  opinionText: string;
  suggestedFinish?: string;
  nuanceNote?: string;
  agreesWithShape: boolean;
  latencyMs: number;
  error?: string;
}

export async function requestNemotronOpinion(
  req: NemotronRequest
): Promise<NemotronSecondOpinion> {
  const startTime = Date.now();
  const apiKey = process.env.NVIDIA_API_KEY;
  const model =
    process.env.NEMOTRON_MODEL ||
    process.env.NVIDIA_MODEL ||
    "nvidia/nemotron-3.5-super-vl-120b-a12b";

  if (!apiKey || apiKey.trim() === "" || apiKey.includes("your_nvidia")) {
    return {
      success: false,
      model,
      opinionText: "Nemotron API key not configured in server environment. Relying 100% on MediaPipe geometric pipeline.",
      agreesWithShape: true,
      latencyMs: Date.now() - startTime,
      error: "MISSING_SERVER_API_KEY",
    };
  }

  // Strict 8-second timeout controller
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const prompt = `You are a high-fashion cosmetic eye makeup artist providing an aesthetic second opinion.
MediaPipe on-device vision measured:
- Primary Eye Shape: ${req.mediaPipeShape}
- Canthal Tilt Angle: ${req.canthalTilt}°
- Palpebral Aperture Ratio: ${req.apertureRatio ?? "Normal"}
- Monk Skin Tone (MST): Scale ${req.monkSkinScale ?? 3}
- Skin Undertone: ${req.detectedUndertone}

In 2 short sentences, provide a subtle cosmetic second opinion on ideal eyeliner finish (e.g. satin vs liquid vs kohl smudge) and complementary pigment nuance for this specific eye geometry.
Respond strictly in valid JSON format:
{
  "agreesWithShape": true,
  "suggestedFinish": "Satin waterproof gel",
  "nuanceNote": "A slightly softer wing edge balances the lid fold smoothly.",
  "opinionText": "The detected geometry is well-suited for a structured wing with satin finish."
}`;

    const response = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.6,
        top_p: 0.95,
        max_tokens: 350,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errText = await response.text();
      return {
        success: false,
        model,
        opinionText: "Nemotron service returned non-200. Gracefully falling back to MediaPipe rules.",
        agreesWithShape: true,
        latencyMs: Date.now() - startTime,
        error: `HTTP_${response.status}: ${errText.substring(0, 100)}`,
      };
    }

    const json = await response.json();
    const content = json.choices?.[0]?.message?.content || "";

    // Parse JSON or extract text
    let parsed: any = {};
    try {
      // Find JSON block if wrapped in markdown
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsed = JSON.parse(jsonMatch[0]);
      } else {
        parsed = JSON.parse(content.trim());
      }
    } catch {
      parsed = {
        agreesWithShape: true,
        opinionText: content.substring(0, 220) || "Complementary finish confirmed.",
        suggestedFinish: "Satin Waterproof Gel",
        nuanceNote: "Balanced placement enhances natural canthal tilt.",
      };
    }

    return {
      success: true,
      model: json.model || model,
      opinionText: parsed.opinionText || "MediaPipe shape confirmed with complementary finish suggestion.",
      suggestedFinish: parsed.suggestedFinish || "Waterproof satin",
      nuanceNote: parsed.nuanceNote || "Balanced pigment placement recommended.",
      agreesWithShape: parsed.agreesWithShape ?? true,
      latencyMs: Date.now() - startTime,
    };
  } catch (err: any) {
    clearTimeout(timeoutId);
    const isTimeout = err.name === "AbortError";
    return {
      success: false,
      model,
      opinionText: isTimeout
        ? "Nemotron query timed out (exceeded 8s budget). MediaPipe pipeline preserved without interruption."
        : "Nemotron unreachable. Using verified MediaPipe geometric rules.",
      agreesWithShape: true,
      latencyMs: Date.now() - startTime,
      error: isTimeout ? "TIMEOUT_8S" : err.message || "NETWORK_ERROR",
    };
  }
}
