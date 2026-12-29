/**
 * Procedural Fuggler-Style Face Feature Renderer (Canvas2D)
 * Draws mismatched glossy bulging eyes (with live blink & gaze tracking)
 * and a wide Fuggler mouth packed with realistic human-like flat teeth
 * (with live jaw-open tracking), all anchored to post-warp landmark positions.
 */

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function getBlendshape(blendshapes, name) {
  if (!blendshapes || !blendshapes.categories) return 0;
  for (let i = 0; i < blendshapes.categories.length; i++) {
    if (blendshapes.categories[i].categoryName === name) {
      return blendshapes.categories[i].score;
    }
  }
  return 0;
}

function sampleSkinRGB(ctx, x, y, w, h) {
  try {
    const px = clamp(Math.round(x), 1, w - 2);
    const py = clamp(Math.round(y), 1, h - 2);
    const d = ctx.getImageData(px, py, 1, 1).data;
    return [d[0], d[1], d[2]];
  } catch {
    return [165, 120, 98];
  }
}

function shadeRGB(rgb, factor, alpha = 1) {
  const r = clamp(Math.round(rgb[0] * factor), 0, 255);
  const g = clamp(Math.round(rgb[1] * factor), 0, 255);
  const b = clamp(Math.round(rgb[2] * factor), 0, 255);
  return alpha < 1 ? `rgba(${r}, ${g}, ${b}, ${alpha})` : `rgb(${r}, ${g}, ${b})`;
}

// Deterministic pseudo-random in [-1, 1] for stable tooth irregularities
function hash1(i, seed = 17) {
  const s = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
}

