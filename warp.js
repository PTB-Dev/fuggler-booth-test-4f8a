/**
 * WebGL Boxy Fuggler Face & Head Mesh Warper
 * + Clean Bilinear-Background Hair Inpainting (MediaPipe Hair Segmenter)
 * + Squared Plush Fur Silhouette & Fluffy Boxy Fur Dome Shader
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
uniform sampler2D uHairMask;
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

// Outside-silhouette hair erasing (bilinear room background)
uniform float uEraseHairOutside;
uniform vec4 uSkullDome; // (cx, cy, rx, ry) in stage UV
uniform vec3 uBgTL;
uniform vec3 uBgTR;
uniform vec3 uBgBL;
uniform vec3 uBgBR;

// Fur recolor & fluffy fur dome uniforms
uniform float uTintStrength;
uniform vec3 uTintColor;
uniform vec3 uSkinRef;
uniform float uFiberStrength;
uniform float uFiberScale;
uniform float uPatchy;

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

float furFibers(vec2 uv, float scale) {
  vec2 p = uv * vec2(uAspect, 1.0) * scale;
  float strandA = vnoise(vec2(p.x * 1.9, p.y * 0.42));
  float strandB = vnoise(vec2(p.x * 1.35 + p.y * 0.25, p.y * 0.55) + 17.3);
  float fineFluff = vnoise(p * 2.4 + 5.1);
  return (strandA * 0.48 + strandB * 0.34 + fineFluff * 0.18) - 0.5;
}

vec2 sampleFeatheredMask(vec2 uv) {
  float edgeJiggle = (vnoise(uv * vec2(uAspect, 1.0) * 72.0) - 0.5) * 0.011;
  vec2 muv = uv + vec2(edgeJiggle, edgeJiggle * 0.85);
  vec2 texel = vec2(0.013 / max(0.5, uAspect), 0.013);
  vec2 sum = texture2D(uMask, muv).rg * 0.24;
  sum += texture2D(uMask, muv + vec2( texel.x,  0.0)).rg * 0.12;
  sum += texture2D(uMask, muv + vec2(-texel.x,  0.0)).rg * 0.12;
  sum += texture2D(uMask, muv + vec2( 0.0,  texel.y)).rg * 0.12;
  sum += texture2D(uMask, muv + vec2( 0.0, -texel.y)).rg * 0.12;
  sum += texture2D(uMask, muv + vec2( texel.x,  texel.y)).rg * 0.07;
  sum += texture2D(uMask, muv + vec2(-texel.x,  texel.y)).rg * 0.07;
  sum += texture2D(uMask, muv + vec2( texel.x, -texel.y)).rg * 0.07;
  sum += texture2D(uMask, muv + vec2(-texel.x, -texel.y)).rg * 0.07;
  return sum;
}

// 5-tap smooth blur of MediaPipe Hair Segmenter confidence mask
float sampleHairProb(vec2 videoUv) {
  vec2 t = vec2(0.008, 0.008);
  float c = texture2D(uHairMask, videoUv).r * 0.40;
  c += texture2D(uHairMask, videoUv + vec2( t.x,  0.0)).r * 0.15;
  c += texture2D(uHairMask, videoUv + vec2(-t.x,  0.0)).r * 0.15;
  c += texture2D(uHairMask, videoUv + vec2( 0.0,  t.y)).r * 0.15;
  c += texture2D(uHairMask, videoUv + vec2( 0.0, -t.y)).r * 0.15;
  return c;
}

// Signed distance to a rounded box (negative inside, positive outside)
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
  // Smooth outer fade prevents ugly smearing of the room background
  float outerFade = smoothstep(1.92, 1.15, r);
  if (outerFade < 0.001) return vec2(0.0);

  // Inner-face protection keeps eyes, nose, and mouth crisp & crease-free
  float innerKeep = smoothstep(0.34, 0.76, r);
  float dlx = 0.0;
  float dly = 0.0;

  // 1. Overall tall-rectangle vs wide-squat-square proportion
  float aspectWin = smoothstep(0.30, 0.78, r) * outerFade;
  dlx -= lx * (boxWidth - 1.0) * 0.34 * aspectWin;
  dly -= ly * (boxHeight - 1.0) * 0.28 * aspectWin;

  // 2. Push the 4 diagonal corners outward (oval -> rounded rectangle / square!)
  float r2 = max(0.06, lx * lx + ly * ly);
  float diag = (4.0 * lx * lx * ly * ly) / (r2 * r2);
  float cornerRing = smoothstep(0.42, 0.84, r) * smoothstep(1.72, 1.06, r);
  float topMask = smoothstep(0.18, -0.32, ly);
  float botMask = smoothstep(-0.12, 0.38, ly);

  float sx = lx >= 0.0 ? 1.0 : -1.0;
  float sy = ly >= 0.0 ? 1.0 : -1.0;

  dlx -= sx * diag * cornerRing * (topMask * topCornerLift * 0.74 + botMask * jawSquare * 0.68) * 0.46;
  dly -= sy * diag * cornerRing * (topMask * topCornerLift * 0.68 + botMask * jawSquare * 0.28) * 0.40;

  // 3. Flatten the crown center (and optional center dip between corner ear-bumps!)
  float topCenter = exp(-lx * lx * 3.4) * smoothstep(0.08, -0.52, ly) * smoothstep(-1.78, -0.92, ly);
  dly -= topCenter * (crownFlat * 0.28 + crownDip * 0.34);

  // 4. Corner ear/horn bumps (Unicorn cat ears, Orange Button Munch corner bumps)
  if (earBumps > 0.01) {
    float ex = abs(lx) - 0.80;
    float ey = ly + 0.96;
    float bump = exp(-(ex * ex / 0.16 + ey * ey / 0.24));
    dly += bump * earBumps * 0.48;
    dlx -= sx * bump * earBumps * 0.22;
  }

  // 5. Straighten cheeks into vertical walls & widen lower jaw/neck into one Fuggler block
  float sideBand = smoothstep(0.52, 0.94, abs(lx)) * smoothstep(1.72, 1.12, abs(lx));
  float verticalSpan = smoothstep(-0.85, -0.35, ly) * smoothstep(1.65, 0.95, ly);
  float lowerBlock = smoothstep(0.18, 0.92, ly) * smoothstep(1.70, 1.08, ly);
  dlx -= sx * sideBand * verticalSpan * jawSquare * 0.20;
  dlx -= sx * sideBand * lowerBlock * neckBlock * 0.34;

  // 6. Gently flatten the pointed chin tip so bottom edge reads as a flat square jaw
  float chinCenter = exp(-lx * lx * 3.8) * smoothstep(0.56, 0.96, ly) * smoothstep(1.55, 1.06, ly);
  dly += chinCenter * jawSquare * 0.10;

  dlx *= boxStrength * innerKeep;
  dly *= boxStrength * innerKeep;

  // Clamp max local displacement to prevent folding artifacts
  dlx = clamp(dlx, -0.58, 0.58);
  dly = clamp(dly, -0.58, 0.58);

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

  float hairProb = 0.0;
  if (uEraseHairOutside > 0.5 || uTintStrength > 0.01) {
    hairProb = sampleHairProb(clampedVidUv);
  }

  // === CLEAN BACKGROUND INPAINTING FOR STRAY BRAIDS/HAIR OUTSIDE THE BOXY DOME ===
  if (uEraseHairOutside > 0.5 && uSkullDome.z > 0.01) {
    // Evaluate boxy silhouette distance around the upper head dome
    vec2 bp = vec2(
      (vUv.x - uSkullDome.x) / max(0.01, uSkullDome.z),
      (vUv.y - uSkullDome.y) / max(0.01, uSkullDome.w)
    );
    float boxDist = sdRoundedBox(bp, vec2(0.98, 0.96), 0.34);
    float outsideBox = smoothstep(-0.04, 0.14, boxDist);
    float aboveShoulders = smoothstep(uSkullDome.y + uSkullDome.w * 1.65, uSkullDome.y + uSkullDome.w * 0.72, vUv.y);

    float lumaPix = dot(orig, vec3(0.299, 0.587, 0.114));
    float refLuma = max(0.18, dot(uSkinRef, vec3(0.299, 0.587, 0.114)));
    float darkStray = smoothstep(refLuma * 0.68, refLuma * 0.24, lumaPix) * smoothstep(uSkullDome.y + uSkullDome.w * 0.25, uSkullDome.y - uSkullDome.w * 0.35, vUv.y);

    float eraseMask = clamp(max(smoothstep(0.08, 0.38, hairProb), darkStray * 0.85), 0.0, 1.0) * outsideBox * aboveShoulders;
    if (eraseMask > 0.005) {
      vec3 topBg = mix(uBgTL, uBgTR, clamp(vUv.x, 0.0, 1.0));
      vec3 botBg = mix(uBgBL, uBgBR, clamp(vUv.x, 0.0, 1.0));
      vec3 bgFill = mix(topBg, botBg, clamp(vUv.y, 0.0, 1.0));
      float subtleGrain = (vnoise(vUv * vec2(uAspect, 1.0) * 140.0) - 0.5) * 0.016;
      orig = mix(orig, clamp(bgFill + subtleGrain, 0.0, 1.0), eraseMask);
    }
  }

  // === SQUARED PLUSH FUR SHADER + FLUFFY BOXY FUR DOME ===
  if (uTintStrength > 0.01) {
    vec2 m = sampleFeatheredMask(vUv);
    float innerFace = smoothstep(0.04, 0.58, m.r);
    float outerSkin = smoothstep(0.03, 0.48, m.g);

    if (outerSkin > 0.005) {
      vec3 ycc = rgb2ycbcr(orig);
      vec3 refYcc = rgb2ycbcr(uSkinRef);

      float chromaDist = length(ycc.yz - refYcc.yz);
      float skinMatch = 1.0 - smoothstep(0.055, 0.145, chromaDist);
      float notTooDark = smoothstep(0.04, 0.20, ycc.x);
      float notGlare = 1.0 - smoothstep(0.88, 0.99, ycc.x);
      float skinProb = skinMatch * notTooDark * notGlare;

      // Upper boxy fur dome: hides hair/braids naturally with full plush fur!
      float aboveBrows = smoothstep(uSkullDome.y + uSkullDome.w * 0.42, uSkullDome.y - uSkullDome.w * 0.05, vUv.y);
      float furDomeBoost = clamp(max(smoothstep(0.06, 0.40, hairProb), 1.0 - skinProb), 0.0, 1.0) * aboveBrows * outerSkin;

      float mask = clamp(max(innerFace * (0.68 + 0.32 * skinProb), max(outerSkin * skinProb, furDomeBoost)), 0.0, 1.0);

      if (mask > 0.005) {
        float lum = ycc.x;
        // For hair pixels under the boxy fur dome, synthesize smooth 3D dome luminance so dark braids become fluffy plush!
        vec2 bp = vec2(
          (vUv.x - uSkullDome.x) / max(0.01, uSkullDome.z),
          (vUv.y - uSkullDome.y) / max(0.01, uSkullDome.w)
        );
        float domeShade = clamp(0.68 - 0.14 * bp.y - 0.18 * (bp.x * bp.x) - 0.10 * max(0.0, bp.y + 0.3), 0.32, 0.86);
        float effLum = mix(lum, domeShade, furDomeBoost * 0.88);
        float shapedLum = pow(clamp(effLum, 0.02, 1.0), 0.90);

        float fibers = furFibers(vUv, uFiberScale);
        float fineFibers = furFibers(vUv + vec2(0.013, 0.021), uFiberScale * 1.9);
        float microShade = 1.0 + (fibers * 0.72 + fineFibers * 0.28) * uFiberStrength * (1.0 + furDomeBoost * 0.55);

        vec3 furBase = uTintColor;
        if (uPatchy > 0.01) {
          float patchN = vnoise(vUv * vec2(uAspect, 1.0) * 6.5 + vec2(3.1, 7.4));
          float patchN2 = vnoise(vUv * vec2(uAspect, 1.0) * 14.0 + vec2(11.2, 2.8));
          float patchMask = smoothstep(0.36, 0.72, patchN * 0.72 + patchN2 * 0.28);
          vec3 lightPatch = mix(uTintColor, vec3(0.96, 0.92, 1.0), 0.46);
          furBase = mix(uTintColor, lightPatch, patchMask * uPatchy);
        }

        vec3 shadedFur = furBase * (0.14 + 0.96 * shapedLum) * microShade;

        float sheen = smoothstep(0.56, 0.94, effLum) * (0.10 + 0.12 * max(0.0, fibers));
        shadedFur = mix(shadedFur, mix(furBase, vec3(1.0), 0.55), sheen);

        vec3 warmFill = furBase * vec3(0.35, 0.30, 0.36) * (1.0 - effLum) * 0.16;
        shadedFur = clamp(shadedFur + warmFill, 0.0, 1.0);

        float edgeFuzzy = smoothstep(0.0, 0.45, mask) * (1.0 - smoothstep(0.55, 1.0, mask));
        float flyaway = (vnoise(vUv * vec2(uAspect, 1.0) * 95.0) - 0.5) * 0.34 * edgeFuzzy;
        float finalMix = clamp((mask + flyaway) * uTintStrength, 0.0, 1.0);

        orig = mix(orig, shadedFur, finalMix);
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
    this.uHairMask = gl.getUniformLocation(prog, "uHairMask");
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
      out[p + 1] = v;
      out[p + 2] = v;
      out[p + 3] = 255;
    }
    this.hairMaskCtx.putImageData(this.hairMaskImgData, 0, 0);
  }

  updateSceneAndSkinRef(videoEl, rawLandmarksList) {
    this.sampleFrameCount++;
    if (this.sampleFrameCount % 3 !== 1 && this.sampleFrameCount > 4) return;

    const sw = this.sampleCanvas.width;
    const sh = this.sampleCanvas.height;
    try {
      this.sampleCtx.drawImage(videoEl, 0, 0, sw, sh);
      const data = this.sampleCtx.getImageData(0, 0, sw, sh).data;

      // 1. Overall scene brightness & color temperature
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

      // 2. Sample 4 room background corners for smooth bilinear background inpainting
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

      // 3. Natural forehead/cheek skin tone reference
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

  // Exact CPU mirror of GLSL computeBoxOffset (inverse offset)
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

  // Squared boxy plush silhouette mask + fluffy boxy fur dome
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

    const box = (warpCfg && warpCfg.box) || {};
    const boxW = box.boxWidth ?? 1.08;
    const boxH = box.boxHeight ?? 1.02;
    const crownDip = box.crownDip ?? 0.06;
    const earBumps = box.earBumps ?? 0.0;
    const neckBlock = box.neckBlock ?? 0.34;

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
      const cy = (fTop.y + chin.y) * 0.5 - faceH * 0.06;
      const angle = Math.atan2(rEye.y - lEye.y, rEye.x - lEye.x);

      const halfW = faceW * 0.62 * Math.max(0.94, Math.min(1.24, boxW));
      const topH = faceH * 0.72 * Math.max(0.92, Math.min(1.16, boxH));
      const botH = faceH * 0.56;
      const cornerR = Math.min(halfW, topH) * 0.28;
      const dipY = topH * crownDip * 0.42;
      const earH = topH * earBumps * 0.40;

      const drawBoxySilhouette = (scaleX, scaleY) => {
        const hw = halfW * scaleX;
        const th = topH * scaleY;
        const bh = botH * scaleY;
        const cr = cornerR * Math.min(scaleX, scaleY);

        mctx.save();
        mctx.translate(cx, cy);
        mctx.rotate(angle);

        mctx.beginPath();
        // Start top-left rounded corner (raised if earBumps > 0)
        mctx.moveTo(-hw, -th + cr - earH * 0.35);
        mctx.quadraticCurveTo(-hw, -th - earH, -hw + cr * 1.15, -th - earH * 0.55);
        // Flat or dipped top crown edge across to top-right ear/corner
        mctx.quadraticCurveTo(0, -th + dipY, hw - cr * 1.15, -th - earH * 0.55);
        mctx.quadraticCurveTo(hw, -th - earH, hw, -th + cr - earH * 0.35);
        // Straight vertical right wall down to wide square jaw
        mctx.lineTo(hw * 1.03, bh - cr * 0.7);
        mctx.quadraticCurveTo(hw * 1.03, bh, hw - cr * 0.85, bh);
        // Flat wide square chin/jaw bottom
        mctx.lineTo(-hw + cr * 0.85, bh);
        mctx.quadraticCurveTo(-hw * 1.03, bh, -hw * 1.03, bh - cr * 0.7);
        // Straight vertical left wall back up
        mctx.closePath();
        mctx.fill();

        // Chunky Fuggler neck/shoulder block (no narrow neck!)
        if (scaleX > 0.98) {
          const neckW = hw * (0.86 + neckBlock * 0.25);
          const neckLen = faceH * 0.44;
          mctx.beginPath();
          mctx.rect(-neckW, bh - cr * 0.4, neckW * 2, neckLen);
          mctx.fill();
        }

        mctx.restore();
      };

      // Green channel: full outer boxy plush silhouette + fluffy fur dome + neck block
      mctx.fillStyle = "rgb(0, 255, 0)";
      drawBoxySilhouette(1.04, 1.04);

      // Red channel: inner boxy face core
      mctx.fillStyle = "rgb(255, 0, 0)";
      drawBoxySilhouette(0.95, 0.94);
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

      // Subtle character asymmetry + nose/jaw accents (boxy analytic warp drives the main silhouette!)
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

    // 1. Boxy analytic warp (negated inverse offset = forward displacement)
    if (this.lastBoxWarp) {
      const bo = this.computeBoxOffsetCPU(x, y, this.lastBoxWarp, aspect);
      ox -= bo.x;
      oy -= bo.y;
    }

    // 2. Fine radial controls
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

    const needHairMask = Boolean((baldOpts && baldOpts.enabled) || furOpts);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.hairMaskTex);
    if (needHairMask) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.hairMaskCanvas);
    }

    gl.uniform1i(this.uVideo, 0);
    gl.uniform1i(this.uMask, 1);
    gl.uniform1i(this.uHairMask, 2);
    gl.uniform4f(this.uCrop, crop.x, crop.y, crop.w, crop.h);
    gl.uniform1f(this.uMirror, mirror ? 1.0 : 0.0);
    gl.uniform1f(this.uAspect, aspect);

    // Analytic Boxy Head Warp uniforms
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

    const eraseOutside = (baldOpts && baldOpts.enabled) || Boolean(furOpts) ? 1.0 : 0.0;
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
