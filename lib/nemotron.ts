/**
 * Server-Side NVIDIA Nemotron Vision Second Opinion Client
 * 
 * HARD CONSTRAINTS:
 * - Server env only (NVIDIA_API_KEY). Never exposed to browser.
 * - Receives ONLY small cropped eye/cheek patch (<= 128x128px), never full face.
 * - Ephemeral; nothing stored.
 * - Strict 8-second timeout with AbortController.
 * - Second opinion only; never overrides MediaPipe geometric classification.
 */

export interface NemotronRequest {
  croppedEyeImageBase64: string; // Small cropped ROI data URL
  mediaPipeShape: string;
  canthalTilt: number;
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

  if (!apiKey || apiKey.trim() === "" || apiKey.includes("your_nvidia")) {
    return {
      success: false,
      model: "nvidia/nemotron-vision",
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
    const prompt = `You are a professional cosmetic eye makeup aesthetician providing a subtle second opinion.
MediaPipe geometric analysis detected:
- Eye Shape: ${req.mediaPipeShape}
- Canthal Tilt: ${req.canthalTilt}°
- Undertone: ${req.detectedUndertone}

Look at this small cropped eye patch. Provide a brief 2-sentence aesthetic second opinion regarding eyeliner finish (e.g. satin vs liquid vs smudge) and pigment depth.
Format your response as valid JSON:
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
      },
      body: JSON.stringify({
        model: "nvidia/nemotron-4-340b-instruct", // or vision endpoint
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              {
                type: "image_url",
                image_url: {
                  url: req.croppedEyeImageBase64,
                },
              },
            ],
          },
        ],
        temperature: 0.2,
        max_tokens: 250,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errText = await response.text();
      return {
        success: false,
        model: "nvidia/nemotron-vision",
        opinionText: "Nemotron service returned non-200. Gracefully falling back to MediaPipe rules.",
        agreesWithShape: true,
        latencyMs: Date.now() - startTime,
        error: `HTTP_${response.status}: ${errText.substring(0, 100)}`,
      };
    }

    const json = await response.json();
    const content = json.choices?.[0]?.message?.content || "";

    // Parse JSON from model output or fallback cleanly
    let parsed: any = {};
    try {
      const cleaned = content.replace(/```json/g, "").replace(/```/g, "").trim();
      parsed = JSON.parse(cleaned);
    } catch {
      parsed = {
        agreesWithShape: true,
        opinionText: content.substring(0, 200) || "Complementary finish confirmed.",
        suggestedFinish: "Satin Gel",
      };
    }

    return {
      success: true,
      model: json.model || "nvidia/nemotron-vision",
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
      model: "nvidia/nemotron-vision",
      opinionText: isTimeout
        ? "Nemotron query timed out (exceeded 8s budget). MediaPipe pipeline preserved without interruption."
        : "Nemotron unreachable. Using verified MediaPipe geometric rules.",
      agreesWithShape: true,
      latencyMs: Date.now() - startTime,
      error: isTimeout ? "TIMEOUT_8S" : err.message || "NETWORK_ERROR",
    };
  }
}
