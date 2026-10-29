/**
 * Browser-side MediaPipe FaceLandmarker Vision Loader
 * 
 * HARD CONSTRAINTS:
 * - Runs 100% in browser WebAssembly
 * - Extracts 468/478 landmarks for canthal tilt, aperture, and crease calculations
 * - No model training; zero frame storage
 */

import { FilesetResolver, FaceLandmarker } from "@mediapipe/tasks-vision";
import { NormalizedLandmark } from "./eyeshape";

let faceLandmarkerInstance: FaceLandmarker | null = null;
let isInitializing = false;

export async function getFaceLandmarker(): Promise<FaceLandmarker | null> {
  if (typeof window === "undefined") return null;
  if (faceLandmarkerInstance) return faceLandmarkerInstance;
  if (isInitializing) {
    // Wait for in-flight init
    await new Promise((resolve) => setTimeout(resolve, 300));
    return faceLandmarkerInstance;
  }

  isInitializing = true;
  try {
    const filesetResolver = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
    );

    faceLandmarkerInstance = await FaceLandmarker.createFromOptions(filesetResolver, {
      baseOptions: {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
        delegate: "GPU",
      },
      outputFaceBlendshapes: false,
      outputFacialTransformationMatrixes: false,
      runningMode: "VIDEO",
      numFaces: 1,
      minFaceDetectionConfidence: 0.5,
      minFacePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });

    return faceLandmarkerInstance;
  } catch (error) {
    console.warn("Failed to load FaceLandmarker with GPU delegate, retrying with CPU:", error);
    try {
      const filesetResolver = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
      );
      faceLandmarkerInstance = await FaceLandmarker.createFromOptions(filesetResolver, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
          delegate: "CPU",
        },
        runningMode: "VIDEO",
        numFaces: 1,
      });
      return faceLandmarkerInstance;
    } catch (cpuError) {
      console.error("MediaPipe FaceLandmarker failed to initialize:", cpuError);
      return null;
    }
  } finally {
    isInitializing = false;
  }
}

/**
 * Extracts a tiny 128x128 cropped eye/cheek ROI for optional Nemotron second opinion
 * Ensuring the full face is NEVER sent to any remote server!
 */
export function cropEyeRegion(
  videoOrCanvas: HTMLVideoElement | HTMLCanvasElement,
  eyeLandmarks: NormalizedLandmark[]
): string | null {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // Estimate eye box from landmarks (indices around outer/inner canthi & lid)
    // Left eye outer: 33, inner: 133
    const p1 = eyeLandmarks[33] || { x: 0.4, y: 0.4 };
    const p2 = eyeLandmarks[133] || { x: 0.6, y: 0.4 };

    const sourceWidth = "videoWidth" in videoOrCanvas ? videoOrCanvas.videoWidth : videoOrCanvas.width;
    const sourceHeight = "videoHeight" in videoOrCanvas ? videoOrCanvas.videoHeight : videoOrCanvas.height;

    const minX = Math.min(p1.x, p2.x) * sourceWidth;
    const maxX = Math.max(p1.x, p2.x) * sourceWidth;
    const minY = (p1.y - 0.05) * sourceHeight;
    const boxSize = Math.max(40, (maxX - minX) * 1.6);

    const cropX = Math.max(0, minX - (boxSize - (maxX - minX)) / 2);
    const cropY = Math.max(0, minY - 10);

    ctx.drawImage(
      videoOrCanvas,
      cropX,
      cropY,
      boxSize,
      boxSize,
      0,
      0,
      128,
      128
    );

    return canvas.toDataURL("image/jpeg", 0.85);
  } catch (err) {
    console.error("Error cropping eye region:", err);
    return null;
  }
}
