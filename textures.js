/**
 * High-Resolution Procedural Photorealistic Textures for Three.js PBR Materials
 * - Photoreal Glass/Doll Eye texture (fibrous iris, crypts, limbal ring, warm off-white sclera with micro-veins)
 * - Photoreal Sewing Button albedo + bump textures (beveled rim, recessed dish, 4 holes, stitched thread)
 * - Photoreal Human Tooth enamel texture (vertical striae, warm root yellowing, translucent edge)
 * - Soft Contact Shadow radial texture for grounding 3D objects on the face
 * - Fluffy Hair Tuft texture (layered wispy translucent strands)
 */

import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Equirectangular-mapped eyeball texture:
 * Front pole (+Z in Three.js SphereGeometry with rotation.y = -PI/2) is at U=0.5, V=0.5.
 * We draw the photoreal iris right at (w*0.5, h*0.5) so it maps distortion-free to the front of the 3D sphere!
 */
export function createDollEyeTexture(irisColor = "#5E3A1E", irisHighlight = "#B87C44") {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  const rand = mulberry32(421);

  // 1. Warm ivory acrylic/ceramic sclera base with subtle shading away from front
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, w * 0.45);
  bg.addColorStop(0, "#FAF6EE");
  bg.addColorStop(0.45, "#F2ECE0");
  bg.addColorStop(0.8, "#DDD4C4");
  bg.addColorStop(1, "#C2B6A6");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle organic micro-capillaries & plush-doll off-white mottling on sclera
  ctx.save();
  ctx.strokeStyle = "rgba(176, 92, 96, 0.14)";
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 28; i++) {
    const ang = rand() * Math.PI * 2;
    const r0 = 128 + rand() * 30;
    const r1 = r0 + 55 + rand() * 80;
    ctx.beginPath();
    ctx.moveTo(w * 0.5 + Math.cos(ang) * r0, h * 0.5 + Math.sin(ang) * r0);
    const midA = ang + (rand() - 0.5) * 0.25;
    const midR = (r0 + r1) * 0.5;
    ctx.quadraticCurveTo(
      w * 0.5 + Math.cos(midA) * midR, h * 0.5 + Math.sin(midA) * midR,
      w * 0.5 + Math.cos(ang + (rand() - 0.5) * 0.2) * r1, h * 0.5 + Math.sin(ang + (rand() - 0.5) * 0.2) * r1
    );
    ctx.stroke();
  }
  ctx.restore();

  // 2. Photoreal Iris at U=0.5, V=0.5
  const cx = w * 0.5;
  const cy = h * 0.5;
  const irisR = 114;

  // Soft outer limbal shadow bleeding into sclera
  const limbus = ctx.createRadialGradient(cx, cy, irisR * 0.85, cx, cy, irisR * 1.12);
  limbus.addColorStop(0, "rgba(18, 12, 10, 0.92)");
  limbus.addColorStop(0.55, "rgba(30, 22, 20, 0.35)");
  limbus.addColorStop(1, "rgba(30, 22, 20, 0)");
  ctx.fillStyle = limbus;
  ctx.beginPath();
  ctx.arc(cx, cy, irisR * 1.12, 0, Math.PI * 2);
  ctx.fill();

  // Base iris gradient
  const irisGrad = ctx.createRadialGradient(cx, cy, irisR * 0.28, cx, cy, irisR);
  irisGrad.addColorStop(0, irisHighlight);
  irisGrad.addColorStop(0.52, irisColor);
  irisGrad.addColorStop(0.86, "#1E1410");
  irisGrad.addColorStop(1, "#0B0807");
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
  ctx.fill();

  // Detailed radial iris stroma fibers & crypts (makes it look photographic up close!)
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, irisR * 0.96, 0, Math.PI * 2);
  ctx.clip();

  for (let i = 0; i < 240; i++) {
    const th = (i / 240) * Math.PI * 2 + (rand() - 0.5) * 0.03;
    const rStart = irisR * (0.34 + rand() * 0.14);
    const rEnd = irisR * (0.78 + rand() * 0.20);
    const bright = rand() > 0.42;
    ctx.strokeStyle = bright
      ? `rgba(255, 240, 215, ${(0.06 + rand() * 0.18).toFixed(3)})`
      : `rgba(8, 5, 4, ${(0.10 + rand() * 0.24).toFixed(3)})`;
    ctx.lineWidth = 0.8 + rand() * 1.8;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(th) * rStart, cy + Math.sin(th) * rStart);
    ctx.lineTo(cx + Math.cos(th + (rand() - 0.5) * 0.04) * rEnd, cy + Math.sin(th + (rand() - 0.5) * 0.04) * rEnd);
    ctx.stroke();
  }

  // Collarette wavy ring around pupil
  ctx.strokeStyle = "rgba(255, 224, 175, 0.28)";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let i = 0; i <= 72; i++) {
    const th = (i / 72) * Math.PI * 2;
    const rr = irisR * (0.50 + Math.sin(th * 9) * 0.035 + (rand() - 0.5) * 0.02);
    const px = cx + Math.cos(th) * rr;
    const py = cy + Math.sin(th) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  // Deep velvety pupil
  const pupilR = irisR * 0.43;
  const pupGrad = ctx.createRadialGradient(cx, cy, pupilR * 0.6, cx, cy, pupilR * 1.08);
  pupGrad.addColorStop(0, "#030203");
  pupGrad.addColorStop(0.85, "#050406");
  pupGrad.addColorStop(1, "rgba(10, 8, 10, 0)");
  ctx.fillStyle = pupGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, pupilR * 1.08, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Photoreal 3D Sewing Button texture (albedo + bump map)
 */
export function createButtonTextures(color, rimColor, threadColor) {
  const s = 512;
  const albedoCanvas = document.createElement("canvas");
  albedoCanvas.width = s;
  albedoCanvas.height = s;
  const ctx = albedoCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = s;
  bumpCanvas.height = s;
  const bctx = bumpCanvas.getContext("2d");

  const cx = s * 0.5;
  const cy = s * 0.5;
  const R = s * 0.48;

  // Base button plastic color with subtle mottled sheen
  const baseGrad = ctx.createRadialGradient(cx - R * 0.2, cy - R * 0.2, R * 0.1, cx, cy, R);
  baseGrad.addColorStop(0, color);
  baseGrad.addColorStop(0.76, color);
  baseGrad.addColorStop(0.92, rimColor);
  baseGrad.addColorStop(1, "#1A120C");
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, s, s);

  // Subtle concentric plastic molding texture
  const rand = mulberry32(99);
  for (let i = 0; i < 180; i++) {
    ctx.strokeStyle = rand() > 0.5 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.045)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, R * (0.15 + rand() * 0.8), 0, Math.PI * 2);
    ctx.stroke();
  }

  // Bump map: raised outer rim (white), recessed center dish (mid-grey)
  bctx.fillStyle = "#909090";
  bctx.fillRect(0, 0, s, s);
  bctx.strokeStyle = "#FFFFFF";
  bctx.lineWidth = R * 0.26;
  bctx.beginPath();
  bctx.arc(cx, cy, R * 0.84, 0, Math.PI * 2);
  bctx.stroke();

  // Inner bevel shadow on albedo
  const dishGrad = ctx.createRadialGradient(cx + R * 0.08, cy + R * 0.08, R * 0.48, cx, cy, R * 0.74);
  dishGrad.addColorStop(0, "rgba(0,0,0,0)");
  dishGrad.addColorStop(0.8, "rgba(0,0,0,0.22)");
  dishGrad.addColorStop(1, "rgba(255,255,255,0.18)");
  ctx.fillStyle = dishGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.74, 0, Math.PI * 2);
  ctx.fill();

  // 4 recessed thread holes
  const holeOff = R * 0.23;
  const holeR = R * 0.09;
  const holes = [
    [cx - holeOff, cy - holeOff],
    [cx + holeOff, cy - holeOff],
    [cx - holeOff, cy + holeOff],
    [cx + holeOff, cy + holeOff]
  ];

  for (const [hx, hy] of holes) {
    ctx.fillStyle = "#160E0A";
    ctx.beginPath();
    ctx.arc(hx, hy, holeR, 0, Math.PI * 2);
    ctx.fill();

    bctx.fillStyle = "#101010";
    bctx.beginPath();
    bctx.arc(hx, hy, holeR * 1.15, 0, Math.PI * 2);
    bctx.fill();
  }

  // Criss-cross stitched cotton thread through the 4 holes
  const drawThread = (x1, y1, x2, y2) => {
    ctx.save();
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = R * 0.11;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x1 + 4, y1 + 5);
    ctx.lineTo(x2 + 4, y2 + 5);
    ctx.stroke();

    ctx.strokeStyle = threadColor;
    ctx.lineWidth = R * 0.095;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = R * 0.025;
    ctx.beginPath();
    ctx.moveTo(x1 - 2, y1 - 2);
    ctx.lineTo(x2 - 2, y2 - 2);
    ctx.stroke();
    ctx.restore();

    bctx.strokeStyle = "#F0F0F0";
    bctx.lineWidth = R * 0.095;
    bctx.lineCap = "round";
    bctx.beginPath();
    bctx.moveTo(x1, y1);
    bctx.lineTo(x2, y2);
    bctx.stroke();
  };

  drawThread(holes[0][0], holes[0][1], holes[3][0], holes[3][1]);
  drawThread(holes[1][0], holes[1][1], holes[2][0], holes[2][1]);

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  return { map, bumpMap };
}