function drawFugglerEye(ctx, opts) {
  const {
    cx, cy, radiusX, radiusY, angle,
    blink, gazeX, gazeY, droop,
    cfg, skinRGB
  } = opts;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  // 1. Soft feathered eye socket shadow (fades completely to 0 inside ellipse, zero hard ring!)
  const sockR = Math.max(radiusX, radiusY) * 1.42;
  const sockGrad = ctx.createRadialGradient(0, radiusY * 0.06, radiusX * 0.55, 0, radiusY * 0.06, sockR);
  sockGrad.addColorStop(0, cfg.socketShadow);
  sockGrad.addColorStop(0.55, "rgba(35, 18, 28, 0.14)");
  sockGrad.addColorStop(1, "rgba(35, 18, 28, 0)");
  ctx.fillStyle = sockGrad;
  ctx.beginPath();
  ctx.arc(0, radiusY * 0.06, sockR, 0, Math.PI * 2);
  ctx.fill();

  // Clip to eyeball ellipse
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, radiusX, radiusY, 0, 0, Math.PI * 2);
  ctx.clip();

  // 2. Glossy 3D spherical sclera (off-white plastic doll eye)
  const scleraGrad = ctx.createRadialGradient(
    -radiusX * 0.22, -radiusY * 0.22, radiusX * 0.08,
    0, 0, Math.max(radiusX, radiusY) * 1.08
  );
  scleraGrad.addColorStop(0, "#FFFFFF");
  scleraGrad.addColorStop(0.55, cfg.scleraTint);
  scleraGrad.addColorStop(0.85, "#D6CBB8");
  scleraGrad.addColorStop(1, "#9B8C7E");
  ctx.fillStyle = scleraGrad;
  ctx.fillRect(-radiusX * 1.2, -radiusY * 1.2, radiusX * 2.4, radiusY * 2.4);

  // 3. Glossy plastic doll iris + dark pupil
  const irisR = Math.min(radiusX, radiusY) * 0.54;
  const ix = clamp(gazeX, -0.34, 0.34) * radiusX;
  const iy = clamp(gazeY, -0.26, 0.26) * radiusY;

  const irisGrad = ctx.createRadialGradient(
    ix - irisR * 0.16, iy - irisR * 0.16, irisR * 0.08,
    ix, iy, irisR
  );
  irisGrad.addColorStop(0, cfg.irisColor);
  irisGrad.addColorStop(0.72, cfg.irisColor);
  irisGrad.addColorStop(1, cfg.irisRingColor);
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(ix, iy, irisR, 0, Math.PI * 2);
  ctx.fill();

  // Subtle glossy inner ring around iris
  ctx.strokeStyle = "rgba(255, 240, 210, 0.18)";
  ctx.lineWidth = Math.max(1, irisR * 0.08);
  ctx.beginPath();
  ctx.arc(ix, iy, irisR * 0.74, 0, Math.PI * 2);
  ctx.stroke();

  // Deep black pupil
  const pupilR = irisR * cfg.pupilScale;
  ctx.fillStyle = "#080507";
  ctx.beginPath();
  ctx.arc(ix, iy, pupilR, 0, Math.PI * 2);
  ctx.fill();

  // 4. Crisp dual glossy plastic catchlights (shiny Fuggler dome eye)
  ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
  ctx.beginPath();
  ctx.ellipse(ix - irisR * 0.34, iy - irisR * 0.34, irisR * 0.23, irisR * 0.15, -0.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
  ctx.beginPath();
  ctx.arc(ix + irisR * 0.28, iy + irisR * 0.26, irisR * 0.095, 0, Math.PI * 2);
  ctx.fill();

  // 5. Heavy droopy UPPER eyelid (matches kid's real skin tone & closes on blink!)
  const effectiveDroop = clamp(droop + blink * (1.02 - droop), 0.06, 1.04);
  const upperEdgeY = -radiusY + effectiveDroop * (radiusY * 2.0);

  // Cast shadow below upper eyelid onto the eyeball
  const castGrad = ctx.createLinearGradient(0, upperEdgeY - radiusY * 0.05, 0, upperEdgeY + radiusY * 0.42);
  castGrad.addColorStop(0, "rgba(22, 10, 14, 0.45)");
  castGrad.addColorStop(1, "rgba(22, 10, 14, 0)");
  ctx.fillStyle = castGrad;
  ctx.fillRect(-radiusX * 1.2, upperEdgeY - radiusY * 0.05, radiusX * 2.4, radiusY * 0.5);

  const upperLidGrad = ctx.createLinearGradient(0, -radiusY * 1.15, 0, upperEdgeY);
  upperLidGrad.addColorStop(0, shadeRGB(skinRGB, 0.84));
  upperLidGrad.addColorStop(0.65, shadeRGB(skinRGB, 0.98));
  upperLidGrad.addColorStop(1, shadeRGB(skinRGB, 0.72));
  ctx.fillStyle = upperLidGrad;
  ctx.beginPath();
  ctx.moveTo(-radiusX * 1.25, -radiusY * 1.25);
  ctx.lineTo(radiusX * 1.25, -radiusY * 1.25);
  ctx.lineTo(radiusX * 1.25, upperEdgeY);
  ctx.quadraticCurveTo(0, upperEdgeY + radiusY * 0.14 * (1 - blink * 0.5), -radiusX * 1.25, upperEdgeY);
  ctx.closePath();
  ctx.fill();

  // Upper eyelid lash crease
  ctx.strokeStyle = "rgba(26, 12, 16, 0.72)";
  ctx.lineWidth = Math.max(1.5, radiusY * 0.075);
  ctx.beginPath();
  ctx.moveTo(-radiusX * 1.05, upperEdgeY);
  ctx.quadraticCurveTo(0, upperEdgeY + radiusY * 0.14 * (1 - blink * 0.5), radiusX * 1.05, upperEdgeY);
  ctx.stroke();

  // Subtle puffy LOWER eyelid rim
  const lowerEdgeY = radiusY - radiusY * 0.14 - blink * radiusY * 0.22;
  ctx.fillStyle = shadeRGB(skinRGB, 0.90);
  ctx.beginPath();
  ctx.moveTo(-radiusX * 1.2, radiusY * 1.25);
  ctx.lineTo(radiusX * 1.2, radiusY * 1.25);
  ctx.lineTo(radiusX * 1.2, lowerEdgeY);
  ctx.quadraticCurveTo(0, lowerEdgeY + radiusY * 0.06, -radiusX * 1.2, lowerEdgeY);
  ctx.closePath();
  ctx.fill();

  ctx.restore(); // end eyeball clip

  // Soft skin-matched rim around eyeball so it sits naturally in the face
  ctx.strokeStyle = shadeRGB(skinRGB, 0.65, 0.75);
  ctx.lineWidth = Math.max(1.5, radiusY * 0.06);
  ctx.beginPath();
  ctx.ellipse(0, 0, radiusX, radiusY, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawToothRow(ctx, opts) {
  const {
    count, totalWidth, rowY, toothHeight, isUpper,
    crookedness, baseColor, rootColor, gumColor
  } = opts;

  // Pinkish-mauve gumline band behind roots
  const gumH = toothHeight * 0.48;
  ctx.fillStyle = gumColor;
  ctx.fillRect(-totalWidth * 0.58, rowY - gumH * 0.5, totalWidth * 1.16, gumH);

  // Human-like tooth widths: center incisors widest, tapering gently toward sides
  const weights = [];
  let sumW = 0;
  for (let i = 0; i < count; i++) {
    const norm = Math.abs((i + 0.5) / count - 0.5) * 2;
    const baseW = 1.22 - norm * 0.36;
    const jitter = 1 + hash1(i, isUpper ? 11 : 29) * crookedness * 0.42;
    const w = baseW * jitter;
    weights.push(w);
    sumW += w;
  }

  let cursorX = -totalWidth * 0.5;
  for (let i = 0; i < count; i++) {
    const cellW = (weights[i] / sumW) * totalWidth;
    const norm = Math.abs((i + 0.5) / count - 0.5) * 2;
    const gap = cellW * (0.05 + Math.abs(hash1(i, isUpper ? 37 : 53)) * crookedness * 0.14);
    const tw = Math.max(2, cellW - gap);

    // Subtle organic height variation
    const archFactor = 1.0 - norm * norm * 0.20;
    const hJitter = 1 + hash1(i, isUpper ? 71 : 89) * crookedness * 0.32;
    const th = toothHeight * archFactor * hJitter;
    const tilt = hash1(i, isUpper ? 101 : 131) * crookedness * 0.20;

    const tx = cursorX + cellW * 0.5;
    const archCurveY = (isUpper ? -1 : 1) * norm * norm * toothHeight * 0.16;
    const ty = rowY + archCurveY;

    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(tilt);

    // Flat human-like tooth (rounded rectangle)
    const halfW = tw * 0.5;
    const r = Math.min(tw * 0.22, th * 0.22);
    const y0 = 0;
    const y1 = isUpper ? th : -th;
    const topY = Math.min(y0, y1);
    const botY = Math.max(y0, y1);

    ctx.beginPath();
    ctx.moveTo(-halfW + r, topY);
    ctx.lineTo(halfW - r, topY);
    ctx.quadraticCurveTo(halfW, topY, halfW, topY + r);
    ctx.lineTo(halfW, botY - r);
    ctx.quadraticCurveTo(halfW, botY, halfW - r, botY);
    ctx.lineTo(-halfW + r, botY);
    ctx.quadraticCurveTo(-halfW, botY, -halfW, botY - r);
    ctx.lineTo(-halfW, topY + r);
    ctx.quadraticCurveTo(-halfW, topY, -halfW + r, topY);
    ctx.closePath();

    // Vertical enamel gradient (warm ivory at gum root, glossy bright white at biting edge)
    const grad = ctx.createLinearGradient(0, y0, 0, y1);
    grad.addColorStop(0, rootColor);
    grad.addColorStop(0.32, baseColor);
    grad.addColorStop(0.86, "#FFFFFF");
    grad.addColorStop(1, "#EAE4D7");
    ctx.fillStyle = grad;
    ctx.fill();

    // 3D cylindrical enamel side shading
    const sideGrad = ctx.createLinearGradient(-halfW, 0, halfW, 0);
    sideGrad.addColorStop(0, "rgba(65, 44, 32, 0.24)");
    sideGrad.addColorStop(0.22, "rgba(255, 255, 255, 0)");
    sideGrad.addColorStop(0.78, "rgba(255, 255, 255, 0)");
    sideGrad.addColorStop(1, "rgba(65, 44, 32, 0.24)");
    ctx.fillStyle = sideGrad;
    ctx.fill();

    ctx.strokeStyle = "rgba(56, 34, 28, 0.34)";
    ctx.lineWidth = Math.max(0.7, tw * 0.045);
    ctx.stroke();

    // Glossy wet specular highlight
    ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
    const gleamY = isUpper ? th * 0.56 : -th * 0.56;
    ctx.beginPath();
    ctx.ellipse(-halfW * 0.20, gleamY, tw * 0.16, th * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    cursorX += cellW;
  }
}

function drawFugglerMouth(ctx, opts) {
  const {
    cx, cy, mouthWidth, openHeight, angle, smileCurve, jawOpen, cfg
  } = opts;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  const halfW = mouthWidth * 0.5;
  const halfH = Math.max(9, openHeight * 0.5);

  // Wide rounded Fuggler mouth silhouette
  const buildMouthPath = (inset = 0) => {
    const w = Math.max(4, halfW - inset);
    const h = Math.max(3, halfH - inset);
    const cornerLift = smileCurve * h * 0.32;
    ctx.beginPath();
    ctx.moveTo(-w, -cornerLift);
    ctx.bezierCurveTo(-w * 0.55, -h * 1.12, w * 0.55, -h * 1.12, w, -cornerLift);
    ctx.bezierCurveTo(w * 0.92, h * 0.95, w * 0.45, h * 1.15, 0, h * 1.08);
    ctx.bezierCurveTo(-w * 0.45, h * 1.15, -w * 0.92, h * 0.95, -w, -cornerLift);
    ctx.closePath();
  };

  // 1. Soft feathered outer lip shadow
  ctx.save();
  ctx.shadowColor = "rgba(28, 10, 14, 0.38)";
  ctx.shadowBlur = Math.max(5, mouthWidth * 0.06);
  buildMouthPath(-1.5);
  ctx.fillStyle = cfg.lipBorderColor;
  ctx.fill();
  ctx.restore();

  // 2. Clip to mouth cavity
  ctx.save();
  buildMouthPath(0);
  ctx.clip();

  // Deep velvety dark mouth cavity
  const cavGrad = ctx.createRadialGradient(0, 0, halfH * 0.1, 0, 0, halfW * 1.05);
  cavGrad.addColorStop(0, "#2D0E16");
  cavGrad.addColorStop(0.65, cfg.cavityColor);
  cavGrad.addColorStop(1, "#0D0306");
  ctx.fillStyle = cavGrad;
  ctx.fillRect(-halfW * 1.2, -halfH * 1.3, halfW * 2.4, halfH * 2.6);

  // Subtle tongue hint when mouth opens wide
  if (jawOpen > 0.22) {
    const tGrad = ctx.createRadialGradient(0, halfH * 0.55, halfH * 0.1, 0, halfH * 0.6, halfW * 0.55);
    tGrad.addColorStop(0, "rgba(175, 68, 86, 0.65)");
    tGrad.addColorStop(1, "rgba(120, 32, 48, 0)");
    ctx.fillStyle = tGrad;
    ctx.beginPath();
    ctx.ellipse(0, halfH * 0.62, halfW * 0.52, halfH * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. UPPER row of realistic flat human teeth (prominently hanging from upper gum!)
  const upperToothH = clamp(mouthWidth * 0.185, halfH * 0.62, halfH * 1.25);
  drawToothRow(ctx, {
    count: cfg.upperTeethCount,
    totalWidth: mouthWidth * 0.88,
    rowY: -halfH * 0.82,
    toothHeight: upperToothH,
    isUpper: true,
    crookedness: cfg.toothCrookedness,
    baseColor: cfg.toothBaseColor,
    rootColor: cfg.toothRootColor,
    gumColor: cfg.gumColor
  });

  // 4. LOWER row of realistic flat human teeth (peeks up & reveals fully on jawOpen!)
  const lowerVisibility = clamp((jawOpen - cfg.lowerTeethRevealAt) / 0.35 + 0.34, 0.28, 1.0);
  const lowerToothH = clamp(mouthWidth * 0.14, halfH * 0.40, halfH * 0.88) * lowerVisibility;
  drawToothRow(ctx, {
    count: cfg.lowerTeethCount,
    totalWidth: mouthWidth * 0.82,
    rowY: halfH * 0.88,
    toothHeight: lowerToothH,
    isUpper: false,
    crookedness: cfg.toothCrookedness * 1.1,
    baseColor: cfg.toothBaseColor,
    rootColor: cfg.toothRootColor,
    gumColor: cfg.gumColor
  });

  // Inner lip cast shadow along top & bottom of cavity for depth
  const topLipShadow = ctx.createLinearGradient(0, -halfH * 1.1, 0, -halfH * 0.32);
  topLipShadow.addColorStop(0, "rgba(18, 4, 8, 0.58)");
  topLipShadow.addColorStop(1, "rgba(18, 4, 8, 0)");
  ctx.fillStyle = topLipShadow;
  ctx.fillRect(-halfW * 1.2, -halfH * 1.2, halfW * 2.4, halfH * 0.9);

  const botLipShadow = ctx.createLinearGradient(0, halfH * 1.1, 0, halfH * 0.4);
  botLipShadow.addColorStop(0, "rgba(18, 4, 8, 0.50)");
  botLipShadow.addColorStop(1, "rgba(18, 4, 8, 0)");
  ctx.fillStyle = botLipShadow;
  ctx.fillRect(-halfW * 1.2, halfH * 0.35, halfW * 2.4, halfH * 0.85);

  ctx.restore(); // end mouth cavity clip

  // Soft plush mouth outline
  buildMouthPath(0);
  ctx.strokeStyle = cfg.lipBorderColor;
  ctx.lineWidth = Math.max(1.6, mouthWidth * 0.02);
  ctx.stroke();

  ctx.restore();
}

export function renderFugglerFeatures(ctx, stageW, stageH, faceDataList, variant, warper, controls) {
  const aspect = stageW / Math.max(1, stageH);

  const toScreen = (lm) => {
    const warped = warper.mapPointForward(lm.x, lm.y, controls, aspect);
    return { x: warped.x * stageW, y: warped.y * stageH };
  };

  for (const face of faceDataList) {
    const lm = face.landmarks;
    const bs = face.blendshapes;

    // Eye anchors
    const lOut = toScreen(lm[33]);
    const lIn = toScreen(lm[133]);
    const lTop = toScreen(lm[159]);
    const lBot = toScreen(lm[145]);

    const rIn = toScreen(lm[362]);
    const rOut = toScreen(lm[263]);
    const rTop = toScreen(lm[386]);
    const rBot = toScreen(lm[374]);

    const lCx = (lOut.x + lIn.x + lTop.x + lBot.x) * 0.25;
    const lCy = (lOut.y + lIn.y + lTop.y + lBot.y) * 0.25;
    const rCx = (rOut.x + rIn.x + rTop.x + rBot.x) * 0.25;
    const rCy = (rOut.y + rIn.y + rTop.y + rBot.y) * 0.25;

    // IMPORTANT: Always compute headAngle from screen-left eye to screen-right eye
    // so mirrored front-camera never flips the angle by 180 degrees!
    const leftScreenEye = lCx <= rCx ? { x: lCx, y: lCy } : { x: rCx, y: rCy };
    const rightScreenEye = lCx <= rCx ? { x: rCx, y: rCy } : { x: lCx, y: lCy };
    const headAngle = Math.atan2(rightScreenEye.y - leftScreenEye.y, rightScreenEye.x - leftScreenEye.x);

    const lEyeW = Math.hypot(lIn.x - lOut.x, lIn.y - lOut.y);
    const rEyeW = Math.hypot(rOut.x - rIn.x, rOut.y - rIn.y);
    const baseEyeR = Math.max(10, (lEyeW + rEyeW) * 0.26);

    // Sample kid's real skin color right above their brow so droopy lids match naturally
    const browSample = toScreen(lm[105]);
    const skinRGB = sampleSkinRGB(ctx, browSample.x, browSample.y, stageW, stageH);

    // Blendshapes
    const blinkL = bs.eyeBlinkLeft || 0;
    const blinkR = bs.eyeBlinkRight || 0;
    const lookX = ((bs.eyeLookOutLeft || 0) - (bs.eyeLookInLeft || 0)) * 0.5;
    const lookY = ((bs.eyeLookDownLeft || 0) - (bs.eyeLookUpLeft || 0)) * 0.5;

    const eCfg = variant.eyes;

    // Draw anatomical left eye (bigger mismatched eye)
    drawFugglerEye(ctx, {
      cx: lCx,
      cy: lCy,
      radiusX: baseEyeR * eCfg.leftScale * 1.12,
      radiusY: baseEyeR * eCfg.leftScale * 0.90,
      angle: headAngle,
      blink: blinkL,
      gazeX: lookX + eCfg.leftGazeBias.x,
      gazeY: lookY + eCfg.leftGazeBias.y,
      droop: eCfg.droopLeft,
      cfg: eCfg,
      skinRGB
    });

    // Draw anatomical right eye (smaller droopy mismatched eye)
    drawFugglerEye(ctx, {
      cx: rCx,
      cy: rCy,
      radiusX: baseEyeR * eCfg.rightScale * 1.12,
      radiusY: baseEyeR * eCfg.rightScale * 0.88,
      angle: headAngle,
      blink: blinkR,
      gazeX: lookX + eCfg.rightGazeBias.x,
      gazeY: lookY + eCfg.rightGazeBias.y,
      droop: eCfg.droopRight,
      cfg: eCfg,
      skinRGB
    });

    // Mouth anchors (61 & 291 mouth corners, 13 upper inner lip, 14 lower inner lip)
    const mA = toScreen(lm[61]);
    const mB = toScreen(lm[291]);
    const mLeft = mA.x <= mB.x ? mA : mB;
    const mRight = mA.x <= mB.x ? mB : mA;
    const mTop = toScreen(lm[13]);
    const mBot = toScreen(lm[14]);

    const mCx = (mLeft.x + mRight.x) * 0.5;
    const mCy = (mTop.y + mBot.y) * 0.5;
    const realMouthW = Math.max(24, Math.hypot(mRight.x - mLeft.x, mRight.y - mLeft.y));
    const mouthAngle = Math.atan2(mRight.y - mLeft.y, mRight.x - mLeft.x);

    const jawOpen = bs.jawOpen || 0;
    const smile = ((bs.mouthSmileLeft || 0) + (bs.mouthSmileRight || 0)) * 0.5;
    const mCfg = variant.mouth;

    const mouthW = realMouthW * mCfg.widthScale;
    const openRatio = mCfg.minOpenRatio + jawOpen * (mCfg.maxOpenRatio - mCfg.minOpenRatio);
    const openH = mouthW * openRatio;

    drawFugglerMouth(ctx, {
      cx: mCx,
      cy: mCy,
      mouthWidth: mouthW,
      openHeight: openH,
      angle: mouthAngle,
      smileCurve: 0.35 + smile * 0.85,
      jawOpen,
      cfg: mCfg
    });
  }
}

export function extractSmoothBlendshapes(rawBlendshapes, prev = {}) {
  const names = [
    "eyeBlinkLeft", "eyeBlinkRight",
    "eyeLookInLeft", "eyeLookOutLeft", "eyeLookUpLeft", "eyeLookDownLeft",
    "jawOpen", "mouthSmileLeft", "mouthSmileRight"
  ];
  const out = {};
  const alpha = 0.45;
  for (const name of names) {
    const val = getBlendshape(rawBlendshapes, name);
    out[name] = prev[name] !== undefined ? prev[name] * (1 - alpha) + val * alpha : val;
  }
  return out;
}
