/**
 * Virtual Eyeliner Try-on Canvas Engine
 * Renders smooth spline eyeliner curves onto an HTML5 Canvas using MediaPipe 478 face mesh landmarks.
 */

export interface LandmarkPoint {
  x: number;
  y: number;
  z?: number;
}

export type TryOnStyle =
  | "thin"
  | "classic"
  | "winged"
  | "cat-eye"
  | "smoky-lower"
  | "kajal-waterline";

export type FinishType = "matte" | "satin" | "metallic";

export interface TryOnConfig {
  style: TryOnStyle;
  color: string;
  thickness: number; // 1 to 8 px
  wingLength: number; // 0 to 20 px
  wingAngle: number; // in degrees
  opacity: number; // 0.1 to 1.0
  finish: FinishType;
  feathering: number; // blur in px (0 to 3)
}

// MediaPipe Landmark Indices
export const TRYON_LANDMARKS = {
  leftUpperLid: [246, 161, 160, 159, 158, 157, 173],
  rightUpperLid: [466, 388, 387, 386, 385, 384, 398],
  leftLowerLid: [33, 7, 163, 144, 145, 153, 154, 155, 133],
  rightLowerLid: [263, 249, 390, 373, 374, 380, 381, 382, 362],
  outerCorners: { left: 33, right: 263 },
  innerCorners: { left: 133, right: 362 },
};

/**
 * Calculates a smooth Catmull-Rom or Bezier spline path points through landmark coordinates.
 */
export function getSplinePoints(
  points: { x: number; y: number }[],
  t: number = 0.5
): { x: number; y: number }[] {
  if (points.length < 2) return points;
  const result: { x: number; y: number }[] = [];

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = i > 0 ? points[i - 1] : points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = i < points.length - 2 ? points[i + 2] : p2;

    const steps = 12;
    for (let step = 0; step < steps; step++) {
      const u = step / steps;
      const u2 = u * u;
      const u3 = u2 * u;

      const f1 = -t * u3 + 2 * t * u2 - t * u;
      const f2 = (2 - t) * u3 + (t - 3) * u2 + 1;
      const f3 = (t - 2) * u3 + (3 - 2 * t) * u2 + t * u;
      const f4 = t * u3 - t * u2;

      const x = p0.x * f1 + p1.x * f2 + p2.x * f3 + p3.x * f4;
      const y = p0.y * f1 + p1.y * f2 + p2.y * f3 + p3.y * f4;
      result.push({ x, y });
    }
  }
  result.push(points[points.length - 1]);
  return result;
}

/**
 * Generates an SVG path data string or 2D canvas drawing commands for eyeliner.
 */
export function renderEyeliner(
  ctx: CanvasRenderingContext2D,
  landmarks: LandmarkPoint[],
  width: number,
  height: number,
  config: TryOnConfig
) {
  if (!landmarks || landmarks.length < 468) return;

  const toPx = (idx: number) => ({
    x: landmarks[idx].x * width,
    y: landmarks[idx].y * height,
  });

  const leftUpper = TRYON_LANDMARKS.leftUpperLid.map(toPx);
  const rightUpper = TRYON_LANDMARKS.rightUpperLid.map(toPx);

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.globalAlpha = config.opacity;
  ctx.strokeStyle = config.color;

  if (config.feathering > 0) {
    ctx.shadowBlur = config.feathering;
    ctx.shadowColor = config.color;
  }

  // Draw upper left lid
  drawLidLine(ctx, leftUpper, config, true);
  // Draw upper right lid
  drawLidLine(ctx, rightUpper, config, false);

  if (config.style === "smoky-lower" || config.style === "kajal-waterline") {
    const leftLower = TRYON_LANDMARKS.leftLowerLid.map(toPx);
    const rightLower = TRYON_LANDMARKS.rightLowerLid.map(toPx);
    drawLowerLid(ctx, leftLower, config);
    drawLowerLid(ctx, rightLower, config);
  }

  ctx.restore();
}

function drawLidLine(
  ctx: CanvasRenderingContext2D,
  points: { x: number; y: number }[],
  config: TryOnConfig,
  isLeft: boolean
) {
  const smooth = getSplinePoints(points);
  if (smooth.length === 0) return;

  for (let i = 0; i < smooth.length - 1; i++) {
    const progress = i / smooth.length;
    // Tapering inner to outer: thinner at inner corner, thicker towards outer corner
    const tRatio = isLeft ? 0.3 + 0.7 * progress : 1.0 - 0.7 * progress;
    ctx.lineWidth = Math.max(1, config.thickness * tRatio);

    ctx.beginPath();
    ctx.moveTo(smooth[i].x, smooth[i].y - 0.5); // Slightly above lash line
    ctx.lineTo(smooth[i + 1].x, smooth[i + 1].y - 0.5);
    ctx.stroke();
  }

  // Add wing if requested
  if (
    config.style === "winged" ||
    config.style === "cat-eye" ||
    config.wingLength > 0
  ) {
    const outerEnd = isLeft ? smooth[smooth.length - 1] : smooth[0];
    const prev = isLeft ? smooth[smooth.length - 5] : smooth[4];
    const angleRad = (config.wingAngle * Math.PI) / 180;
    const dir = isLeft ? 1 : -1;

    const wingTip = {
      x: outerEnd.x + Math.cos(angleRad) * config.wingLength * dir,
      y: outerEnd.y - Math.sin(angleRad) * config.wingLength,
    };

    ctx.lineWidth = config.thickness * 0.9;
    ctx.beginPath();
    ctx.moveTo(outerEnd.x, outerEnd.y);
    ctx.lineTo(wingTip.x, wingTip.y);
    ctx.stroke();

    if (config.style === "cat-eye") {
      ctx.beginPath();
      ctx.moveTo(wingTip.x, wingTip.y);
      ctx.lineTo(prev.x, prev.y);
      ctx.stroke();
    }
  }
}

function drawLowerLid(
  ctx: CanvasRenderingContext2D,
  points: { x: number; y: number }[],
  config: TryOnConfig
) {
  const smooth = getSplinePoints(points);
  if (smooth.length === 0) return;

  ctx.lineWidth = Math.max(1, config.thickness * 0.6);
  ctx.beginPath();
  ctx.moveTo(smooth[0].x, smooth[0].y);
  for (let i = 1; i < smooth.length; i++) {
    ctx.lineTo(smooth[i].x, smooth[i].y);
  }
  ctx.stroke();
}
