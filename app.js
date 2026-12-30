/**
 * Monster Booth (Fuggler-Style 3D AR Face Filter)
 * - MediaPipe FaceLandmarker + ImageSegmenter (hair_segmenter for realistic bald scalp)
 * - WebGL Gaussian Face Warp + Bald Scalp Shader + Optional Plush Fur Shader
 * - Three.js 3D PBR Overlays (lit 3D glass doll eyes, 3D buttons, 3D glasses,
 *   8 distinct 3D teeth sets with soft-blended lips, 7 photoreal funny hair pieces)
 * - Clear "Fur Color" on/off toggle so every look works on natural skin OR colored plush fur
 */

import {
  FaceLandmarker,
  ImageSegmenter,
  FilesetResolver
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/vision_bundle.mjs";
import { VARIANTS } from "./variants.js";
import { FaceWarper } from "./warp.js";
import { ThreeFaceRenderer, extractSmoothBlendshapes } from "./threeRenderer.js";

const WASM_ROOT = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm";
const FACE_MODEL_URL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const SEG_MODEL_URL = "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite";

// DOM
const stage = document.getElementById("stage");
const ctx = stage.getContext("2d", { willReadFrequently: true });
const video = document.getElementById("cameraVideo");
const statusPill = document.getElementById("statusPill");
const furToggleBtn = document.getElementById("furToggleBtn");
const startOverlay = document.getElementById("startOverlay");
const startBtn = document.getElementById("startBtn");
const startError = document.getElementById("startError");
const shutterBtn = document.getElementById("shutterBtn");
const flipBtn = document.getElementById("flipBtn");
const compareBtn = document.getElementById("compareBtn");
const flashEl = document.getElementById("flashOverlay");
const variantBar = document.getElementById("variantBar");

// Preview modal DOM
const previewModal = document.getElementById("previewModal");
const previewImg = document.getElementById("previewImg");
const shareBtn = document.getElementById("shareBtn");
const downloadBtn = document.getElementById("downloadBtn");
const retakeBtn = document.getElementById("retakeBtn");

// State
let activeVariantIndex = 0;
let filterEnabled = true;
let furColorEnabled = Boolean(VARIANTS[0].defaultFurOn);
let facingMode = "user";
let stream = null;
let faceLandmarker = null;
let hairSegmenter = null;
let warper = null;
let threeRenderer = null;
let grainPattern = null;
let rafId = null;
let lastVideoTime = -1;
let lastHairSegTime = -1;
let smoothedFaces = [];
let rawLandmarksLatest = [];
let capturedBlob = null;
let capturedUrl = null;
let isStarting = false;

function buildGrainPattern() {
  const c = document.createElement("canvas");
  c.width = 96;
  c.height = 96;
  const gctx = c.getContext("2d");
  const img = gctx.createImageData(96, 96);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.floor(Math.random() * 255);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  gctx.putImageData(img, 0, 0);
  return ctx.createPattern(c, "repeat");
}

function setStatus(text, tone = "info") {
  statusPill.textContent = text;
  statusPill.dataset.tone = tone;
  statusPill.hidden = !text;
}

function updateFurToggleUI() {
  furToggleBtn.classList.toggle("is-on", furColorEnabled);
  furToggleBtn.querySelector(".fur-state").textContent = furColorEnabled ? "Fur: ON" : "Fur: OFF";
}

function updateVariantChipsUI() {
  for (let i = 0; i < variantBar.children.length; i++) {
    const el = variantBar.children[i];
    const isActive = i === activeVariantIndex;
    el.classList.toggle("active", isActive);
    if (isActive && el.scrollIntoView) {
      el.scrollIntoView({ behavior: "instant", inline: "center", block: "nearest" });
    }
  }
}

function selectVariantByIndex(idx) {
  if (idx < 0 || idx >= VARIANTS.length) return;
  activeVariantIndex = idx;
  furColorEnabled = Boolean(VARIANTS[idx].defaultFurOn);
  updateVariantChipsUI();
  updateFurToggleUI();
}

function buildVariantPicker() {
  if (VARIANTS.length <= 1) {
    variantBar.hidden = true;
    return;
  }
  variantBar.hidden = false;
  variantBar.innerHTML = "";
  VARIANTS.forEach((v, idx) => {
    const btn = document.createElement("button");
    btn.className = "variant-chip" + (idx === activeVariantIndex ? " active" : "");
    btn.type = "button";
    btn.style.setProperty("--chip-accent", v.badgeColor || "#FF6B35");

    const dot = document.createElement("span");
    dot.className = "chip-dot";
    dot.style.background = v.badgeColor || "#FF6B35";

    const label = document.createElement("span");
    label.textContent = v.name;

    btn.appendChild(dot);
    btn.appendChild(label);
    btn.addEventListener("click", () => selectVariantByIndex(idx));
    variantBar.appendChild(btn);
  });
}

function resizeStage() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(320, Math.round(window.innerWidth * dpr));
  const h = Math.max(320, Math.round(window.innerHeight * dpr));
  if (stage.width !== w || stage.height !== h) {
    stage.width = w;
    stage.height = h;
  }
  if (warper) warper.resize(w, h);
  if (threeRenderer) threeRenderer.resize(w, h);
}

