/**
 * WebGL Boxy Fuggler Face & Head Mesh Warper
 * + MediaPipe Multiclass Person/Hair/Skin/Clothes/Accessories Segmentation Clamping
 * + Directional Plush Toy Fur Shader (Anisotropic Strands, Fuzzy Flyaway Silhouette, Rim Light)
 * + Beard & Eyeglass Preservation
 */

const MAX_CONTROLS = 12;

const VERT_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  vUv.y = 1.0 - vUv.y;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision highp float;

uniform sampler2D uVideo;
uniform sampler2D uMask;
uniform sampler2D uSegMask; // R=hair, G=faceSkin+bodySkin, B=personHead (excludes bg/clothes/glasses)
uniform vec4 uCrop;
uniform float uMirror;
uniform float uAspect;
uniform int uCount;
uniform vec4 uPoints[${MAX_CONTROLS}];
uniform vec2 uDirs[${MAX_CONTROLS}];

// Analytic Boxy Fuggler Head Warp uniforms
uniform float uBoxEnabled;
uniform vec4 uBoxFrame;   // (cx, cy, cosA, sinA)
uniform vec4 uBoxRadii;   // (rx, ry, boxWidth, boxHeight)
uniform vec4 uBoxParamsA; // (boxStrength, crownFlat, crownDip, topCornerLift)
uniform vec4 uBoxParamsB; // (earBumps, jawSquare, neckBlock, 0.0)

// Outside-silhouette hair erasing (only for Bald mode)
uniform float uEraseHairOutside;
uniform vec4 uSkullDome; // (cx, cy, rx, ry) in stage UV
uniform vec3 uBgTL;
uniform vec3 uBgTR;
uniform vec3 uBgBL;
uniform vec3 uBgBR;

// Fur recolor & plush fiber uniforms
uniform float uTintStrength;
uniform vec3 uTintColor;
uniform vec3 uSkinRef;
uniform float uFiberStrength;
uniform float uFiberScale;
uniform float uPatchy;
uniform float uHasSegMask;

varying vec2 vUv;