/**
 * Photoreal Human Tooth Enamel texture (warm root yellowing + subtle enamel vertical striae)
 */
export function createToothEnamelTexture(yellowing = 0.25) {
  const s = 256;
  const canvas = document.createElement("canvas");
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext("2d");

  const rootR = Math.round(236 - yellowing * 24);
  const rootG = Math.round(220 - yellowing * 44);
  const rootB = Math.round(182 - yellowing * 78);

  const midR = Math.round(250 - yellowing * 14);
  const midG = Math.round(244 - yellowing * 24);
  const midB = Math.round(228 - yellowing * 48);

  const grad = ctx.createLinearGradient(0, 0, 0, s);
  grad.addColorStop(0, `rgb(${rootR}, ${rootG}, ${rootB})`);
  grad.addColorStop(0.35, `rgb(${midR}, ${midG}, ${midB})`);
  grad.addColorStop(0.85, "#FAF6EE");
  grad.addColorStop(1, "#E5E0D6"); // slightly translucent incisal edge
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);

  // Subtle vertical enamel striae
  const rand = mulberry32(313);
  for (let i = 0; i < 60; i++) {
    const x = rand() * s;
    ctx.strokeStyle = rand() > 0.5 ? "rgba(255,255,255,0.10)" : "rgba(120,95,65,0.06)";
    ctx.lineWidth = 1 + rand() * 2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (rand() - 0.5) * 4, s);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Soft radial contact shadow texture to ground 3D eyes/buttons/mouth naturally into the skin
 */
