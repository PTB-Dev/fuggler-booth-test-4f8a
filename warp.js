/**
 * WebGL Face & Head Mesh Warper
 * Smooth radial + directional Gaussian deformation of the live camera texture
 * anchored to MediaPipe Face Landmarker points.
 *
 * Works on iOS Safari (WebGL2 with WebGL1 fallback) and desktop browsers.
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
uniform vec4 uCrop;       // (cropX, cropY, cropW, cropH) in video UV
uniform float uMirror;    // 1.0 = mirror X, 0.0 = normal
uniform float uAspect;    // stageWidth / stageHeight
uniform int uCount;
uniform vec4 uPoints[${MAX_CONTROLS}]; // xy = center in stage UV, z = radius, w = radial strength (+bulge, -pinch)
uniform vec2 uDirs[${MAX_CONTROLS}];   // xy = directional push vector in stage UV

varying vec2 vUv;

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

      // Radial bulge (+) pulls sample inward toward center; pinch (-) pushes outward
      totalOffset -= delta * (strength * falloff);
      // Directional push shifts feature along dir (so we sample from uv - dir * falloff)
      totalOffset -= dir * falloff;
    }
  }

  vec2 warpedStageUv = clamp(uv + totalOffset, 0.001, 0.999);

  // Map stage UV -> video UV (with mirror + cover crop)
  float sx = uMirror > 0.5 ? (1.0 - warpedStageUv.x) : warpedStageUv.x;
  float sy = warpedStageUv.y;
  vec2 videoUv = vec2(
    uCrop.x + sx * uCrop.z,
    uCrop.y + sy * uCrop.w
  );

  gl_FragColor = texture2D(uVideo, clamp(videoUv, 0.001, 0.999));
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

    // Fullscreen quad
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    // Video texture
    this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    this.uVideo = gl.getUniformLocation(prog, "uVideo");
    this.uCrop = gl.getUniformLocation(prog, "uCrop");
    this.uMirror = gl.getUniformLocation(prog, "uMirror");
    this.uAspect = gl.getUniformLocation(prog, "uAspect");
    this.uCount = gl.getUniformLocation(prog, "uCount");
    this.uPoints = gl.getUniformLocation(prog, "uPoints");
    this.uDirs = gl.getUniformLocation(prog, "uDirs");

    this.pointsBuf = new Float32Array(MAX_CONTROLS * 4);
    this.dirsBuf = new Float32Array(MAX_CONTROLS * 2);
  }

  resize(width, height) {
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
      this.gl.viewport(0, 0, width, height);
    }
  }

  /**
   * Build warp control points from smoothed face landmarks (in stage UV 0..1)
   * and variant warp config.
   */
  buildControls(facesStageUV, warpCfg, aspect) {
    const controls = [];
    if (!warpCfg || !facesStageUV.length) return controls;

    // Support up to 2 faces (split budget if 2 faces present)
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

      // Face scale in aspect-normalized units
      const dxEye = (rightEye.x - leftEye.x) * aspect;
      const dyEye = rightEye.y - leftEye.y;
      const faceW = Math.max(0.06, Math.hypot(dxEye, dyEye) * 2.1);

      // Head orientation unit vectors (right & down in stage UV)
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

      // 1. Lumpy left & right skull/temple bulges (slightly asymmetric for plush Fuggler head)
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

      // 2. Puffed-out plush cheeks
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

      // 3. Wider, heavier jaw corners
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
        // 4. Slight chin drop for goofy wide mouth proportions
        add(
          chin.x,
          chin.y,
          faceW * 0.36,
          warpCfg.chinDrop * 0.5,
          ux * faceW * warpCfg.chinDrop * 0.35,
          uy * faceW * warpCfg.chinDrop * 0.35
        );

        // 5. Gentle forehead squash / crown lump
        add(
          forehead.x - ux * faceW * 0.14,
          forehead.y - uy * faceW * 0.14,
          faceW * 0.55,
          warpCfg.foreheadSquash,
          ux * faceW * warpCfg.foreheadSquash * 0.25,
          uy * faceW * warpCfg.foreheadSquash * 0.25
        );

        // 6. Subtle comedic nose widening (keeps kid recognizable!)
        add(
          noseTip.x,
          noseTip.y,
          faceW * 0.22,
          warpCfg.noseWiden,
          0,
          0
        );
      }
    }

    return controls;
  }

  /**
   * Forward-approximate where a stage UV point moves on screen after warp,
   * so 2D eye/mouth overlays stay locked to the warped face!
   */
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
        // Inverse of shader's backward lookup gives forward screen displacement
        ox += dx * (c.strength * f) + c.dirX * f;
        oy += dy * (c.strength * f) + c.dirY * f;
      }
    }
    return { x: x + ox, y: y + oy };
  }

  render(videoEl, crop, mirror, controls) {
    const gl = this.gl;
    const aspect = this.canvas.width / Math.max(1, this.canvas.height);

    gl.useProgram(this.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, videoEl);

    gl.uniform1i(this.uVideo, 0);
    gl.uniform4f(this.uCrop, crop.x, crop.y, crop.w, crop.h);
    gl.uniform1f(this.uMirror, mirror ? 1.0 : 0.0);
    gl.uniform1f(this.uAspect, aspect);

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