vec3 rgb2ycbcr(vec3 c) {
  float y  =  0.299 * c.r + 0.587 * c.g + 0.114 * c.b;
  float cb = -0.168736 * c.r - 0.331264 * c.g + 0.5 * c.b + 0.5;
  float cr =  0.5 * c.r - 0.418688 * c.g - 0.081312 * c.b + 0.5;
  return vec3(y, cb, cr);
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

// Multi-scale directional plush fur strands flowing along (flowDir, perpDir)
vec2 plushFurStrands(vec2 uv, vec2 flowDir, float scale) {
  vec2 p = uv * vec2(uAspect, 1.0) * scale;
  vec2 perpDir = vec2(-flowDir.y, flowDir.x);

  float uCoord = dot(p, perpDir);
  float vCoord = dot(p, flowDir);

  // Subtle organic wave so strands look like soft plush tufts, not rigid stripes
  float wave = (vnoise(vec2(uCoord * 0.22, vCoord * 0.22)) - 0.5) * 1.4;

  // Layer 1: Coarse plush clumps/locks
  float clumps = vnoise(vec2((uCoord + wave) * 0.85, vCoord * 0.19));
  // Layer 2: Distinct directional medium fur hairs (5:1 aspect ratio)
  float medA = vnoise(vec2((uCoord + wave * 0.7) * 2.15, vCoord * 0.36) + vec2(13.7, 4.2));
  float medB = vnoise(vec2((uCoord - wave * 0.5) * 2.85 + vCoord * 0.18, vCoord * 0.48) + vec2(29.1, 11.4));
  // Layer 3: Fine velvety micro-fuzz & bright tip glints
  float fine = vnoise(vec2(uCoord * 5.2, vCoord * 0.95) + vec2(7.3, 19.8));

  float strand = (clumps * 0.30 + medA * 0.34 + medB * 0.22 + fine * 0.14) - 0.5;
  float tips = smoothstep(0.62, 0.94, medA * 0.55 + fine * 0.45);
  return vec2(strand, tips);
}

// Smooth 5-tap sample of multiclass segmentation mask (in video UV space)
vec3 sampleSeg(vec2 videoUv) {
  vec2 t = vec2(0.006, 0.006);
  vec3 c = texture2D(uSegMask, videoUv).rgb * 0.40;
  c += texture2D(uSegMask, clamp(videoUv + vec2( t.x,  0.0), 0.001, 0.999)).rgb * 0.15;
  c += texture2D(uSegMask, clamp(videoUv + vec2(-t.x,  0.0), 0.001, 0.999)).rgb * 0.15;
  c += texture2D(uSegMask, clamp(videoUv + vec2( 0.0,  t.y), 0.001, 0.999)).rgb * 0.15;
  c += texture2D(uSegMask, clamp(videoUv + vec2( 0.0, -t.y), 0.001, 0.999)).rgb * 0.15;
  return c;
}

vec2 sampleHeadRegion(vec2 uv) {
  vec2 texel = vec2(0.012 / max(0.5, uAspect), 0.012);
  vec2 sum = texture2D(uMask, uv).rg * 0.36;
  sum += texture2D(uMask, uv + vec2( texel.x,  0.0)).rg * 0.16;
  sum += texture2D(uMask, uv + vec2(-texel.x,  0.0)).rg * 0.16;
  sum += texture2D(uMask, uv + vec2( 0.0,  texel.y)).rg * 0.16;
  sum += texture2D(uMask, uv + vec2( 0.0, -texel.y)).rg * 0.16;
  return sum;
}

float sdRoundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

// Analytic inverse boxy Fuggler head warp
vec2 computeBoxOffset(vec2 uv) {
  if (uBoxEnabled < 0.5) return vec2(0.0);

  vec2 c = uBoxFrame.xy;
  float cosA = uBoxFrame.z;
  float sinA = uBoxFrame.w;
  float rx = max(0.04, uBoxRadii.x);
  float ry = max(0.04, uBoxRadii.y);
  float boxWidth = uBoxRadii.z;
  float boxHeight = uBoxRadii.w;

  float boxStrength = uBoxParamsA.x;
  float crownFlat = uBoxParamsA.y;
  float crownDip = uBoxParamsA.z;
  float topCornerLift = uBoxParamsA.w;

  float earBumps = uBoxParamsB.x;
  float jawSquare = uBoxParamsB.y;
  float neckBlock = uBoxParamsB.z;

  vec2 d = vec2((uv.x - c.x) * uAspect, uv.y - c.y);
  float lx = (d.x * cosA + d.y * sinA) / rx;
  float ly = (-d.x * sinA + d.y * cosA) / ry;

  float r = length(vec2(lx, ly));
  float outerFade = smoothstep(1.92, 1.15, r);
  if (outerFade < 0.001) return vec2(0.0);

  float innerKeep = smoothstep(0.34, 0.76, r);
  float dlx = 0.0;
  float dly = 0.0;

  // 1. Overall tall-rectangle vs wide-squat-square proportion
  float aspectWin = smoothstep(0.30, 0.78, r) * outerFade;
  dlx -= lx * (boxWidth - 1.0) * 0.34 * aspectWin;
  dly -= ly * (boxHeight - 1.0) * 0.28 * aspectWin;

  // 2. Push the 4 diagonal corners outward (oval -> rounded rectangle / square)
  float r2 = max(0.06, lx * lx + ly * ly);
  float diag = (4.0 * lx * lx * ly * ly) / (r2 * r2);
  float cornerRing = smoothstep(0.42, 0.84, r) * smoothstep(1.72, 1.06, r);
  float topMask = smoothstep(0.18, -0.32, ly);
  float botMask = smoothstep(-0.12, 0.38, ly);

  float sx = lx >= 0.0 ? 1.0 : -1.0;
  float sy = ly >= 0.0 ? 1.0 : -1.0;

  dlx -= sx * diag * cornerRing * (topMask * topCornerLift * 0.74 + botMask * jawSquare * 0.68) * 0.46;
  dly -= sy * diag * cornerRing * (topMask * topCornerLift * 0.68 + botMask * jawSquare * 0.28) * 0.40;

  // 3. Flatten the crown center (and optional center dip)
  float topCenter = exp(-lx * lx * 3.4) * smoothstep(0.08, -0.52, ly) * smoothstep(-1.78, -0.92, ly);
  dly -= topCenter * (crownFlat * 0.28 + crownDip * 0.34);

  // 4. Corner ear/horn bumps
  if (earBumps > 0.01) {
    float ex = abs(lx) - 0.80;
    float ey = ly + 0.96;
    float bump = exp(-(ex * ex / 0.16 + ey * ey / 0.24));
    dly += bump * earBumps * 0.48;
    dlx -= sx * bump * earBumps * 0.22;
  }

  // 5. Straighten cheeks into vertical walls & widen lower jaw/neck into one block
  float sideBand = smoothstep(0.52, 0.94, abs(lx)) * smoothstep(1.72, 1.12, abs(lx));
  float verticalSpan = smoothstep(-0.85, -0.35, ly) * smoothstep(1.65, 0.95, ly);
  float lowerBlock = smoothstep(0.18, 0.92, ly) * smoothstep(1.70, 1.08, ly);
  dlx -= sx * sideBand * verticalSpan * jawSquare * 0.20;
  dlx -= sx * sideBand * lowerBlock * neckBlock * 0.34;

  // 6. Gently flatten pointed chin tip
  float chinCenter = exp(-lx * lx * 3.8) * smoothstep(0.56, 0.96, ly) * smoothstep(1.55, 1.06, ly);
  dly += chinCenter * jawSquare * 0.10;

  dlx = clamp(dlx * boxStrength * innerKeep, -0.58, 0.58);
  dly = clamp(dly * boxStrength * innerKeep, -0.58, 0.58);

  vec2 dLocal = vec2(dlx * rx, dly * ry);
  vec2 dWorld = vec2(
    dLocal.x * cosA - dLocal.y * sinA,
    dLocal.x * sinA + dLocal.y * cosA
  );
  return vec2(dWorld.x / uAspect, dWorld.y);
}

void main() {
  vec2 uv = vUv;
  vec2 totalOffset = computeBoxOffset(uv);

  for (int i = 0; i < ${MAX_CONTROLS}; i++) {
    if (i >= uCount) break;
    vec2 center = uPoints[i].xy;
    float radius = uPoints[i].z;
    float strength = uPoints[i].w;
    vec2 dir = uDirs[i];

    vec2 delta = uv - center;
    vec2 aspectDelta = vec2(delta.x * uAspect, delta.y);
    float dist = length(aspectDelta);

    if (dist < radius && radius > 0.0001) {
      float t = dist / radius;
      float falloff = (1.0 - t * t);
      falloff = falloff * falloff;

      totalOffset -= delta * (strength * falloff);
      totalOffset -= dir * falloff;
    }
  }

  vec2 warpedStageUv = clamp(uv + totalOffset, 0.001, 0.999);

  float sx = uMirror > 0.5 ? (1.0 - warpedStageUv.x) : warpedStageUv.x;
  float sy = warpedStageUv.y;
  vec2 videoUv = vec2(
    uCrop.x + sx * uCrop.z,
    uCrop.y + sy * uCrop.w
  );
  vec2 clampedVidUv = clamp(videoUv, 0.001, 0.999);
  vec3 orig = texture2D(uVideo, clampedVidUv).rgb;

  vec3 seg = vec3(0.0);
  if (uHasSegMask > 0.5 && (uEraseHairOutside > 0.5 || uTintStrength > 0.01)) {
    seg = sampleSeg(clampedVidUv);
  }
  float hairProb = seg.r;
  float skinSegProb = seg.g;
  float personHead = seg.b;

  // === BALD-MODE ONLY: CLEAN BACKGROUND INPAINTING FOR STRAY HAIR OUTSIDE THE BOXY DOME ===
  if (uEraseHairOutside > 0.5 && uHasSegMask > 0.5 && uSkullDome.z > 0.01) {
    vec2 bp = vec2(
      (vUv.x - uSkullDome.x) / max(0.01, uSkullDome.z),
      (vUv.y - uSkullDome.y) / max(0.01, uSkullDome.w)
    );
    float boxDist = sdRoundedBox(bp, vec2(0.98, 0.96), 0.34);
    float outsideBox = smoothstep(-0.04, 0.14, boxDist);
    float aboveShoulders = smoothstep(uSkullDome.y + uSkullDome.w * 1.65, uSkullDome.y + uSkullDome.w * 0.72, vUv.y);

    // Strictly erase ONLY confident hair pixels (never wall/couch/background!)
    float eraseMask = smoothstep(0.32, 0.68, hairProb) * outsideBox * aboveShoulders;
    if (eraseMask > 0.005) {
      vec3 topBg = mix(uBgTL, uBgTR, clamp(vUv.x, 0.0, 1.0));
      vec3 botBg = mix(uBgBL, uBgBR, clamp(vUv.x, 0.0, 1.0));
      vec3 bgFill = mix(topBg, botBg, clamp(vUv.y, 0.0, 1.0));
      float subtleGrain = (vnoise(vUv * vec2(uAspect, 1.0) * 140.0) - 0.5) * 0.016;
      orig = mix(orig, clamp(bgFill + subtleGrain, 0.0, 1.0), eraseMask);
    }
  }

  // === PERSON-CLAMPED DIRECTIONAL PLUSH TOY FUR SHADER ===
  if (uTintStrength > 0.01 && uHasSegMask > 0.5) {
    vec2 headReg = sampleHeadRegion(vUv);
    float headMask = smoothstep(0.04, 0.45, headReg.g);

    if (headMask > 0.005) {
      // Compute head-local coords & directional fur flow (outward from nose + slightly downward)
      vec2 fc = uBoxFrame.xy;
      vec2 fDelta = vec2((vUv.x - fc.x) * uAspect, vUv.y - fc.y);
      float lx = (fDelta.x * uBoxFrame.z + fDelta.y * uBoxFrame.w) / max(0.05, uBoxRadii.x);
      float ly = (-fDelta.x * uBoxFrame.w + fDelta.y * uBoxFrame.z) / max(0.05, uBoxRadii.y);
      vec2 flowDir = normalize(vec2(fDelta.x * 0.85, fDelta.y * 0.42 + 0.16));

      // Fuzzy flyaway strands breaking ONLY the person's own silhouette edge!
      // Sample nearby personHead along the inward fur direction so strands peek 3-7px off the head edge,
      // while pixels out on the wall/couch remain STRICTLY 0.0!
      float ang = atan(fDelta.y, fDelta.x);
      float spikeNoise = vnoise(vec2(ang * 38.0, length(fDelta) * 18.0));
      float spikeLen = (0.003 + 0.008 * spikeNoise) * (1.0 - smoothstep(0.65, 0.95, personHead));
      vec2 inwardDir = normalize(fDelta + vec2(0.0001));
      vec2 flyStageOffset = vec2(inwardDir.x / uAspect, inwardDir.y) * spikeLen;
      vec2 flyVidOffset = vec2((uMirror > 0.5 ? -flyStageOffset.x : flyStageOffset.x) * uCrop.z, flyStageOffset.y * uCrop.w);
      vec3 segInward = texture2D(uSegMask, clamp(clampedVidUv - flyVidOffset, 0.001, 0.999)).rgb;

      float fuzzyPerson = max(personHead, segInward.b * smoothstep(0.32, 0.78, spikeNoise));
      // Hard clamp to person pixels: zero background/wall/couch/clothes tinting!
      float personClamped = smoothstep(0.18, 0.62, fuzzyPerson) * headMask;

      if (personClamped > 0.005) {
        vec3 ycc = rgb2ycbcr(orig);
        vec3 refYcc = rgb2ycbcr(uSkinRef);
        float lum = ycc.x;
        float refLum = max(0.22, refYcc.x);
        float chroma = length(ycc.yz - vec2(0.5));
        float chromaDist = length(ycc.yz - refYcc.yz);

        // 1. Protect eyeglasses frames & bright specular lens glare in eye band!
        float inEyeBand = smoothstep(0.24, 0.06, abs(ly + 0.15)) * smoothstep(1.15, 0.78, abs(lx));
        vec3 dR = texture2D(uVideo, clamp(clampedVidUv + vec2(0.004, 0.0), 0.001, 0.999)).rgb;
        vec3 dD = texture2D(uVideo, clamp(clampedVidUv + vec2(0.0, 0.004), 0.001, 0.999)).rgb;
        float edgeGrad = length(orig - dR) + length(orig - dD);
        float brightGlare = smoothstep(0.76, 0.93, lum) * smoothstep(0.035, 0.095, chromaDist);
        float rimFrame = smoothstep(0.18, 0.36, edgeGrad) * smoothstep(0.04, 0.11, chromaDist);
        float glassesProtect = clamp(max(brightGlare, rimFrame), 0.0, 1.0) * inEyeBand;

        // 2. Detect beard / facial hair in lower face (keep dark hair with subtle color tint!)
        float inBeardZone = smoothstep(0.08, 0.34, ly) * smoothstep(1.08, 0.65, abs(lx));
        float darkFacialHair = smoothstep(refLum * 0.68, refLum * 0.34, lum) * smoothstep(0.12, 0.02, chroma);
        float beardMask = clamp(max(smoothstep(0.22, 0.58, hairProb), darkFacialHair), 0.0, 1.0) * inBeardZone;

        // 3. Fur dome ONLY where hair class is confident AND inside the person mask (never on bald background!)
        float aboveBrows = smoothstep(0.02, -0.35, ly);
        float hairDome = smoothstep(0.42, 0.76, hairProb) * personClamped * aboveBrows;

        // Compute directional plush fur strands & specular tips
        vec2 furData = plushFurStrands(vUv, flowDir, uFiberScale * 0.85);
        float strand = furData.x; // [-0.5 .. +0.5]
        float tips = furData.y;   // [0 .. 1]

        // Preserve real face luminance & 3D shading contrast (or gentle 3D dome shading on thick dark hair)
        float domeLum = clamp(0.62 - 0.16 * ly - 0.18 * (lx * lx), 0.28, 0.82);
        float effLum = mix(lum, max(lum * 1.15, domeLum), hairDome * 0.78);
        float shapedLum = pow(clamp(effLum, 0.03, 1.0), 1.05);

        // Rich plush fur base (with optional patchy Unicorn variation)
        vec3 furBase = uTintColor;
        if (uPatchy > 0.01) {
          float patchN = vnoise(vUv * vec2(uAspect, 1.0) * 6.5 + vec2(3.1, 7.4));
          float patchN2 = vnoise(vUv * vec2(uAspect, 1.0) * 14.0 + vec2(11.2, 2.8));
          float patchMask = smoothstep(0.36, 0.72, patchN * 0.72 + patchN2 * 0.28);
          vec3 lightPatch = mix(uTintColor, vec3(0.96, 0.92, 1.0), 0.46);
          furBase = mix(uTintColor, lightPatch, patchMask * uPatchy);
        }

        // Strong tactile plush fiber contrast: dark roots -> bright sunlit fur tips!
        float fiberBoost = max(0.48, uFiberStrength * 2.35);
        float rootToTip = clamp(1.0 + strand * fiberBoost * 1.35, 0.56, 1.34);

        vec3 darkRoot = furBase * vec3(0.55, 0.50, 0.60);
        vec3 litPlush = mix(darkRoot, furBase * 1.12, smoothstep(-0.35, 0.35, strand));
        vec3 shadedFur = litPlush * (0.14 + 0.98 * shapedLum) * rootToTip;

        // Bright velvety plush tip highlights
        vec3 tipColor = mix(furBase, vec3(1.0), 0.52);
        shadedFur = mix(shadedFur, tipColor, tips * (0.14 + 0.16 * shapedLum));

        // Soft plush rim light around the outer person silhouette!
        float rimBand = smoothstep(0.94, 0.40, personHead) * smoothstep(0.10, 0.48, fuzzyPerson);
        vec3 rimColor = mix(furBase, vec3(1.0, 0.98, 1.0), 0.58);
        shadedFur = mix(shadedFur, rimColor, rimBand * 0.42);

        // Keep beards as dark natural hair with only a subtle plush color tint
        vec3 tintedBeard = mix(orig, orig * mix(vec3(0.85), furBase * 1.35, 0.32) + furBase * 0.05, 0.65);
        vec3 targetColor = mix(shadedFur, tintedBeard, beardMask * 0.88);

        // Final mix: strictly person-clamped, glasses untouched!
        float finalMix = clamp(personClamped * (1.0 - glassesProtect * 0.88) * uTintStrength, 0.0, 1.0);
        // Slightly gentler tint on beard so dark hair texture stays crisp
        finalMix = mix(finalMix, finalMix * 0.55, beardMask * 0.75);

        orig = mix(orig, clamp(targetColor, 0.0, 1.0), finalMix);
      }
    }
  }

  gl_FragColor = vec4(orig, 1.0);
}
`;

export class FaceWarper {
  constructor() {
    this.canvas = document.createElement("canvas");
    this.gl = this.canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: true
    });
    if (!this.gl) {
      throw new Error("WebGL is not supported on this browser.");
    }

    this.pointsBuf = new Float32Array(MAX_CONTROLS * 4);
    this.dirsBuf = new Float32Array(MAX_CONTROLS * 2);

    this.maskCanvas = document.createElement("canvas");
    this.maskCanvas.width = 256;
    this.maskCanvas.height = 256;
    this.maskCtx = this.maskCanvas.getContext("2d");

    this.hairMaskCanvas = document.createElement("canvas");
    this.hairMaskCanvas.width = 256;
    this.hairMaskCanvas.height = 256;
    this.hairMaskCtx = this.hairMaskCanvas.getContext("2d");
    this.hairMaskImgData = null;
    this.segMaskReady = false;

    this.sampleCanvas = document.createElement("canvas");
    this.sampleCanvas.width = 64;
    this.sampleCanvas.height = 64;
    this.sampleCtx = this.sampleCanvas.getContext("2d", { willReadFrequently: true });
    this.smoothedSkinRef = [0.72, 0.56, 0.48];
    this.smoothedBgTL = [0.78, 0.78, 0.78];
    this.smoothedBgTR = [0.78, 0.78, 0.78];
    this.smoothedBgBL = [0.74, 0.74, 0.74];
    this.smoothedBgBR = [0.74, 0.74, 0.74];
    this.sceneLighting = { brightness: 1.0, warmth: 0.0, r: 1.0, g: 1.0, b: 1.0 };
    this.sampleFrameCount = 0;

    this.lastBoxWarp = null;

    this.initGL();
  }

  initGL() {
    const gl = this.gl;
    const vs = this.compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = this.compile(gl.FRAGMENT_SHADER, FRAG_SRC);

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error("WebGL link error: " + gl.getProgramInfoLog(prog));
    }
    this.program = prog;

    const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);

    const aPos = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const makeTex = () => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return t;
    };

    this.tex = makeTex();
    this.maskTex = makeTex();
    this.hairMaskTex = makeTex();

    this.hairMaskCtx.fillStyle = "#000000";
    this.hairMaskCtx.fillRect(0, 0, 256, 256);
    gl.bindTexture(gl.TEXTURE_2D, this.hairMaskTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.hairMaskCanvas);

    this.uVideo = gl.getUniformLocation(prog, "uVideo");
    this.uMask = gl.getUniformLocation(prog, "uMask");
    this.uSegMask = gl.getUniformLocation(prog, "uSegMask");
    this.uCrop = gl.getUniformLocation(prog, "uCrop");
    this.uMirror = gl.getUniformLocation(prog, "uMirror");
    this.uAspect = gl.getUniformLocation(prog, "uAspect");
    this.uCount = gl.getUniformLocation(prog, "uCount");
    this.uPoints = gl.getUniformLocation(prog, "uPoints");
    this.uDirs = gl.getUniformLocation(prog, "uDirs");

    this.uBoxEnabled = gl.getUniformLocation(prog, "uBoxEnabled");
    this.uBoxFrame = gl.getUniformLocation(prog, "uBoxFrame");
    this.uBoxRadii = gl.getUniformLocation(prog, "uBoxRadii");
    this.uBoxParamsA = gl.getUniformLocation(prog, "uBoxParamsA");
    this.uBoxParamsB = gl.getUniformLocation(prog, "uBoxParamsB");

    this.uEraseHairOutside = gl.getUniformLocation(prog, "uEraseHairOutside");
    this.uSkullDome = gl.getUniformLocation(prog, "uSkullDome");
    this.uBgTL = gl.getUniformLocation(prog, "uBgTL");
    this.uBgTR = gl.getUniformLocation(prog, "uBgTR");
    this.uBgBL = gl.getUniformLocation(prog, "uBgBL");
    this.uBgBR = gl.getUniformLocation(prog, "uBgBR");

    this.uTintStrength = gl.getUniformLocation(prog, "uTintStrength");
    this.uTintColor = gl.getUniformLocation(prog, "uTintColor");
    this.uSkinRef = gl.getUniformLocation(prog, "uSkinRef");
    this.uFiberStrength = gl.getUniformLocation(prog, "uFiberStrength");
    this.uFiberScale = gl.getUniformLocation(prog, "uFiberScale");
    this.uPatchy = gl.getUniformLocation(prog, "uPatchy");
    this.uHasSegMask = gl.getUniformLocation(prog, "uHasSegMask");
  }

  compile(type, src) {
    const gl = this.gl;
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error("WebGL shader error: " + gl.getShaderInfoLog(shader));
    }
    return shader;
  }

  resize(width, height) {
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
      this.gl.viewport(0, 0, width, height);
    }
  }

  // Pack MediaPipe selfie_multiclass (0=bg, 1=hair, 2=body-skin, 3=face-skin, 4=clothes, 5=others/glasses)
  // into RGBA: R=hair, G=faceSkin+bodySkin, B=personHead (strictly excludes bg, clothes, accessories!)
  updateMulticlassMask(bg, hair, bodySkin, faceSkin, clothes, others, width, height) {
    if (!bg || !hair || !faceSkin || !width || !height) return;
    if (this.hairMaskCanvas.width !== width || this.hairMaskCanvas.height !== height) {
      this.hairMaskCanvas.width = width;
      this.hairMaskCanvas.height = height;
      this.hairMaskImgData = this.hairMaskCtx.createImageData(width, height);
    }
    if (!this.hairMaskImgData) {
      this.hairMaskImgData = this.hairMaskCtx.createImageData(width, height);
    }
    const out = this.hairMaskImgData.data;
    const len = width * height;
    for (let i = 0; i < len; i++) {
      const pBg = bg[i];
      const pHair = hair[i];
      const pBody = bodySkin[i];
      const pFace = faceSkin[i];
      const pClothes = clothes[i];
      const pOthers = others[i];

      const skin = Math.min(1.0, pFace + pBody * 0.80);
      const rawHead = Math.min(1.0, pHair + skin);
      // Strictly suppress background, clothes, and accessories (glasses)
      const nonHead = Math.min(1.0, pBg + pClothes + pOthers);
      const personHead = Math.max(0.0, Math.min(1.0, rawHead * (1.0 - nonHead * 0.98)));

      const p = i * 4;
      out[p] = Math.round(Math.max(0, Math.min(1, pHair)) * 255);
      out[p + 1] = Math.round(Math.max(0, Math.min(1, skin)) * 255);
      out[p + 2] = Math.round(personHead * 255);
      out[p + 3] = 255;
    }
    this.hairMaskCtx.putImageData(this.hairMaskImgData, 0, 0);
    this.segMaskReady = true;
  }

  // Fallback for 2-class hair segmenter
  updateHairMaskFromFloatArray(floatData, width, height) {
    if (!floatData || !width || !height) return;
    if (this.hairMaskCanvas.width !== width || this.hairMaskCanvas.height !== height) {
      this.hairMaskCanvas.width = width;
      this.hairMaskCanvas.height = height;
      this.hairMaskImgData = this.hairMaskCtx.createImageData(width, height);
    }
    if (!this.hairMaskImgData) {
      this.hairMaskImgData = this.hairMaskCtx.createImageData(width, height);
    }
    const out = this.hairMaskImgData.data;
    const len = width * height;
    for (let i = 0; i < len; i++) {
      const v = Math.max(0, Math.min(255, Math.round(floatData[i] * 255)));
      const p = i * 4;
      out[p] = v;
      out[p + 1] = 0;
      out[p + 2] = v;
      out[p + 3] = 255;
    }
    this.hairMaskCtx.putImageData(this.hairMaskImgData, 0, 0);
    this.segMaskReady = true;
  }

  updateSceneAndSkinRef(videoEl, rawLandmarksList) {
    this.sampleFrameCount++;
    if (this.sampleFrameCount % 3 !== 1 && this.sampleFrameCount > 4) return;

    const sw = this.sampleCanvas.width;
    const sh = this.sampleCanvas.height;
    try {
      this.sampleCtx.drawImage(videoEl, 0, 0, sw, sh);
      const data = this.sampleCtx.getImageData(0, 0, sw, sh).data;

      let tr = 0, tg = 0, tb = 0, tn = 0;
      for (let i = 0; i < data.length; i += 16) {
        tr += data[i];
        tg += data[i + 1];
        tb += data[i + 2];
        tn++;
      }
      if (tn > 0) {
        const mr = tr / tn / 255;
        const mg = tg / tn / 255;
        const mb = tb / tn / 255;
        const lum = 0.299 * mr + 0.587 * mg + 0.114 * mb;
        const brightness = Math.max(0.55, Math.min(1.55, lum / 0.45));
        const maxC = Math.max(0.01, Math.max(mr, mg, mb));
        const a = 0.18;
        this.sceneLighting.brightness = this.sceneLighting.brightness * (1 - a) + brightness * a;
        this.sceneLighting.r = this.sceneLighting.r * (1 - a) + (0.65 + 0.35 * (mr / maxC)) * a;
        this.sceneLighting.g = this.sceneLighting.g * (1 - a) + (0.65 + 0.35 * (mg / maxC)) * a;
        this.sceneLighting.b = this.sceneLighting.b * (1 - a) + (0.65 + 0.35 * (mb / maxC)) * a;
      }

      const sampleRegion = (x0, x1, y0, y1) => {
        let r = 0, g = 0, b = 0, n = 0;
        for (let y = y0; y < y1; y++) {
          for (let x = x0; x < x1; x++) {
            const off = (y * sw + x) * 4;
            r += data[off] / 255;
            g += data[off + 1] / 255;
            b += data[off + 2] / 255;
            n++;
          }
        }
        return n > 0 ? [r / n, g / n, b / n] : [0.76, 0.76, 0.76];
      };

      const tl = sampleRegion(1, 10, 1, 10);
      const trC = sampleRegion(sw - 10, sw - 1, 1, 10);
      const bl = sampleRegion(1, 10, Math.floor(sh * 0.45), Math.floor(sh * 0.62));
      const br = sampleRegion(sw - 10, sw - 1, Math.floor(sh * 0.45), Math.floor(sh * 0.62));

      const ba = this.sampleFrameCount <= 4 ? 0.65 : 0.16;
      const blend3 = (dst, src) => {
        dst[0] = dst[0] * (1 - ba) + src[0] * ba;
        dst[1] = dst[1] * (1 - ba) + src[1] * ba;
        dst[2] = dst[2] * (1 - ba) + src[2] * ba;
      };
      blend3(this.smoothedBgTL, tl);
      blend3(this.smoothedBgTR, trC);
      blend3(this.smoothedBgBL, bl);
      blend3(this.smoothedBgBR, br);

      if (rawLandmarksList && rawLandmarksList.length > 0) {
        const lm = rawLandmarksList[0];
        const idxs = [151, 10, 50, 280, 6];
        let rSum = 0, gSum = 0, bSum = 0, n = 0;
        for (const idx of idxs) {
          const p = lm[idx];
          if (!p) continue;
          const px = Math.max(0, Math.min(sw - 1, Math.round(p.x * sw)));
          const py = Math.max(0, Math.min(sh - 1, Math.round(p.y * sh)));
          const off = (py * sw + px) * 4;
          rSum += data[off] / 255;
          gSum += data[off + 1] / 255;
          bSum += data[off + 2] / 255;
          n++;
        }
        if (n > 0) {
          const alpha = this.sampleFrameCount <= 4 ? 0.65 : 0.22;
          this.smoothedSkinRef[0] = this.smoothedSkinRef[0] * (1 - alpha) + (rSum / n) * alpha;
          this.smoothedSkinRef[1] = this.smoothedSkinRef[1] * (1 - alpha) + (gSum / n) * alpha;
          this.smoothedSkinRef[2] = this.smoothedSkinRef[2] * (1 - alpha) + (bSum / n) * alpha;
        }
      }
    } catch {
      // Keep last valid sample
    }
  }

  getSceneLighting() {
    return this.sceneLighting;
  }

  computeBoxWarp(facesStageUV, warpCfg, aspect) {
    if (!facesStageUV || !facesStageUV.length || !warpCfg || !warpCfg.box) {
      return null;
    }
    const lm = facesStageUV[0];
    const b = warpCfg.box;

    const leftEye = lm[33];
    const rightEye = lm[263];
    const forehead = lm[10];
    const chin = lm[152];
    const leftSide = lm[234];
    const rightSide = lm[454];

    const dxEye = (rightEye.x - leftEye.x) * aspect;
    const dyEye = rightEye.y - leftEye.y;
    const angle = Math.atan2(dyEye, dxEye);
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    const faceW = Math.max(0.08, Math.hypot((rightSide.x - leftSide.x) * aspect, rightSide.y - leftSide.y));
    const faceH = Math.max(0.10, Math.hypot((chin.x - forehead.x) * aspect, chin.y - forehead.y));

    const cx = (forehead.x + chin.x) * 0.5;
    const cy = (forehead.y + chin.y) * 0.5 - faceH * 0.04;

    return {
      cx,
      cy,
      cosA,
      sinA,
      rx: faceW * 0.56,
      ry: faceH * 0.62,
      boxWidth: b.boxWidth ?? 1.08,
      boxHeight: b.boxHeight ?? 1.02,
      boxStrength: b.boxStrength ?? 0.85,
      crownFlat: b.crownFlat ?? 0.34,
      crownDip: b.crownDip ?? 0.06,
      topCornerLift: b.topCornerLift ?? 0.32,
      earBumps: b.earBumps ?? 0.0,
      jawSquare: b.jawSquare ?? 0.44,
      neckBlock: b.neckBlock ?? 0.32
    };
  }

  computeBoxOffsetCPU(x, y, bw, aspect) {
    if (!bw) return { x: 0, y: 0 };

    const smoothstep = (e0, e1, v) => {
      const t = Math.max(0, Math.min(1, (v - e0) / (e1 - e0)));
      return t * t * (3 - 2 * t);
    };

    const dx = (x - bw.cx) * aspect;
    const dy = y - bw.cy;
    const lx = (dx * bw.cosA + dy * bw.sinA) / bw.rx;
    const ly = (-dx * bw.sinA + dy * bw.cosA) / bw.ry;

    const r = Math.hypot(lx, ly);
    const outerFade = smoothstep(1.92, 1.15, r);
    if (outerFade < 0.001) return { x: 0, y: 0 };

    const innerKeep = smoothstep(0.34, 0.76, r);
    let dlx = 0;
    let dly = 0;

    const aspectWin = smoothstep(0.30, 0.78, r) * outerFade;
    dlx -= lx * (bw.boxWidth - 1.0) * 0.34 * aspectWin;
    dly -= ly * (bw.boxHeight - 1.0) * 0.28 * aspectWin;

    const r2 = Math.max(0.06, lx * lx + ly * ly);
    const diag = (4.0 * lx * lx * ly * ly) / (r2 * r2);
    const cornerRing = smoothstep(0.42, 0.84, r) * smoothstep(1.72, 1.06, r);
    const topMask = smoothstep(0.18, -0.32, ly);
    const botMask = smoothstep(-0.12, 0.38, ly);

    const sx = lx >= 0 ? 1 : -1;
    const sy = ly >= 0 ? 1 : -1;

    dlx -= sx * diag * cornerRing * (topMask * bw.topCornerLift * 0.74 + botMask * bw.jawSquare * 0.68) * 0.46;
    dly -= sy * diag * cornerRing * (topMask * bw.topCornerLift * 0.68 + botMask * bw.jawSquare * 0.28) * 0.40;

    const topCenter = Math.exp(-lx * lx * 3.4) * smoothstep(0.08, -0.52, ly) * smoothstep(-1.78, -0.92, ly);
    dly -= topCenter * (bw.crownFlat * 0.28 + bw.crownDip * 0.34);

    if (bw.earBumps > 0.01) {
      const ex = Math.abs(lx) - 0.80;
      const ey = ly + 0.96;
      const bump = Math.exp(-(ex * ex / 0.16 + ey * ey / 0.24));
      dly += bump * bw.earBumps * 0.48;
      dlx -= sx * bump * bw.earBumps * 0.22;
    }

    const sideBand = smoothstep(0.52, 0.94, Math.abs(lx)) * smoothstep(1.72, 1.12, Math.abs(lx));
    const verticalSpan = smoothstep(-0.85, -0.35, ly) * smoothstep(1.65, 0.95, ly);
    const lowerBlock = smoothstep(0.18, 0.92, ly) * smoothstep(1.70, 1.08, ly);
    dlx -= sx * sideBand * verticalSpan * bw.jawSquare * 0.20;
    dlx -= sx * sideBand * lowerBlock * bw.neckBlock * 0.34;

    const chinCenter = Math.exp(-lx * lx * 3.8) * smoothstep(0.56, 0.96, ly) * smoothstep(1.55, 1.06, ly);
    dly += chinCenter * bw.jawSquare * 0.10;

    dlx = Math.max(-0.58, Math.min(0.58, dlx * bw.boxStrength * innerKeep));
    dly = Math.max(-0.58, Math.min(0.58, dly * bw.boxStrength * innerKeep));

    const dLocalX = dlx * bw.rx;
    const dLocalY = dly * bw.ry;
    const dWorldX = dLocalX * bw.cosA - dLocalY * bw.sinA;
    const dWorldY = dLocalX * bw.sinA + dLocalY * bw.cosA;
    return { x: dWorldX / aspect, y: dWorldY };
  }

  computeSkullDome(facesStageUV, controls, aspect) {
    if (!facesStageUV || !facesStageUV.length) return [0, 0, 0, 0];
    const lm = facesStageUV[0];
    const fTop = this.mapPointForward(lm[10].x, lm[10].y, controls, aspect);
    const chin = this.mapPointForward(lm[152].x, lm[152].y, controls, aspect);
    const lTemple = this.mapPointForward(lm[54].x, lm[54].y, controls, aspect);
    const rTemple = this.mapPointForward(lm[284].x, lm[284].y, controls, aspect);

    const faceH = Math.max(0.12, Math.hypot(chin.x - fTop.x, chin.y - fTop.y));
    const templeW = Math.max(0.12, Math.hypot(rTemple.x - lTemple.x, rTemple.y - lTemple.y));

    const bw = this.lastBoxWarp;
    const wBoost = bw ? Math.max(0.95, bw.boxWidth) : 1.0;

    const domeCx = (lTemple.x + rTemple.x) * 0.5;
    const domeCy = fTop.y - faceH * 0.02;
    const domeRx = templeW * 0.60 * Math.min(1.10, wBoost);
    const domeRy = faceH * 0.34;
    return [domeCx, domeCy, domeRx, domeRy];
  }

  // Head + upper-neck region mask (intersected with MediaPipe personHead in shader so background is NEVER tinted!)
  updateSkinMask(facesStageUV, controls, aspect, warpCfg = null) {
    const mctx = this.maskCtx;
    const mw = this.maskCanvas.width;
    const mh = this.maskCanvas.height;

    mctx.globalCompositeOperation = "source-over";
    mctx.fillStyle = "#000000";
    mctx.fillRect(0, 0, mw, mh);

    if (!facesStageUV || !facesStageUV.length) return;

    const toMaskPt = (p) => {
      const w = this.mapPointForward(p.x, p.y, controls, aspect);
      return { x: w.x * mw, y: w.y * mh };
    };

    mctx.globalCompositeOperation = "lighter";

    for (const lm of facesStageUV) {
      const fTop = toMaskPt(lm[10]);
      const chin = toMaskPt(lm[152]);
      const lEye = toMaskPt(lm[33]);
      const rEye = toMaskPt(lm[263]);
      const leftSide = toMaskPt(lm[234]);
      const rightSide = toMaskPt(lm[454]);

      const faceH = Math.max(24, Math.hypot(chin.x - fTop.x, chin.y - fTop.y));
      const faceW = Math.max(24, Math.hypot(rightSide.x - leftSide.x, rightSide.y - leftSide.y));
      const cx = (fTop.x + chin.x) * 0.5;
      const cy = (fTop.y + chin.y) * 0.5 - faceH * 0.05;
      const angle = Math.atan2(rEye.y - lEye.y, rEye.x - lEye.x);

      // Generous head + upper-neck bounding region (clamped strictly to personHead in shader!)
      const halfW = faceW * 0.85;
      const topH = faceH * 0.92;
      const botH = faceH * 0.72;

      const rxE = halfW;
      const ryE = (topH + botH) * 0.5;
      mctx.save();
      mctx.translate(cx, cy - faceH * 0.06);
      mctx.rotate(angle);
      mctx.scale(1, ryE / Math.max(1, rxE));
      const grad = mctx.createRadialGradient(0, 0, rxE * 0.62, 0, 0, rxE);
      grad.addColorStop(0.0, "rgba(255, 255, 0, 1)");
      grad.addColorStop(0.75, "rgba(255, 255, 0, 0.92)");
      grad.addColorStop(1.0, "rgba(255, 255, 0, 0)");
      mctx.fillStyle = grad;
      mctx.beginPath();
      mctx.arc(0, 0, rxE, 0, Math.PI * 2);
      mctx.fill();
      mctx.restore();
    }

    mctx.globalCompositeOperation = "source-over";
  }

  buildControls(facesStageUV, warpCfg, aspect) {
    const controls = [];
    this.lastBoxWarp = this.computeBoxWarp(facesStageUV, warpCfg, aspect);

    if (!warpCfg || !facesStageUV.length) return controls;

    const maxPerFace = facesStageUV.length > 1 ? 6 : MAX_CONTROLS;

    for (const lm of facesStageUV) {
      if (controls.length >= MAX_CONTROLS) break;

      const leftEye = lm[33];
      const rightEye = lm[263];
      const noseTip = lm[1];
      const forehead = lm[10];
      const chin = lm[152];
      const leftCheek = lm[234];
      const rightCheek = lm[454];
      const leftJaw = lm[172];
      const rightJaw = lm[397];
      const leftTemple = lm[54];
      const rightTemple = lm[284];

      const dxEye = (rightEye.x - leftEye.x) * aspect;
      const dyEye = rightEye.y - leftEye.y;
      const faceW = Math.max(0.06, Math.hypot(dxEye, dyEye) * 2.1);

      const angle = Math.atan2(dyEye, dxEye);
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const rx = cosA / aspect;
      const ry = sinA;
      const ux = -sinA / aspect;
      const uy = cosA;

      const add = (cx, cy, radius, strength, dirX = 0, dirY = 0) => {
        if (controls.length < MAX_CONTROLS) {
          controls.push({ cx, cy, radius, strength, dirX, dirY });
        }
      };

      const skullR = faceW * 0.56;
      add(
        leftTemple.x - rx * faceW * 0.08 - ux * faceW * 0.14,
        leftTemple.y - ry * faceW * 0.08 - uy * faceW * 0.14,
        skullR,
        warpCfg.skullBulge + warpCfg.skullAsymmetry,
        -rx * faceW * 0.02,
        -ry * faceW * 0.02
      );
      add(
        rightTemple.x + rx * faceW * 0.08 - ux * faceW * 0.16,
        rightTemple.y + ry * faceW * 0.08 - uy * faceW * 0.16,
        skullR * 0.96,
        warpCfg.skullBulge - warpCfg.skullAsymmetry * 0.5,
        rx * faceW * 0.02,
        ry * faceW * 0.02
      );

      const cheekR = faceW * 0.38;
      add(
        leftCheek.x + rx * faceW * 0.05,
        leftCheek.y + ry * faceW * 0.05,
        cheekR,
        warpCfg.cheekPuff,
        -rx * faceW * 0.018,
        -ry * faceW * 0.018
      );
      add(
        rightCheek.x - rx * faceW * 0.05,
        rightCheek.y - ry * faceW * 0.05,
        cheekR,
        warpCfg.cheekPuff,
        rx * faceW * 0.018,
        ry * faceW * 0.018
      );

      const jawR = faceW * 0.38;
      add(
        leftJaw.x,
        leftJaw.y,
        jawR,
        warpCfg.jawWiden,
        -rx * faceW * 0.022,
        -ry * faceW * 0.022 + uy * faceW * 0.012
      );
      add(
        rightJaw.x,
        rightJaw.y,
        jawR,
        warpCfg.jawWiden,
        rx * faceW * 0.022,
        ry * faceW * 0.022 + uy * faceW * 0.012
      );

      if (maxPerFace > 6) {
        add(
          chin.x,
          chin.y,
          faceW * 0.32,
          warpCfg.chinDrop * 0.4,
          ux * faceW * warpCfg.chinDrop * 0.25,
          uy * faceW * warpCfg.chinDrop * 0.25
        );
        add(
          forehead.x - ux * faceW * 0.14,
          forehead.y - uy * faceW * 0.14,
          faceW * 0.48,
          warpCfg.foreheadSquash,
          ux * faceW * warpCfg.foreheadSquash * 0.18,
          uy * faceW * warpCfg.foreheadSquash * 0.18
        );
        add(noseTip.x, noseTip.y, faceW * 0.22, warpCfg.noseWiden, 0, 0);
      }
    }

    return controls;
  }

  mapPointForward(x, y, controls, aspect) {
    let ox = 0;
    let oy = 0;

    if (this.lastBoxWarp) {
      const bo = this.computeBoxOffsetCPU(x, y, this.lastBoxWarp, aspect);
      ox -= bo.x;
      oy -= bo.y;
    }

    for (let i = 0; i < controls.length; i++) {
      const c = controls[i];
      const dx = x - c.cx;
      const dy = y - c.cy;
      const dist = Math.hypot(dx * aspect, dy);
      if (dist < c.radius && c.radius > 0.0001) {
        const t = dist / c.radius;
        let f = 1 - t * t;
        f = f * f;
        ox += dx * (c.strength * f) + c.dirX * f;
        oy += dy * (c.strength * f) + c.dirY * f;
      }
    }
    return { x: x + ox, y: y + oy };
  }

  render(videoEl, crop, mirror, controls, furOpts = null, baldOpts = null) {
    const gl = this.gl;
    const aspect = this.canvas.width / Math.max(1, this.canvas.height);

    gl.useProgram(this.program);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, videoEl);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
    if (furOpts) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.maskCanvas);
    }

    const needSegMask = Boolean((baldOpts && baldOpts.enabled) || furOpts);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.hairMaskTex);
    if (needSegMask && this.segMaskReady) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.hairMaskCanvas);
    }

    gl.uniform1i(this.uVideo, 0);
    gl.uniform1i(this.uMask, 1);
    gl.uniform1i(this.uSegMask, 2);
    gl.uniform4f(this.uCrop, crop.x, crop.y, crop.w, crop.h);
    gl.uniform1f(this.uMirror, mirror ? 1.0 : 0.0);
    gl.uniform1f(this.uAspect, aspect);

    const bw = this.lastBoxWarp;
    if (bw) {
      gl.uniform1f(this.uBoxEnabled, 1.0);
      gl.uniform4f(this.uBoxFrame, bw.cx, bw.cy, bw.cosA, bw.sinA);
      gl.uniform4f(this.uBoxRadii, bw.rx, bw.ry, bw.boxWidth, bw.boxHeight);
      gl.uniform4f(this.uBoxParamsA, bw.boxStrength, bw.crownFlat, bw.crownDip, bw.topCornerLift);
      gl.uniform4f(this.uBoxParamsB, bw.earBumps, bw.jawSquare, bw.neckBlock, 0.0);
    } else {
      gl.uniform1f(this.uBoxEnabled, 0.0);
    }

    // Only erase stray outside hair in Bald mode (NEVER touch background in Fur mode!)
    const eraseOutside = baldOpts && baldOpts.enabled && !furOpts ? 1.0 : 0.0;
    const dome = baldOpts && baldOpts.dome ? baldOpts.dome : [0, 0, 0, 0];
    gl.uniform1f(this.uEraseHairOutside, eraseOutside);
    gl.uniform4f(this.uSkullDome, dome[0], dome[1], dome[2], dome[3]);
    gl.uniform3f(this.uBgTL, this.smoothedBgTL[0], this.smoothedBgTL[1], this.smoothedBgTL[2]);
    gl.uniform3f(this.uBgTR, this.smoothedBgTR[0], this.smoothedBgTR[1], this.smoothedBgTR[2]);
    gl.uniform3f(this.uBgBL, this.smoothedBgBL[0], this.smoothedBgBL[1], this.smoothedBgBL[2]);
    gl.uniform3f(this.uBgBR, this.smoothedBgBR[0], this.smoothedBgBR[1], this.smoothedBgBR[2]);

    const strength = furOpts ? furOpts.strength : 0.0;
    const rgb = furOpts ? furOpts.rgb : [1, 1, 1];
    const fiberStrength = furOpts ? furOpts.fiberStrength : 0.0;
    const fiberScale = furOpts ? furOpts.fiberScale : 160.0;
    const patchy = furOpts && furOpts.patchy ? furOpts.patchy : 0.0;

    gl.uniform1f(this.uTintStrength, strength);
    gl.uniform3f(this.uTintColor, rgb[0], rgb[1], rgb[2]);
    gl.uniform3f(this.uSkinRef, this.smoothedSkinRef[0], this.smoothedSkinRef[1], this.smoothedSkinRef[2]);
    gl.uniform1f(this.uFiberStrength, fiberStrength);
    gl.uniform1f(this.uFiberScale, fiberScale);
    gl.uniform1f(this.uPatchy, patchy);
    gl.uniform1f(this.uHasSegMask, this.segMaskReady ? 1.0 : 0.0);

    const count = Math.min(controls.length, MAX_CONTROLS);
    gl.uniform1i(this.uCount, count);

    this.pointsBuf.fill(0);
    this.dirsBuf.fill(0);
    for (let i = 0; i < count; i++) {
      const c = controls[i];
      this.pointsBuf[i * 4] = c.cx;
      this.pointsBuf[i * 4 + 1] = c.cy;
      this.pointsBuf[i * 4 + 2] = c.radius;
      this.pointsBuf[i * 4 + 3] = c.strength;
      this.dirsBuf[i * 2] = c.dirX;
      this.dirsBuf[i * 2 + 1] = c.dirY;
    }

    gl.uniform4fv(this.uPoints, this.pointsBuf);
    gl.uniform2fv(this.uDirs, this.dirsBuf);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
