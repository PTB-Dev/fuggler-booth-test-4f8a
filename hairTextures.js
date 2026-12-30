/**
 * Photorealistic Procedural Hair Piece Generators (7 distinct funny styles, NO afro/poof)
 * Rendered at high resolution (768x768) with hundreds/thousands of individually shaded,
 * overlapping curved strands, root shadows, specular sheen highlights, and wispy flyaways.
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

function drawStrand(ctx, x0, y0, cx, cy, x1, y1, color0, color1, color2, width, alpha = 0.9) {
  const grad = ctx.createLinearGradient(x0, y0, x1, y1);
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(0.16, color0);
  grad.addColorStop(0.50, color1);
  grad.addColorStop(0.86, color2);
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = grad;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.stroke();
  ctx.restore();
}

export function createHairPieceTexture(hairCfg) {
  const w = 768;
  const h = 768;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  const { type, color, highlight, rootColor, tieColor } = hairCfg;

  ctx.clearRect(0, 0, w, h);

  if (type === "mohawk") {
    const rand = mulberry32(101);
    // Soft buzzed root shadow down center crown
    const rootG = ctx.createRadialGradient(w * 0.5, h * 0.72, 6, w * 0.5, h * 0.72, w * 0.14);
    rootG.addColorStop(0, "rgba(12, 8, 14, 0.35)");
    rootG.addColorStop(1, "rgba(12, 8, 14, 0)");
    ctx.fillStyle = rootG;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.72, w * 0.14, h * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tall central ridge of dense layered punk spikes
    const spikes = [
      { ox: -0.05, tipX: -0.10, tipY: 0.14, spread: 0.06 },
      { ox: -0.02, tipX: -0.03, tipY: 0.06, spread: 0.065 },
      { ox:  0.00, tipX:  0.01, tipY: 0.03, spread: 0.07 },
      { ox:  0.03, tipX:  0.06, tipY: 0.08, spread: 0.06 },
      { ox:  0.06, tipX:  0.12, tipY: 0.17, spread: 0.055 }
    ];
    for (const sp of spikes) {
      for (let i = 0; i < 190; i++) {
        const t = (Math.random() - 0.5) * 2;
        const x0 = w * (0.5 + sp.ox + t * sp.spread);
        const y0 = h * (0.74 + (Math.random() - 0.5) * 0.08);
        const x1 = w * (0.5 + sp.tipX + (Math.random() - 0.5) * 0.045);
        const y1 = h * (sp.tipY + Math.random() * 0.12);
        const cx = (x0 + x1) * 0.5 + (Math.random() - 0.5) * 22;
        const cy = (y0 + y1) * 0.5;
        const isTipBright = Math.random() > 0.35;
        drawStrand(
          ctx, x0, y0, cx, cy, x1, y1,
          rootColor,
          color,
          isTipBright ? highlight : color,
          1.4 + Math.random() * 2.8,
          0.65 + Math.random() * 0.32
        );
      }
    }
    // Fine flyaways
    for (let i = 0; i < 90; i++) {
      const x0 = w * (0.44 + Math.random() * 0.12);
      const y0 = h * (0.65 + Math.random() * 0.12);
      const x1 = x0 + (Math.random() - 0.5) * 140;
      const y1 = h * (0.06 + Math.random() * 0.25);
      drawStrand(ctx, x0, y0, (x0 + x1) * 0.5, (y0 + y1) * 0.5 - 20, x1, y1, rootColor, highlight, highlight, 0.9, 0.45);
    }
  } else if (type === "rooster-crest") {
    const rand = mulberry32(202);
    // Sweeping arched feathered crest plumes sweeping up and slightly right
    for (let i = 0; i < 720; i++) {
      const t = (Math.random() - 0.5) * 2;
      const x0 = w * (0.48 + t * 0.18);
      const y0 = h * (0.72 + Math.abs(t) * 0.05 + (Math.random() - 0.5) * 0.05);
      const arcLen = h * (0.38 + (1 - Math.abs(t) * 0.5) * 0.28) * (0.75 + Math.random() * 0.35);
      const sweep = 0.28 + t * 0.38 + (Math.random() - 0.5) * 0.25;
      const x1 = x0 + Math.sin(sweep) * arcLen * 0.85;
      const y1 = y0 - Math.cos(sweep) * arcLen;
      const cx = x0 + Math.sin(sweep * 0.3) * arcLen * 0.45 + (Math.random() - 0.5) * 26;
      const cy = y0 - arcLen * 0.62;
      const useHi = Math.random() > 0.45;
      drawStrand(ctx, x0, y0, cx, cy, x1, y1, rootColor, useHi ? highlight : color, highlight, 1.3 + Math.random() * 2.9, 0.62 + Math.random() * 0.34);
    }
  } else if (type === "spiky-tuft") {
    const rand = mulberry32(303);
    const rootG = ctx.createRadialGradient(w * 0.5, h * 0.72, 6, w * 0.5, h * 0.72, w * 0.18);
    rootG.addColorStop(0, "rgba(10, 20, 40, 0.25)");
    rootG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rootG;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.72, w * 0.24, h * 0.10, 0, 0, Math.PI * 2);
    ctx.fill();

    // 7 jagged wild spikes fanning out radially
    const angles = [-1.05, -0.70, -0.35, 0.02, 0.36, 0.72, 1.05];
    for (const ang of angles) {
      const len = h * (0.38 + (1 - Math.abs(ang) * 0.42) * 0.20);
      for (let i = 0; i < 110; i++) {
        const bx = w * 0.5 + Math.sin(ang) * w * 0.14 + (Math.random() - 0.5) * 54;
        const by = h * 0.73 + (Math.random() - 0.5) * 24;
        const tipX = w * 0.5 + Math.sin(ang) * len + (Math.random() - 0.5) * 26;
        const tipY = h * 0.73 - Math.cos(ang) * len + (Math.random() - 0.5) * 26;
        const cx = (bx + tipX) * 0.5 + (Math.random() - 0.5) * 20;
        const cy = (by + tipY) * 0.5;
        drawStrand(ctx, bx, by, cx, cy, tipX, tipY, rootColor, color, Math.random() > 0.38 ? highlight : color, 1.2 + Math.random() * 2.5, 0.7 + Math.random() * 0.28);
      }
    }
  } else if (type === "pigtails") {
    const rand = mulberry32(404);
    // Draw left and right high bouncy pigtails cascading outward and down
    for (const side of [-1, 1]) {
      const knotX = w * (0.5 + side * 0.24);
      const knotY = h * 0.32;

      // Soft root sweep coming from temple to knot
      for (let i = 0; i < 90; i++) {
        const sx = w * (0.5 + side * (0.15 + Math.random() * 0.12));
        const sy = h * (0.42 + (Math.random() - 0.5) * 0.10);
        drawStrand(ctx, sx, sy, (sx + knotX) * 0.5, knotY - 12, knotX, knotY, rootColor, color, highlight, 1.6 + Math.random() * 2.2, 0.72);
      }

      // Cascading glossy wavy ponytail strands
      for (let i = 0; i < 360; i++) {
        const spread = (Math.random() - 0.5) * 0.85;
        const len = h * (0.34 + Math.random() * 0.24);
        const x0 = knotX + (Math.random() - 0.5) * 20;
        const y0 = knotY + (Math.random() - 0.5) * 18;
        const outX = knotX + side * (85 + Math.random() * 95) + spread * 45;
        const outY = knotY - 35 + Math.random() * 65;
        const x1 = knotX + side * (110 + Math.random() * 85) + spread * 65;
        const y1 = knotY + len;
        const useHi = Math.random() > 0.55;
        drawStrand(ctx, x0, y0, outX, outY, x1, y1, rootColor, useHi ? highlight : color, color, 1.4 + Math.random() * 2.8, 0.65 + Math.random() * 0.3);
      }

      // Glossy scrunchie / hair tie at the knot
      ctx.save();
      ctx.translate(knotX, knotY);
      ctx.rotate(side * 0.45);
      const scGrad = ctx.createRadialGradient(-6, -6, 4, 0, 0, 32);
      scGrad.addColorStop(0, "#FFFFFF");
      scGrad.addColorStop(0.28, tieColor || "#FF4D94");
      scGrad.addColorStop(0.85, "#8E1B4E");
      scGrad.addColorStop(1, "#3A081E");
      ctx.fillStyle = scGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (type === "comb-over") {
    const rand = mulberry32(505);
    // Ridiculous thin wispy comb-over sweeping from left temple across shiny bald crown to right temple!
    // Deliberately sparse so the gleaming bald scalp peeks through between strands!
    for (let i = 0; i < 145; i++) {
      const band = (Math.random() - 0.5) * 2; // -1..1 front-to-back across crown
      const x0 = w * (0.20 + Math.random() * 0.08);
      const y0 = h * (0.58 + band * 0.09);
      const x1 = w * (0.74 + Math.random() * 0.12);
      const y1 = h * (0.52 + band * 0.11 + Math.random() * 0.05);
      const cx = w * 0.48 + (Math.random() - 0.5) * 45;
      const cy = h * (0.34 + band * 0.09 + (Math.random() - 0.5) * 0.04);

      // Draw soft scalp cast shadow directly below each comb-over strand
      drawStrand(ctx, x0, y0 + 5, cx, cy + 6, x1, y1 + 5, "rgba(0,0,0,0.22)", "rgba(0,0,0,0.18)", "rgba(0,0,0,0)", 2.2, 0.5);
      // Actual oily-sheen combed strand
      drawStrand(ctx, x0, y0, cx, cy, x1, y1, rootColor, Math.random() > 0.4 ? highlight : color, color, 1.3 + Math.random() * 2.0, 0.72 + Math.random() * 0.25);
    }
  } else if (type === "clown-fringe") {
    const rand = mulberry32(606);
    // Two wild curly bunches bursting out above left & right ears, top of head stays completely bald!
    for (const side of [-1, 1]) {
      const cx0 = w * (0.5 + side * 0.29);
      const cy0 = h * 0.54;

      // Soft colored shadow mass behind curls
      const bg = ctx.createRadialGradient(cx0, cy0, 14, cx0, cy0, 130);
      bg.addColorStop(0, rootColor);
      bg.addColorStop(0.65, "rgba(180, 35, 12, 0.35)");
      bg.addColorStop(1, "rgba(180, 35, 12, 0)");
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(cx0, cy0, 130, 0, Math.PI * 2);
      ctx.fill();

      // Tight bouncy curly ringlets
      for (let i = 0; i < 165; i++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = Math.sqrt(Math.random()) * 105;
        const rx = cx0 + Math.cos(ang) * dist;
        const ry = cy0 + Math.sin(ang) * dist * 0.85;
        const curlR = 14 + Math.random() * 24;
        const startA = Math.random() * Math.PI * 2;
        const sweepA = Math.PI * (1.1 + Math.random() * 0.9);

        ctx.save();
        ctx.strokeStyle = Math.random() > 0.45 ? color : (Math.random() > 0.35 ? highlight : rootColor);
        ctx.globalAlpha = 0.55 + Math.random() * 0.4;
        ctx.lineWidth = 2.6 + Math.random() * 4.2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(rx, ry, curlR, startA, startA + sweepA);
        ctx.stroke();

        // Glossy rim highlight on outer curl
        ctx.strokeStyle = highlight;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(rx - 2, ry - 2, curlR * 0.92, startA + 0.2, startA + sweepA * 0.65);
        ctx.stroke();
        ctx.restore();
      }
    }
  } else if (type === "unicorn-ears") {
    // Two plump rounded fluffy lavender plush cat-like ears cleanly inside the portrait frame
    for (const side of [-1, 1]) {
      const baseX = w * (0.5 + side * 0.21);
      const baseY = h * 0.72;
      const tipX = w * (0.5 + side * 0.31);
      const tipY = h * 0.28;
      const innerX = w * (0.5 + side * 0.10);
      const innerY = h * 0.60;
      const outerX = w * (0.5 + side * 0.36);
      const outerY = h * 0.66;

      ctx.save();
      // Soft fuzzy outer glow/feathered base
      ctx.filter = "blur(6px)";
      ctx.beginPath();
      ctx.moveTo(innerX, innerY);
      ctx.quadraticCurveTo(w * (0.5 + side * 0.18), h * 0.26, tipX, tipY);
      ctx.quadraticCurveTo(w * (0.5 + side * 0.39), h * 0.34, outerX, outerY);
      ctx.quadraticCurveTo(baseX, h * 0.78, innerX, innerY);
      ctx.closePath();

      const earG = ctx.createRadialGradient(baseX, h * 0.50, 10, baseX, h * 0.50, w * 0.18);
      earG.addColorStop(0.0, highlight || "#ebd4ff");
      earG.addColorStop(0.60, color || "#c89af2");
      earG.addColorStop(1.0, rootColor || "#9a6bc7");
      ctx.fillStyle = earG;
      ctx.fill();
      ctx.filter = "none";

      // Soft lighter pinkish-lavender inner ear plush patch
      ctx.beginPath();
      ctx.moveTo(w * (0.5 + side * 0.16), h * 0.58);
      ctx.quadraticCurveTo(w * (0.5 + side * 0.23), h * 0.38, w * (0.5 + side * 0.29), h * 0.36);
      ctx.quadraticCurveTo(w * (0.5 + side * 0.33), h * 0.48, w * (0.5 + side * 0.30), h * 0.62);
      ctx.closePath();
      ctx.fillStyle = "rgba(248, 212, 244, 0.45)";
      ctx.fill();

      // Fine soft lavender plush fur tufts around ear edges
      for (let i = 0; i < 420; i++) {
        const u = Math.random();
        const v = Math.random();
        const px = innerX * (1 - u) * (1 - v) + tipX * u + outerX * (1 - u) * v;
        const py = innerY * (1 - u) * (1 - v) + tipY * u + outerY * (1 - u) * v;
        const outAngle = Math.atan2(py - baseY, px - baseX) + (Math.random() - 0.5) * 0.8;
        const len = 8 + Math.random() * 16;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(outAngle) * len, py + Math.sin(outAngle) * len);
        ctx.strokeStyle = Math.random() > 0.45 ? "rgba(244, 224, 255, 0.42)" : "rgba(155, 108, 204, 0.36)";
        ctx.lineWidth = 1.6 + Math.random() * 1.8;
        ctx.lineCap = "round";
        ctx.stroke();
      }
      ctx.restore();
    }
  } else if (type === "bowl-cut") {
    const rand = mulberry32(707);
    // Soft shadow under the heavy straight-across bangs onto the forehead
    const bangShad = ctx.createLinearGradient(0, h * 0.52, 0, h * 0.62);
    bangShad.addColorStop(0, "rgba(10, 6, 4, 0.55)");
    bangShad.addColorStop(1, "rgba(10, 6, 4, 0)");
    ctx.fillStyle = bangShad;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.56, w * 0.34, h * 0.06, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rounded mushroom / bowl cap base silhouette (soft-edged)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(w * 0.14, h * 0.66);
    ctx.quadraticCurveTo(w * 0.12, h * 0.16, w * 0.50, h * 0.14);
    ctx.quadraticCurveTo(w * 0.88, h * 0.16, w * 0.86, h * 0.66);
    ctx.quadraticCurveTo(w * 0.78, h * 0.64, w * 0.76, h * 0.55);
    ctx.quadraticCurveTo(w * 0.50, h * 0.53, w * 0.24, h * 0.55);
    ctx.quadraticCurveTo(w * 0.22, h * 0.64, w * 0.14, h * 0.66);
    ctx.closePath();
    const capGrad = ctx.createLinearGradient(0, h * 0.14, 0, h * 0.64);
    capGrad.addColorStop(0, rootColor);
    capGrad.addColorStop(0.42, color);
    capGrad.addColorStop(0.58, highlight); // realistic glossy hair sheen halo
    capGrad.addColorStop(0.78, color);
    capGrad.addColorStop(1, rootColor);
    ctx.fillStyle = capGrad;
    ctx.fill();
    ctx.restore();

    // Hundreds of glossy cascading wavy bowl-cut strands + straight-across bangs
    for (let i = 0; i < 650; i++) {
      const t = (Math.random() - 0.5) * 2; // -1..1 across dome
      const x0 = w * (0.5 + t * 0.08);
      const y0 = h * (0.17 + Math.random() * 0.05);
      const isSide = Math.abs(t) > 0.62;
      const x1 = w * (0.5 + t * 0.36) + (Math.random() - 0.5) * 14;
      const y1 = h * (isSide ? (0.62 + Math.random() * 0.08) : (0.53 + Math.abs(t) * 0.03 + (Math.random() - 0.5) * 0.03));
      const cx = w * (0.5 + t * 0.32) + Math.sin(t * 4) * 14;
      const cy = (y0 + y1) * 0.5;
      const bright = Math.random() > 0.52;
      drawStrand(ctx, x0, y0, cx, cy, x1, y1, rootColor, bright ? highlight : color, color, 1.4 + Math.random() * 2.4, 0.55 + Math.random() * 0.35);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