function computeCoverCrop(videoW, videoH, stageW, stageH) {
  const vAspect = videoW / Math.max(1, videoH);
  const sAspect = stageW / Math.max(1, stageH);
  if (vAspect > sAspect) {
    const cropW = sAspect / vAspect;
    return { x: (1 - cropW) * 0.5, y: 0, w: cropW, h: 1 };
  } else {
    const cropH = vAspect / sAspect;
    return { x: 0, y: (1 - cropH) * 0.5, w: 1, h: cropH };
  }
}

function mapLandmarksToStage(rawLandmarks, crop, mirror) {
  return rawLandmarks.map((p) => {
    let sx = (p.x - crop.x) / crop.w;
    if (mirror) sx = 1 - sx;
    const sy = (p.y - crop.y) / crop.h;
    return { x: sx, y: sy, z: p.z || 0 };
  });
}

function smoothLandmarks(next, prev, alpha = 0.52) {
  if (!prev || prev.length !== next.length) return next;
  const out = new Array(next.length);
  for (let i = 0; i < next.length; i++) {
    out[i] = {
      x: prev[i].x * (1 - alpha) + next[i].x * alpha,
      y: prev[i].y * (1 - alpha) + next[i].y * alpha,
      z: prev[i].z * (1 - alpha) + next[i].z * alpha
    };
  }
  return out;
}

async function initTrackers() {
  if (faceLandmarker && hairSegmenter) return;
  setStatus("Loading face & hair trackers...", "loading");
  const filesetResolver = await FilesetResolver.forVisionTasks(WASM_ROOT);

  if (!faceLandmarker) {
    const faceOpts = {
      baseOptions: { modelAssetPath: FACE_MODEL_URL, delegate: "GPU" },
      runningMode: "VIDEO",
      numFaces: 2,
      outputFaceBlendshapes: true,
      outputFacialTransformationMatrixes: false,
      minFaceDetectionConfidence: 0.4,
      minFacePresenceConfidence: 0.4,
      minTrackingConfidence: 0.4
    };
    try {
      faceLandmarker = await FaceLandmarker.createFromOptions(filesetResolver, faceOpts);
    } catch {
      faceOpts.baseOptions.delegate = "CPU";
      faceLandmarker = await FaceLandmarker.createFromOptions(filesetResolver, faceOpts);
    }
  }

  if (!hairSegmenter) {
    const hairOpts = {
      baseOptions: { modelAssetPath: SEG_MODEL_URL, delegate: "GPU" },
      runningMode: "VIDEO",
      outputCategoryMask: false,
      outputConfidenceMasks: true
    };
    try {
      hairSegmenter = await ImageSegmenter.createFromOptions(filesetResolver, hairOpts);
    } catch {
      try {
        hairOpts.baseOptions.delegate = "CPU";
        hairSegmenter = await ImageSegmenter.createFromOptions(filesetResolver, hairOpts);
      } catch (err) {
        console.warn("Hair segmenter unavailable, falling back to skull dome only:", err);
      }
    }
  }
}

async function startCamera() {
  if (isStarting) return;
  isStarting = true;
  startError.hidden = true;

  try {
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      stream = null;
    }

    setStatus("Starting camera...", "loading");

    const constraints = {
      audio: false,
      video: {
        facingMode: { ideal: facingMode },
        width: { ideal: 1080 },
        height: { ideal: 1920 }
      }
    };

    try {
      stream = await navigator.mediaDevices.getUserMedia(constraints);
    } catch {
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: true });
    }

    video.srcObject = stream;
    video.setAttribute("playsinline", "true");
    video.muted = true;
    await video.play();

    if (!warper) warper = new FaceWarper();
    if (!threeRenderer) threeRenderer = new ThreeFaceRenderer();
    if (!grainPattern) grainPattern = buildGrainPattern();
    resizeStage();

    startOverlay.hidden = true;

    await initTrackers();
    setStatus("Pick a look!", "ready");
    setTimeout(() => {
      if (statusPill.textContent === "Pick a look!") {
        statusPill.hidden = true;
      }
    }, 2000);

    if (!rafId) {
      rafId = requestAnimationFrame(renderLoop);
    }
  } catch (err) {
    console.error("Camera start error:", err);
    startOverlay.hidden = false;
    startError.textContent = "Camera access needed: tap Start Camera and allow camera permission in Safari.";
    startError.hidden = false;
    setStatus("", "info");
  } finally {
    isStarting = false;
  }
}