export function createContactShadowTexture() {
  const s = 256;
  const canvas = document.createElement("canvas");
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createRadialGradient(s * 0.5, s * 0.5, s * 0.14, s * 0.5, s * 0.5, s * 0.49);
  grad.addColorStop(0, "rgba(18, 8, 12, 0.72)");
  grad.addColorStop(0.45, "rgba(18, 8, 12, 0.36)");
  grad.addColorStop(0.75, "rgba(18, 8, 12, 0.10)");
  grad.addColorStop(1, "rgba(18, 8, 12, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);

  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

/**
 * Fluffy Wispy Hair Tuft texture (for Pink Specs orange hair tuft)
 */
export function createHairTuftTexture(baseColor, highlightColor, rootColor) {
  const w = 512;
  const h = 384;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  const rand = mulberry32(777);

  ctx.clearRect(0, 0, w, h);

  // Soft feathered root cloud well inside canvas bounds so there is ZERO straight bottom edge
  const rootGrad = ctx.createRadialGradient(w * 0.5, h * 0.72, 8, w * 0.5, h * 0.72, w * 0.28);
  rootGrad.addColorStop(0, rootColor);
  rootGrad.addColorStop(0.5, "rgba(240, 107, 34, 0.32)");
  rootGrad.addColorStop(1, "rgba(240, 107, 34, 0)");
  ctx.fillStyle = rootGrad;
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.72, w * 0.30, h * 0.20, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hundreds of fine curved wispy orange plush hair strands fanning upward & softly fading at both ends
  for (let i = 0; i < 440; i++) {
    const t = (rand() - 0.5) * 2;
    const x0 = w * 0.5 + t * w * 0.24 + (rand() - 0.5) * 18;
    const y0 = h * (0.76 + (rand() - 0.5) * 0.10);
    const len = h * (0.34 + (1 - Math.abs(t) * 0.55) * 0.36) * (0.65 + rand() * 0.42);
    const spread = t * 0.65 + (rand() - 0.5) * 0.45;
    const x1 = x0 + Math.sin(spread) * len;
    const y1 = y0 - Math.cos(spread) * len;
    const cx = (x0 + x1) * 0.5 + (rand() - 0.5) * 35;
    const cy = (y0 + y1) * 0.5 - 15;

    const grad = ctx.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0, rootColor);
    grad.addColorStop(0.45, rand() > 0.35 ? baseColor : highlightColor);
    grad.addColorStop(1, "rgba(255, 190, 110, 0)");

    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.2 + rand() * 2.8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Soft-feathered fleshy lip cushion texture (NO hard outer boundary or black outline!)
 * Outer edge fades smoothly to alpha=0 so the 3D mouth melts naturally into the kid's real lips.
 */
export function createFeatheredLipTexture() {
  const w = 512;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  ctx.clearRect(0, 0, w, h);

  // Soft outer skin-blend shadow + fleshy lip ring
  const cx = w * 0.5;
  const cy = h * 0.5;

  // Draw concentric soft feathered ellipses creating a thick fleshy lip rim around a transparent center hole
  ctx.save();
  // Outer soft lip cushion
  const grad = ctx.createRadialGradient(cx, cy, h * 0.28, cx, cy, h * 0.50);
  grad.addColorStop(0.0, "rgba(255, 255, 255, 0)");
  grad.addColorStop(0.32, "rgba(170, 95, 108, 0.0)");
  grad.addColorStop(0.46, "rgba(235, 175, 186, 0.98)");
  grad.addColorStop(0.66, "rgba(255, 222, 228, 0.94)");
  grad.addColorStop(0.84, "rgba(215, 160, 172, 0.48)");
  grad.addColorStop(1.0, "rgba(180, 125, 138, 0)");

  ctx.translate(cx, cy);
  ctx.scale(w / h, 1);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, h * 0.50, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFeatheredCavityTexture() {
  const s = 256;
  const canvas = document.createElement("canvas");
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(s * 0.5, s * 0.5, s * 0.22, s * 0.5, s * 0.5, s * 0.50);
  grad.addColorStop(0.0, "rgba(28, 7, 13, 1.0)");
  grad.addColorStop(0.70, "rgba(16, 4, 8, 0.98)");
  grad.addColorStop(0.88, "rgba(38, 12, 18, 0.75)");
  grad.addColorStop(1.0, "rgba(38, 12, 18, 0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createUnicornHornTexture() {
  const s = 512;
  const canvas = document.createElement("canvas");
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext("2d");

  // Pearlescent soft pink-to-cream base gradient
  const bg = ctx.createLinearGradient(0, s, 0, 0);
  bg.addColorStop(0.0, "#e878b5");
  bg.addColorStop(0.35, "#f7a8d4");
  bg.addColorStop(0.7, "#ffd4ec");
  bg.addColorStop(1.0, "#fff0f8");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, s, s);

  // Diagonal glossy spiral candy/pearl bands
  for (let i = -4; i < 12; i++) {
    ctx.beginPath();
    ctx.moveTo(0, i * 64);
    ctx.lineTo(s, (i - 2.5) * 64);
    ctx.strokeStyle = "rgba(210, 68, 145, 0.34)";
    ctx.lineWidth = 18;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i * 64 + 14);
    ctx.lineTo(s, (i - 2.5) * 64 + 14);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.lineWidth = 8;
    ctx.stroke();
  }

  // Subtle pearlescent shimmer speckles
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * s;
    const y = Math.random() * s;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.22)" : "rgba(255,150,210,0.18)";
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

export function createFuzzyEyeRimTexture(baseHex = "#d38be2") {
  const s = 256;
  const canvas = document.createElement("canvas");
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext("2d");
  const cx = s / 2;
  const cy = s / 2;

  // Soft plush radial base
  const g = ctx.createRadialGradient(cx, cy, s * 0.24, cx, cy, s * 0.50);
  g.addColorStop(0.0, "rgba(0,0,0,0)");
  g.addColorStop(0.56, "rgba(0,0,0,0)");
  g.addColorStop(0.64, baseHex);
  g.addColorStop(0.84, baseHex);
  g.addColorStop(1.0, "rgba(211, 139, 226, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);

  // Soft velvety plush pile dots + subtle fuzzy halo (no spiky lines)
  for (let i = 0; i < 650; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = s * (0.33 + Math.random() * 0.12);
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255, 232, 255, 0.24)" : "rgba(148, 72, 168, 0.22)";
    ctx.beginPath();
    ctx.arc(px, py, 1.4 + Math.random() * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle stitched seam dashes around rim
  ctx.save();
  ctx.strokeStyle = "rgba(120, 52, 140, 0.55)";
  ctx.lineWidth = 2.2;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.41, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRottenToothTexture() {
  const s = 256;
  const canvas = document.createElement("canvas");
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext("2d");

  const g = ctx.createLinearGradient(0, 0, 0, s);
  g.addColorStop(0.0, "#755828");
  g.addColorStop(0.28, "#b69848");
  g.addColorStop(0.75, "#ccb874");
  g.addColorStop(1.0, "#9c8242");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);

  // Dark mottled stains & cavities
  for (let i = 0; i < 45; i++) {
    const x = Math.random() * s;
    const y = Math.random() * s;
    const r = 6 + Math.random() * 24;
    const rg = ctx.createRadialGradient(x, y, 1, x, y, r);
    rg.addColorStop(0, "rgba(48, 30, 10, 0.52)");
    rg.addColorStop(1, "rgba(48, 30, 10, 0)");
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWetTongueTexture() {
  const s = 256;
  const canvas = document.createElement("canvas");
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext("2d");

  const g = ctx.createLinearGradient(0, 0, 0, s);
  g.addColorStop(0.0, "#a8364e");
  g.addColorStop(0.35, "#e0627c");
  g.addColorStop(0.82, "#f07c94");
  g.addColorStop(1.0, "#d95b76");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);

  // Center tongue crease
  const crease = ctx.createLinearGradient(s * 0.44, 0, s * 0.56, 0);
  crease.addColorStop(0, "rgba(120, 28, 46, 0)");
  crease.addColorStop(0.5, "rgba(120, 28, 46, 0.42)");
  crease.addColorStop(1, "rgba(120, 28, 46, 0)");
  ctx.fillStyle = crease;
  ctx.fillRect(s * 0.44, 0, s * 0.12, s * 0.85);

  // Subtle taste-bud papillae micro-texture
  for (let i = 0; i < 1200; i++) {
    const x = Math.random() * s;
    const y = Math.random() * s;
    ctx.fillStyle = i % 3 === 0 ? "rgba(255, 210, 220, 0.18)" : "rgba(145, 38, 60, 0.14)";
    ctx.beginPath();
    ctx.arc(x, y, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
