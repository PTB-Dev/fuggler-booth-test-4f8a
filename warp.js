/**
 * WebGL Face & Head Mesh Warper + Realistic Plush Fur Fiber Shader
 * - Smooth radial + directional Gaussian warp anchored to MediaPipe Face Landmarker.
 * - 2-channel feathered face/ears/neck mask with YCbCr skin-likeness gating so hair,
 *   clothes, and background stay natural.
 * - Luminance-preserving color shift + multi-directional anisotropic fur fiber overlay
 *   with soft flyaway edge fuzz.
 * - Real-time scene brightness & color-temperature sampler for Three.js lighting match.
 */

const MAX_CONTROLS = 12;

const FACE_OVAL_IDX = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288,
  397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136,
  172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109
];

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
uniform vec4 uCrop;
uniform float uMirror;
uniform float uAspect;
uniform int uCount;
uniform vec4 uPoints[${MAX_CONTROLS}];
uniform vec2 uDirs[${MAX_CONTROLS}];

uniform float uTintStrength;
uniform vec3 uTintColor;
uniform vec3 uSkinRef;
uniform float uFiberStrength;
uniform float uFiberScale;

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

// Multi-directional plush fur strand pattern (feels like soft short plush fleece, not flat noise)
float furFibers(vec2 uv, float scale) {
  vec2 p = uv * vec2(uAspect, 1.0) * scale;
  // Slightly stretched along curved downward/outward fur grain
  float strandA = vnoise(vec2(p.x * 1.9, p.y * 0.42));
  float strandB = vnoise(vec2(p.x * 1.35 + p.y * 0.25, p.y * 0.55) + 17.3);
  float fineFluff = vnoise(p * 2.4 + 5.1);
  return (strandA * 0.48 + strandB * 0.34 + fineFluff * 0.18) - 0.5;
}