function renderLoop() {
  rafId = requestAnimationFrame(renderLoop);

  if (!video || video.readyState < 2 || !warper || !threeRenderer) return;

  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return;

  const sw = stage.width;
  const sh = stage.height;
  const mirror = facingMode === "user";
  const crop = computeCoverCrop(vw, vh, sw, sh);
  const variant = VARIANTS[activeVariantIndex];
  const nowMs = performance.now();

  if (faceLandmarker && video.currentTime !== lastVideoTime) {
    lastVideoTime = video.currentTime;
    try {
      const results = faceLandmarker.detectForVideo(video, nowMs);
      const rawFaces = results.faceLandmarks || [];
      const rawBlend = results.faceBlendshapes || [];
      rawLandmarksLatest = rawFaces;

      if (rawFaces.length > 0) {
        smoothedFaces = rawFaces.map((rawLm, idx) => {
          const mapped = mapLandmarksToStage(rawLm, crop, mirror);
          const prev = smoothedFaces[idx];
          return {
            landmarks: smoothLandmarks(mapped, prev?.landmarks, 0.55),
            blendshapes: extractSmoothBlendshapes(rawBlend[idx], prev?.blendshapes)
          };
        });
      } else {
        smoothedFaces = [];
      }
    } catch (err) {
      console.warn("Face tracking frame skipped:", err);
    }
  }

  // Run MediaPipe hair segmentation when Bald is active (throttled ~15fps for silky mobile performance)
  if (filterEnabled && (variant.bald || furColorEnabled) && hairSegmenter && nowMs - lastHairSegTime > 65) {
    lastHairSegTime = nowMs;
    try {
      hairSegmenter.segmentForVideo(video, nowMs, (segRes) => {
        if (segRes.confidenceMasks && segRes.confidenceMasks.length >= 6) {
          const m = segRes.confidenceMasks;
          const w = m[0].width;
          const h = m[0].height;
          warper.updateMulticlassMask(
            m[0].getAsFloat32Array(),
            m[1].getAsFloat32Array(),
            m[2].getAsFloat32Array(),
            m[3].getAsFloat32Array(),
            m[4].getAsFloat32Array(),
            m[5].getAsFloat32Array(),
            w,
            h
          );
        } else if (segRes.confidenceMasks && segRes.confidenceMasks.length >= 2) {
          const hairMask = segRes.confidenceMasks[1];
          warper.updateHairMaskFromFloatArray(hairMask.getAsFloat32Array(), hairMask.width, hairMask.height);
        }
        segRes.close();
      });
    } catch (err) {
      console.warn("Hair segmentation frame skipped:", err);
    }
  }

  const aspect = sw / Math.max(1, sh);
  const hasFaces = filterEnabled && smoothedFaces.length > 0;
  const faceLandmarksList = hasFaces ? smoothedFaces.map((f) => f.landmarks) : [];
  const controls = hasFaces ? warper.buildControls(faceLandmarksList, variant.warp, aspect) : [];

  warper.updateSceneAndSkinRef(video, rawLandmarksLatest);

  const furOpts = hasFaces && furColorEnabled && variant.fur ? variant.fur : null;
  if (furOpts) {
    warper.updateSkinMask(faceLandmarksList, controls, aspect, variant.warp);
  }

  const needDome = hasFaces && (variant.bald || Boolean(furOpts));
  const baldOpts = needDome
    ? { enabled: Boolean(variant.bald), dome: warper.computeSkullDome(faceLandmarksList, controls, aspect) }
    : null;

  // 1. Render warped + optional bald scalp + optional plush fur via WebGL
  warper.render(video, crop, mirror, controls, furOpts, baldOpts);

  // 2. Blit onto 2D stage canvas
  ctx.drawImage(warper.canvas, 0, 0, sw, sh);

  // 3. Render Three.js 3D PBR overlays (eyes, buttons, glasses, teeth, gums, hair pieces)
  if (hasFaces) {
    threeRenderer.render(
      ctx,
      sw,
      sh,
      smoothedFaces,
      variant,
      warper,
      controls,
      warper.getSceneLighting(),
      Boolean(furOpts)
    );

    ctx.save();
    try {
      ctx.filter = "blur(0.45px)";
    } catch {
      // Ignore on browsers without canvas filter
    }
    ctx.drawImage(threeRenderer.canvas, 0, 0, sw, sh);
    ctx.restore();

    if (grainPattern) {
      ctx.save();
      ctx.globalAlpha = 0.032;
      ctx.globalCompositeOperation = "overlay";
      ctx.fillStyle = grainPattern;
      ctx.fillRect(0, 0, sw, sh);
      ctx.restore();
    }
  }
}

