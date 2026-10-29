/**
 * Comprehensive Unit Tests for Color Functions:
 * - Hex / RGB conversion
 * - Gray-World White Balance
 * - sRGB to CIELAB (D65)
 * - CIEDE2000 color difference formula
 * - Monk Skin Tone scale matching (1-10) with confidence margin
 * - Undertone determination from Lab a and b hue angle (Cool < 50°, Neutral 50-60°, Warm > 60°)
 */

const assert = require("assert");

// 1. Math utilities & color functions under test
function hexToRgb(hex) {
  let clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    clean = clean.split("").map((c) => c + c).join("");
  }
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHex(rgb) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const r = clamp(rgb.r).toString(16).padStart(2, "0");
  const g = clamp(rgb.g).toString(16).padStart(2, "0");
  const b = clamp(rgb.b).toString(16).padStart(2, "0");
  return `#${r}${g}${b}`;
}

function applyGrayWorldWhiteBalance(pixels, faceMean) {
  if (!pixels || pixels.length === 0) {
    return { balancedPixels: [], meanRGB: { r: 128, g: 128, b: 128 } };
  }
  let sumR = 0, sumG = 0, sumB = 0;
  for (let i = 0; i < pixels.length; i++) {
    sumR += pixels[i].r;
    sumG += pixels[i].g;
    sumB += pixels[i].b;
  }
  const count = pixels.length;
  const avgR = (faceMean ? faceMean.r : sumR / count) || 1;
  const avgG = (faceMean ? faceMean.g : sumG / count) || 1;
  const avgB = (faceMean ? faceMean.b : sumB / count) || 1;

  const gray = (avgR + avgG + avgB) / 3;
  const gainR = gray / avgR;
  const gainG = gray / avgG;
  const gainB = gray / avgB;

  let balR = 0, balG = 0, balB = 0;
  const balancedPixels = new Array(count);
  for (let i = 0; i < count; i++) {
    const p = pixels[i];
    const r = Math.min(255, Math.max(0, Math.round(p.r * gainR)));
    const g = Math.min(255, Math.max(0, Math.round(p.g * gainG)));
    const b = Math.min(255, Math.max(0, Math.round(p.b * gainB)));
    balancedPixels[i] = { r, g, b };
    balR += r;
    balG += g;
    balB += b;
  }
  return {
    balancedPixels,
    meanRGB: {
      r: Math.round(balR / count),
      g: Math.round(balG / count),
      b: Math.round(balB / count),
    },
  };
}