// 9-tap soft Gaussian blur + subtle flyaway edge perturbation on the face+ears+neck mask
vec2 sampleFeatheredMask(vec2 uv) {
  // Subtle organic fur-tuft edge perturbation so the border reads as soft plush, not a hard cutout
  float edgeJiggle = (vnoise(uv * vec2(uAspect, 1.0) * 68.0) - 0.5) * 0.009;
  vec2 muv = uv + vec2(edgeJiggle, edgeJiggle * 0.8);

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

void main() {
  vec2 uv = vUv;
  vec2 totalOffset = vec2(0.0);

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

  vec3 orig = texture2D(uVideo, clamp(videoUv, 0.001, 0.999)).rgb;

  if (uTintStrength > 0.005) {
    vec2 m = sampleFeatheredMask(vUv);
    float coreFace = m.r;
    float extZone = m.g;

    if (coreFace > 0.004 || extZone > 0.004) {
      vec3 pixYCC = rgb2ycbcr(orig);
      vec3 refYCC = rgb2ycbcr(uSkinRef);

      float chromaDist = length((pixYCC.yz - refYCC.yz) * vec2(1.15, 1.35));
      float lumaDiff = abs(pixYCC.x - refYCC.x);

      float coreSkin = smoothstep(0.19, 0.065, chromaDist) * smoothstep(0.50, 0.16, lumaDiff);
      float extSkin = smoothstep(0.135, 0.045, chromaDist) * smoothstep(0.46, 0.14, lumaDiff);

      // Protect dark hair/braids and very bright white shirt collars
      float notPureHair = smoothstep(0.055, 0.175, pixYCC.x);
      float maskAlpha = max(coreFace * mix(0.35, 1.0, coreSkin), extZone * extSkin) * notPureHair;
      maskAlpha = clamp(maskAlpha, 0.0, 1.0);

      // Luminance-preserving plush color transfer (preserves real nose/cheek/forehead lighting & texture!)
      float luma = pixYCC.x;
      float refLuma = max(0.18, refYCC.x);
      float relLuma = clamp(luma / refLuma, 0.10, 1.85);

      vec3 deepShadow = uTintColor * vec3(0.24, 0.20, 0.30);
      vec3 midColor = uTintColor;
      vec3 highlight = mix(uTintColor, vec3(1.0), 0.54);

      vec3 colored = relLuma < 1.0
        ? mix(deepShadow, midColor, pow(relLuma, 0.88))
        : mix(midColor, highlight, smoothstep(1.0, 1.72, relLuma));

      // Apply multi-directional plush fur fibers + soft velvety rim sheen
      if (uFiberStrength > 0.001) {
        float fibers = furFibers(warpedStageUv, uFiberScale);
        // Stronger fur texture near cheeks/edges, slightly subtler across center nose/eyes for recognizability
        float edgeBoost = mix(1.25, 0.85, coreFace);
        colored = clamp(colored * (1.0 + fibers * uFiberStrength * edgeBoost), 0.0, 1.0);
        // Soft fuzzy rim light along the outer feathered edge of the fur mask
        float rimMask = smoothstep(0.15, 0.55, maskAlpha) * (1.0 - smoothstep(0.55, 0.92, maskAlpha));
        colored = mix(colored, highlight, rimMask * 0.16);
      }

      orig = mix(orig, colored, maskAlpha * uTintStrength);
    }
  }

  gl_FragColor = vec4(orig, 1.0);
}
`;

function compileShader(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const err = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw new Error("Shader compile error: " + err);
  }
  return s;
}

export class FaceWarper {
  constructor() {
    this.canvas = document.createElement("canvas");
    const opts = { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" };
    this.gl = this.canvas.getContext("webgl", opts) || this.canvas.getContext("experimental-webgl", opts);
    if (!this.gl) {
      throw new Error("WebGL not supported in this browser");
    }

    const gl = this.gl;
    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error("Program link error: " + gl.getProgramInfoLog(prog));
    }
    this.program = prog;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    this.maskCanvas = document.createElement("canvas");
    this.maskCanvas.width = 160;
    this.maskCanvas.height = 320;
    this.maskCtx = this.maskCanvas.getContext("2d");

    this.maskTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.maskCanvas);

    // Tiny raw video sampler for natural skin RGB + scene lighting/color-temp
    this.sampleCanvas = document.createElement("canvas");
    this.sampleCanvas.width = 48;
    this.sampleCanvas.height = 48;
    this.sampleCtx = this.sampleCanvas.getContext("2d", { willReadFrequently: true });
    this.smoothedSkinRef = [0.62, 0.44, 0.36];
    this.sceneLighting = { brightness: 1.0, tint: [1.0, 0.98, 0.96] };
    this.sampleFrameCount = 0;

    this.uVideo = gl.getUniformLocation(prog, "uVideo");
    this.uMask = gl.getUniformLocation(prog, "uMask");
    this.uCrop = gl.getUniformLocation(prog, "uCrop");
    this.uMirror = gl.getUniformLocation(prog, "uMirror");
    this.uAspect = gl.getUniformLocation(prog, "uAspect");
    this.uCount = gl.getUniformLocation(prog, "uCount");
    this.uPoints = gl.getUniformLocation(prog, "uPoints");
    this.uDirs = gl.getUniformLocation(prog, "uDirs");
    this.uTintStrength = gl.getUniformLocation(prog, "uTintStrength");
    this.uTintColor = gl.getUniformLocation(prog, "uTintColor");
    this.uSkinRef = gl.getUniformLocation(prog, "uSkinRef");
    this.uFiberStrength = gl.getUniformLocation(prog, "uFiberStrength");
    this.uFiberScale = gl.getUniformLocation(prog, "uFiberScale");

    this.pointsBuf = new Float32Array(MAX_CONTROLS * 4);
    this.dirsBuf = new Float32Array(MAX_CONTROLS * 2);
  }

  resize(width, height) {
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
      this.gl.viewport(0, 0, width, height);

      const aspect = width / Math.max(1, height);
      const mh = 256;
      const mw = Math.max(96, Math.round(mh * aspect));
      this.maskCanvas.width = mw;
      this.maskCanvas.height = mh;
    }
  }

  /**
   * Sample both the kid's natural skin RGB and overall scene brightness + color temperature
   * directly from the raw camera video.
   */
  updateSceneAndSkinRef(videoEl, rawLandmarksList) {
    this.sampleFrameCount++;
    if (this.sampleFrameCount % 4 !== 1 && this.sampleFrameCount > 6) return;

    try {
      const sw = this.sampleCanvas.width;
      const sh = this.sampleCanvas.height;
      this.sampleCtx.drawImage(videoEl, 0, 0, sw, sh);
      const data = this.sampleCtx.getImageData(0, 0, sw, sh).data;

      // 1. Scene brightness & color temperature (average over frame)
      let sr = 0, sg = 0, sb = 0, count = 0;
      for (let i = 0; i < data.length; i += 16) {
        sr += data[i];
        sg += data[i + 1];
        sb += data[i + 2];
        count++;
      }
      if (count > 0) {
        const avgR = sr / (count * 255);
        const avgG = sg / (count * 255);
        const avgB = sb / (count * 255);
        const luma = 0.299 * avgR + 0.587 * avgG + 0.114 * avgB;
        const maxC = Math.max(0.15, avgR, avgG, avgB);
        // Gentle color temp tint (clamped so it looks natural, never neon)
        const tr = 0.72 + 0.28 * (avgR / maxC);
        const tg = 0.72 + 0.28 * (avgG / maxC);
        const tb = 0.72 + 0.28 * (avgB / maxC);
        const bNorm = Math.max(0.65, Math.min(1.45, luma / 0.48));
        const a = 0.25;
        this.sceneLighting.brightness = this.sceneLighting.brightness * (1 - a) + bNorm * a;
        this.sceneLighting.tint[0] = this.sceneLighting.tint[0] * (1 - a) + tr * a;
        this.sceneLighting.tint[1] = this.sceneLighting.tint[1] * (1 - a) + tg * a;
        this.sceneLighting.tint[2] = this.sceneLighting.tint[2] * (1 - a) + tb * a;
      }

      // 2. Natural skin tone reference at cheek/forehead landmarks
      if (rawLandmarksList && rawLandmarksList.length > 0) {
        const lm = rawLandmarksList[0];
        const idxs = [151, 50, 280, 6];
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

  updateSkinMask(facesStageUV, controls, aspect) {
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
      const rawOval = FACE_OVAL_IDX.map((i) => toMaskPt(lm[i]));
      const fTop = toMaskPt(lm[10]);
      const fBot = toMaskPt(lm[152]);
      const fMidY = (fTop.y + fBot.y) * 0.5;
      const fSpanH = Math.max(20, Math.hypot(fBot.x - fTop.x, fBot.y - fTop.y));
      const fUpX = (fTop.x - fBot.x) / fSpanH;
      const fUpY = (fTop.y - fBot.y) / fSpanH;
      // Extend upper forehead contour upward toward real hairline (YCbCr hair gate keeps braids natural!)
      const ovalPts = rawOval.map((pt) => {
        if (pt.y < fMidY) {
          const tUp = Math.max(0, Math.min(1, (fMidY - pt.y) / (fSpanH * 0.52)));
          const lift = tUp * tUp * fSpanH * 0.28;
          return { x: pt.x + fUpX * lift, y: pt.y + fUpY * lift };
        }
        return pt;
      });

      const forehead = toMaskPt(lm[10]);
      const chin = toMaskPt(lm[152]);
      const leftSide = toMaskPt(lm[234]);
      const rightSide = toMaskPt(lm[454]);
      const leftJaw = toMaskPt(lm[172]);
      const rightJaw = toMaskPt(lm[397]);

      const faceH = Math.max(20, Math.hypot(chin.x - forehead.x, chin.y - forehead.y));
      const faceW = Math.max(20, Math.hypot(rightSide.x - leftSide.x, rightSide.y - leftSide.y));
      const cx = (forehead.x + chin.x) * 0.5;
      const cy = (forehead.y + chin.y) * 0.5;

      const dxDown = (chin.x - forehead.x) / faceH;
      const dyDown = (chin.y - forehead.y) / faceH;

      // GREEN: Extended ears + visible neck + outer face oval
      mctx.fillStyle = "rgb(0, 255, 0)";
      const neckLen = faceH * 0.44;
      mctx.beginPath();
      mctx.moveTo(leftJaw.x, leftJaw.y);
      mctx.lineTo(rightJaw.x, rightJaw.y);
      mctx.lineTo(rightJaw.x + dxDown * neckLen, rightJaw.y + dyDown * neckLen);
      mctx.lineTo(leftJaw.x + dxDown * neckLen, leftJaw.y + dyDown * neckLen);
      mctx.closePath();
      mctx.fill();

      const earRx = faceW * 0.14;
      const earRy = faceH * 0.17;
      mctx.beginPath();
      mctx.ellipse(leftSide.x, leftSide.y + faceH * 0.03, earRx, earRy, 0, 0, Math.PI * 2);
      mctx.fill();
      mctx.beginPath();
      mctx.ellipse(rightSide.x, rightSide.y + faceH * 0.03, earRx, earRy, 0, 0, Math.PI * 2);
      mctx.fill();

      mctx.beginPath();
      ovalPts.forEach((pt, idx) => (idx === 0 ? mctx.moveTo(pt.x, pt.y) : mctx.lineTo(pt.x, pt.y)));
      mctx.closePath();
      mctx.fill();

      // RED: Core face oval (inset slightly at hairline)
      mctx.fillStyle = "rgb(255, 0, 0)";
      mctx.beginPath();
      ovalPts.forEach((pt, idx) => {
        const ix = cx + (pt.x - cx) * 0.96;
        const iy = cy + (pt.y - cy) * 0.95;
        if (idx === 0) mctx.moveTo(ix, iy);
        else mctx.lineTo(ix, iy);
      });
      mctx.closePath();
      mctx.fill();
    }

    mctx.globalCompositeOperation = "source-over";
  }

  buildControls(facesStageUV, warpCfg, aspect) {
    const controls = [];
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

      const skullR = faceW * 0.62;
      add(
        leftTemple.x - rx * faceW * 0.08 - ux * faceW * 0.14,
        leftTemple.y - ry * faceW * 0.08 - uy * faceW * 0.14,
        skullR,
        warpCfg.skullBulge + warpCfg.skullAsymmetry,
        -rx * faceW * 0.035,
        -ry * faceW * 0.035
      );
      add(
        rightTemple.x + rx * faceW * 0.08 - ux * faceW * 0.16,
        rightTemple.y + ry * faceW * 0.08 - uy * faceW * 0.16,
        skullR * 0.96,
        warpCfg.skullBulge - warpCfg.skullAsymmetry * 0.5,
        rx * faceW * 0.03,
        ry * faceW * 0.03
      );

      const cheekR = faceW * 0.42;
      add(
        leftCheek.x + rx * faceW * 0.06,
        leftCheek.y + ry * faceW * 0.06,
        cheekR,
        warpCfg.cheekPuff,
        -rx * faceW * 0.03,
        -ry * faceW * 0.03
      );
      add(
        rightCheek.x - rx * faceW * 0.06,
        rightCheek.y - ry * faceW * 0.06,
        cheekR,
        warpCfg.cheekPuff,
        rx * faceW * 0.03,
        ry * faceW * 0.03
      );

      const jawR = faceW * 0.40;
      add(
        leftJaw.x,
        leftJaw.y,
        jawR,
        warpCfg.jawWiden,
        -rx * faceW * 0.025,
        -ry * faceW * 0.025 + uy * faceW * 0.015
      );
      add(
        rightJaw.x,
        rightJaw.y,
        jawR,
        warpCfg.jawWiden,
        rx * faceW * 0.025,
        ry * faceW * 0.025 + uy * faceW * 0.015
      );

      if (maxPerFace > 6) {
        add(
          chin.x,
          chin.y,
          faceW * 0.36,
          warpCfg.chinDrop * 0.5,
          ux * faceW * warpCfg.chinDrop * 0.35,
          uy * faceW * warpCfg.chinDrop * 0.35
        );
        add(
          forehead.x - ux * faceW * 0.14,
          forehead.y - uy * faceW * 0.14,
          faceW * 0.55,
          warpCfg.foreheadSquash,
          ux * faceW * warpCfg.foreheadSquash * 0.25,
          uy * faceW * warpCfg.foreheadSquash * 0.25
        );
        add(noseTip.x, noseTip.y, faceW * 0.22, warpCfg.noseWiden, 0, 0);
      }
    }

    return controls;
  }

  mapPointForward(x, y, controls, aspect) {
    let ox = 0;
    let oy = 0;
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

  render(videoEl, crop, mirror, controls, furOpts = null) {
    const gl = this.gl;
    const aspect = this.canvas.width / Math.max(1, this.canvas.height);

    gl.useProgram(this.program);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, videoEl);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
    if (furOpts && furOpts.enabled) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.maskCanvas);
    }

    gl.uniform1i(this.uVideo, 0);
    gl.uniform1i(this.uMask, 1);
    gl.uniform4f(this.uCrop, crop.x, crop.y, crop.w, crop.h);
    gl.uniform1f(this.uMirror, mirror ? 1.0 : 0.0);
    gl.uniform1f(this.uAspect, aspect);

    const strength = furOpts && furOpts.enabled ? furOpts.strength : 0.0;
    const rgb = furOpts && furOpts.enabled ? furOpts.rgb : [1, 1, 1];
    const fiberStrength = furOpts && furOpts.enabled ? furOpts.fiberStrength : 0.0;
    const fiberScale = furOpts && furOpts.enabled ? furOpts.fiberScale : 160.0;

    gl.uniform1f(this.uTintStrength, strength);
    gl.uniform3f(this.uTintColor, rgb[0], rgb[1], rgb[2]);
    gl.uniform3f(this.uSkinRef, this.smoothedSkinRef[0], this.smoothedSkinRef[1], this.smoothedSkinRef[2]);
    gl.uniform1f(this.uFiberStrength, fiberStrength);
    gl.uniform1f(this.uFiberScale, fiberScale);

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