function playShutterClick() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ac = new AudioCtx();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(900, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(140, ac.currentTime + 0.06);
    gain.gain.setValueAtTime(0.18, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.07);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + 0.075);
  } catch {
    // Ignore
  }
}

function capturePhoto() {
  flashEl.classList.remove("flash");
  void flashEl.offsetWidth;
  flashEl.classList.add("flash");
  playShutterClick();

  stage.toBlob((blob) => {
    if (!blob) return;
    if (capturedUrl) URL.revokeObjectURL(capturedUrl);
    capturedBlob = blob;
    capturedUrl = URL.createObjectURL(blob);
    previewImg.src = capturedUrl;

    const testFile = new File([blob], "monster-booth.png", { type: "image/png" });
    const canShareFiles = Boolean(navigator.canShare && navigator.canShare({ files: [testFile] }));
    shareBtn.hidden = !canShareFiles;

    previewModal.hidden = false;
  }, "image/png");
}

async function shareCapturedPhoto() {
  if (!capturedBlob) return;
  const filename = `monster-booth-${VARIANTS[activeVariantIndex].id}-${Date.now()}.png`;
  const file = new File([capturedBlob], filename, { type: "image/png" });
  try {
    await navigator.share({ title: "Monster Booth Photo", files: [file] });
  } catch (err) {
    if (err && err.name !== "AbortError") downloadCapturedPhoto();
  }
}

function downloadCapturedPhoto() {
  if (!capturedUrl) return;
  const a = document.createElement("a");
  a.href = capturedUrl;
  a.download = `monster-booth-${VARIANTS[activeVariantIndex].id}-${Date.now()}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

// Event wiring
window.addEventListener("resize", resizeStage);
startBtn.addEventListener("click", startCamera);
shutterBtn.addEventListener("click", capturePhoto);

furToggleBtn.addEventListener("click", () => {
  furColorEnabled = !furColorEnabled;
  updateFurToggleUI();
});

flipBtn.addEventListener("click", () => {
  facingMode = facingMode === "user" ? "environment" : "user";
  smoothedFaces = [];
  startCamera();
});

compareBtn.addEventListener("click", () => {
  filterEnabled = !filterEnabled;
  compareBtn.classList.toggle("is-off", !filterEnabled);
  compareBtn.querySelector(".btn-label").textContent = filterEnabled ? "Filter On" : "Original";
});

shareBtn.addEventListener("click", shareCapturedPhoto);
downloadBtn.addEventListener("click", downloadCapturedPhoto);
retakeBtn.addEventListener("click", () => {
  previewModal.hidden = true;
});

window.__monsterBooth = {
  getState: () => ({
    facesDetected: smoothedFaces.length,
    filterEnabled,
    furColorEnabled,
    hairSegmenterReady: Boolean(hairSegmenter), segMaskReady: Boolean(warper && warper.segMaskReady),
      tongueScore: threeRenderer ? threeRenderer.getLastTongueScore() : 0,
    facingMode,
    variant: VARIANTS[activeVariantIndex].id,
    variants: VARIANTS.map((v) => v.id),
    videoReady: video.readyState >= 2,
    stageSize: { w: stage.width, h: stage.height }
  }),
  selectVariant: (idOrIndex) => {
    const idx = typeof idOrIndex === "number"
      ? idOrIndex
      : VARIANTS.findIndex((v) => v.id === idOrIndex);
    if (idx >= 0) selectVariantByIndex(idx);
  },
  setFurColorEnabled: (val) => {
    furColorEnabled = Boolean(val);
    updateFurToggleUI();
  },
  setFilterEnabled: (val) => {
    filterEnabled = Boolean(val);
    compareBtn.classList.toggle("is-off", !filterEnabled);
    compareBtn.querySelector(".btn-label").textContent = filterEnabled ? "Filter On" : "Original";
  }
};

buildVariantPicker();
updateFurToggleUI();
resizeStage();
startCamera();