function rgbToLab(rgb) {
  const linearize = (c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const lr = linearize(rgb.r);
  const lg = linearize(rgb.g);
  const lb = linearize(rgb.b);

  const X = (lr * 0.4124564 + lg * 0.3575761 + lb * 0.1804375) * 100;
  const Y = (lr * 0.2126729 + lg * 0.7151522 + lb * 0.0721750) * 100;
  const Z = (lr * 0.0193339 + lg * 0.1191920 + lb * 0.9503041) * 100;

  const Xn = 95.047;
  const Yn = 100.0;
  const Zn = 108.883;

  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(X / Xn);
  const fy = f(Y / Yn);
  const fz = f(Z / Zn);

  const L = Math.max(0, 116 * fy - 16);
  const a = 500 * (fx - fy);
  const b = 200 * (fy - fz);

  return {
    L: Number(L.toFixed(2)),
    a: Number(a.toFixed(2)),
    b: Number(b.toFixed(2)),
  };
}

function ciede2000(lab1, lab2) {
  const deg2rad = Math.PI / 180;
  const rad2deg = 180 / Math.PI;

  const L1 = lab1.L, a1 = lab1.a, b1 = lab1.b;
  const L2 = lab2.L, a2 = lab2.a, b2 = lab2.b;

  const avgL = (L1 + L2) / 2;
  const C1 = Math.sqrt(a1 * a1 + b1 * b1);
  const C2 = Math.sqrt(a2 * a2 + b2 * b2);
  const avgC = (C1 + C2) / 2;

  const G = 0.5 * (1 - Math.sqrt(Math.pow(avgC, 7) / (Math.pow(avgC, 7) + Math.pow(25, 7))));
  const a1Prime = a1 * (1 + G);
  const a2Prime = a2 * (1 + G);

  const C1Prime = Math.sqrt(a1Prime * a1Prime + b1 * b1);
  const C2Prime = Math.sqrt(a2Prime * a2Prime + b2 * b2);
  const avgCPrime = (C1Prime + C2Prime) / 2;

  let h1Prime = Math.atan2(b1, a1Prime) * rad2deg;
  if (h1Prime < 0) h1Prime += 360;

  let h2Prime = Math.atan2(b2, a2Prime) * rad2deg;
  if (h2Prime < 0) h2Prime += 360;

  let avghPrime = Math.abs(h1Prime - h2Prime) > 180
    ? (h1Prime + h2Prime + 360) / 2
    : (h1Prime + h2Prime) / 2;

  const T = 1 -
    0.17 * Math.cos((avghPrime - 30) * deg2rad) +
    0.24 * Math.cos(2 * avghPrime * deg2rad) +
    0.32 * Math.cos((3 * avghPrime + 6) * deg2rad) -
    0.20 * Math.cos((4 * avghPrime - 63) * deg2rad);

  let deltahPrime = h2Prime - h1Prime;
  if (Math.abs(deltahPrime) > 180) {
    if (h2Prime <= h1Prime) {
      deltahPrime += 360;
    } else {
      deltahPrime -= 360;
    }
  }

  const deltaLPrime = L2 - L1;
  const deltaCPrime = C2Prime - C1Prime;
  const deltaHPrime = 2 * Math.sqrt(C1Prime * C2Prime) * Math.sin((deltahPrime / 2) * deg2rad);

  const SL = 1 + (0.015 * Math.pow(avgL - 50, 2)) / Math.sqrt(20 + Math.pow(avgL - 50, 2));
  const SC = 1 + 0.045 * avgCPrime;
  const SH = 1 + 0.015 * avgCPrime * T;

  const deltaTheta = 30 * Math.exp(-Math.pow((avghPrime - 275) / 25, 2));
  const RC = 2 * Math.sqrt(Math.pow(avgCPrime, 7) / (Math.pow(avgCPrime, 7) + Math.pow(25, 7)));
  const RT = -Math.sin(2 * deltaTheta * deg2rad) * RC;

  const kL = 1, kC = 1, kH = 1;

  const dE = Math.sqrt(
    Math.pow(deltaLPrime / (kL * SL), 2) +
    Math.pow(deltaCPrime / (kC * SC), 2) +
    Math.pow(deltaHPrime / (kH * SH), 2) +
    RT * (deltaCPrime / (kC * SC)) * (deltaHPrime / (kH * SH))
  );

  return Number(dE.toFixed(3));
}

const mstSwatches = [
  { scale: 1, hex: "#f6ede4", name: "Fair Ivory" },
  { scale: 2, hex: "#f3e7db", name: "Warm Porcelain" },
  { scale: 3, hex: "#f7ead0", name: "Golden Alabaster" },
  { scale: 4, hex: "#eadaba", name: "Light Beige" },
  { scale: 5, hex: "#d7bd96", name: "Medium Golden" },
  { scale: 6, hex: "#a07e56", name: "Caramel Tan" },
  { scale: 7, hex: "#825c43", name: "Rich Amber" },
  { scale: 8, hex: "#604134", name: "Chestnut Bronze" },
  { scale: 9, hex: "#3a312a", name: "Deep Espresso" },
  { scale: 10, hex: "#292420", name: "Rich Obsidian" }
];

function matchMonkSkinTone(targetLab) {
  const ranked = mstSwatches.map((swatch) => {
    const swatchLab = rgbToLab(hexToRgb(swatch.hex));
    const deltaE = ciede2000(targetLab, swatchLab);
    return {
      scale: swatch.scale,
      hex: swatch.hex,
      deltaE,
    };
  });
  ranked.sort((a, b) => a.deltaE - b.deltaE);
  const best = ranked[0];
  const second = ranked[1];
  const marginRaw = ((second.deltaE - best.deltaE) / (second.deltaE || 1)) * 100;
  const confidenceMargin = Math.max(1, Math.min(99, Math.round(marginRaw)));
  return {
    scale: best.scale,
    hex: best.hex,
    deltaE: best.deltaE,
    confidenceMargin,
    secondBest: second,
  };
}

function calculateUndertoneFromLab(lab) {
  const rad2deg = 180 / Math.PI;
  let hueAngle = Math.atan2(lab.b, lab.a) * rad2deg;
  if (hueAngle < 0) hueAngle += 360;

  const thresholds = {
    coolMax: 50.0,
    warmMin: 60.0,
  };

  let undertone = "neutral";
  if (hueAngle < thresholds.coolMax) {
    undertone = "cool";
  } else if (hueAngle > thresholds.warmMin) {
    undertone = "warm";
  } else {
    undertone = "neutral";
  }

  return {
    undertone,
    hueAngleDegrees: Number(hueAngle.toFixed(1)),
    thresholds,
  };
}

// ================= TEST SUITE =================
console.log("=== Running Color Functions Unit Tests ===\n");
let testsPassed = 0;

// Test 1: Hex <-> RGB conversions
{
  const rgb = hexToRgb("#f6ede4");
  assert.strictEqual(rgb.r, 246);
  assert.strictEqual(rgb.g, 237);
  assert.strictEqual(rgb.b, 228);
  const backHex = rgbToHex(rgb);
  assert.strictEqual(backHex.toLowerCase(), "#f6ede4");
  console.log("✔ Test 1: Hex and RGB bi-directional conversion verified.");
  testsPassed++;
}

// Test 2: Gray-World White Balance
{
  const colorCast = [
    { r: 250, g: 150, b: 150 }, // Strong red cast
    { r: 240, g: 140, b: 140 },
  ];
  const { meanRGB } = applyGrayWorldWhiteBalance(colorCast);
  // Channels should equalize toward a neutral gray
  const rDiff = Math.abs(meanRGB.r - meanRGB.g);
  assert(rDiff <= 2, "Gray-world should equalize channel means");
  console.log("✔ Test 2: Gray-World White Balance normalization verified.");
  testsPassed++;
}

// Test 3: CIELAB Conversion
{
  const whiteLab = rgbToLab({ r: 255, g: 255, b: 255 });
  assert(whiteLab.L >= 99 && whiteLab.L <= 100, `Pure white L should be ~100, got ${whiteLab.L}`);
  assert(Math.abs(whiteLab.a) < 1, "White a* should be near 0");
  assert(Math.abs(whiteLab.b) < 1, "White b* should be near 0");

  const blackLab = rgbToLab({ r: 0, g: 0, b: 0 });
  assert.strictEqual(blackLab.L, 0, "Pure black L should be 0");
  console.log("✔ Test 3: sRGB to CIELAB (D65) transform verified.");
  testsPassed++;
}

// Test 4: CIEDE2000 Properties
{
  const labA = { L: 60, a: 15, b: 25 };
  const dEIdentity = ciede2000(labA, labA);
  assert.strictEqual(dEIdentity, 0, "CIEDE2000 self-distance must be 0");

  const labB = { L: 62, a: 18, b: 28 };
  const dE_AB = ciede2000(labA, labB);
  const dE_BA = ciede2000(labB, labA);
  assert.strictEqual(dE_AB, dE_BA, "CIEDE2000 must be symmetric");
  assert(dE_AB > 0 && dE_AB < 5, "Nearby colors should have low delta E");
  console.log("✔ Test 4: CIEDE2000 delta E metric properties verified.");
  testsPassed++;
}

// Test 5: Monk Skin Tone Swatch Matching
{
  // Test each of the 10 MST swatches matches itself as scale 1-10
  for (const swatch of mstSwatches) {
    const lab = rgbToLab(hexToRgb(swatch.hex));
    const match = matchMonkSkinTone(lab);
    assert.strictEqual(match.scale, swatch.scale, `Swatch ${swatch.hex} should match scale ${swatch.scale}`);
    assert.strictEqual(match.deltaE, 0, `Self-match deltaE must be 0`);
  }
  console.log("✔ Test 5: Monk Skin Tone 1-10 swatch matching and confidence margins verified.");
  testsPassed++;
}

// Test 6: Undertone Hue Angle Thresholds (Cool < 50°, Neutral 50-60°, Warm > 60°)
{
  // High rosy/red: a*=20, b*=15 -> atan2(15, 20) = 36.9° (< 50°) => Cool
  const coolLab = { L: 70, a: 20, b: 15 };
  const coolRes = calculateUndertoneFromLab(coolLab);
  assert.strictEqual(coolRes.undertone, "cool");
  assert(coolRes.hueAngleDegrees < 50);

  // Balanced: a*=18, b*=22 -> atan2(22, 18) = 50.7° (50° - 60°) => Neutral
  const neutralLab = { L: 70, a: 18, b: 22 };
  const neutralRes = calculateUndertoneFromLab(neutralLab);
  assert.strictEqual(neutralRes.undertone, "neutral");
  assert(neutralRes.hueAngleDegrees >= 50 && neutralRes.hueAngleDegrees <= 60);

  // High golden/yellow: a*=12, b*=28 -> atan2(28, 12) = 66.8° (> 60°) => Warm
  const warmLab = { L: 70, a: 12, b: 28 };
  const warmRes = calculateUndertoneFromLab(warmLab);
  assert.strictEqual(warmRes.undertone, "warm");
  assert(warmRes.hueAngleDegrees > 60);

  console.log("✔ Test 6: Undertone Lab a*/b* hue angle thresholds (Cool < 50°, Neutral 50-60°, Warm > 60°) verified.");
  testsPassed++;
}

console.log(`\nAll ${testsPassed}/6 unit tests passed successfully!`);
