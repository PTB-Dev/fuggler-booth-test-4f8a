/**
 * Monster Booth (Fuggler-Style Face Filter)
 * Live iPhone Safari + Desktop camera AR filter powered by
 * MediaPipe Face Landmarker + WebGL mesh warp + procedural Fuggler features.
 */

import { FaceLandmarker, FilesetResolver } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/vision_bundle.mjs";
import { VARIANTS } from "./variants.js";
import { FaceWarper } from "./warp.js";
import { renderFugglerFeatures, extractSmoothBlendshapes } from "./renderer.js";

const WASM_ROOT = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm";
const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

// DOM
const stage = document.getElementById("stage");
const ctx = stage.getContext("2d", { willReadFrequently: true });
const video = document.getElementById("cameraVideo");
const statusPill = document.getElementById("statusPill");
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
let facingMode = "user"; // "user" (front) or "environment" (rear)
let stream = null;
let faceLandmarker = null;
let warper = null;
let rafId = null;
let lastVideoTime = -1;
let smoothedFaces = [];
let capturedBlob = null;
let capturedUrl = null;
let isStarting = false;

function setStatus(text, tone = "info") {
  statusPill.textContent = text;
  statusPill.dataset.tone = tone;
  statusPill.hidden = !text;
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
    btn.textContent = v.name;
    btn.style.setProperty("--chip-accent", v.badgeColor || "#FF6B35");
    btn.addEventListener("click", () => {
      activeVariantIndex = idx;
      for (const el of variantBar.children) el.classList.remove("active");
      btn.classList.add("active");
    });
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
  if (warper) {
    warper.resize(w, h);
  }
}

function computeCoverCrop(videoW, videoH, stageW, stageH) {
  const vAspect = videoW / Math.max(1, videoH);
  const sAspect = stageW / Math.max(1, stageH);
  if (vAspect > sAspect) {
    // Video is wider than stage -> crop left & right
    const cropW = sAspect / vAspect;
    return { x: (1 - cropW) * 0.5, y: 0, w: cropW, h: 1 };
  } else {
    // Video is taller than stage -> crop top & bottom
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

async function initFaceLandmarker() {
  if (faceLandmarker) return faceLandmarker;
  setStatus("Loading face tracker...", "loading");
  const filesetResolver = await FilesetResolver.forVisionTasks(WASM_ROOT);
  const opts = {
    baseOptions: {
      modelAssetPath: MODEL_URL,
      delegate: "GPU"
    },
    runningMode: "VIDEO",
    numFaces: 2,
    outputFaceBlendshapes: true,
    outputFacialTransformationMatrixes: false,
    minFaceDetectionConfidence: 0.4,
    minFacePresenceConfidence: 0.4,
    minTrackingConfidence: 0.4
  };
  try {
    faceLandmarker = await FaceLandmarker.createFromOptions(filesetResolver, opts);
  } catch {
    // Graceful fallback to CPU delegate if GPU delegate fails in some environments
    opts.baseOptions.delegate = "CPU";
    faceLandmarker = await FaceLandmarker.createFromOptions(filesetResolver, opts);
  }
  return faceLandmarker;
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
      // Fallback for desktop / fake camera devices that reject facingMode ideal constraints
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: true });
    }

    video.srcObject = stream;
    video.setAttribute("playsinline", "true");
    video.muted = true;
    await video.play();

    if (!warper) {
      warper = new FaceWarper();
    }
    resizeStage();

    startOverlay.hidden = true;

    await initFaceLandmarker();
    setStatus("Strike a monster pose!", "ready");
    setTimeout(() => {
      if (statusPill.textContent === "Strike a monster pose!") {
        statusPill.hidden = true;
      }
    }, 2400);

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

  if (!video || video.readyState < 2 || !warper) return;

  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return;

  const sw = stage.width;
  const sh = stage.height;
  const mirror = facingMode === "user";
  const crop = computeCoverCrop(vw, vh, sw, sh);
  const variant = VARIANTS[activeVariantIndex];

  // Run face tracking when a new video frame arrives
  if (faceLandmarker && video.currentTime !== lastVideoTime) {
    lastVideoTime = video.currentTime;
    try {
      const results = faceLandmarker.detectForVideo(video, performance.now());
      const rawFaces = results.faceLandmarks || [];
      const rawBlend = results.faceBlendshapes || [];

      if (rawFaces.length > 0) {
        const nextFaces = rawFaces.map((rawLm, idx) => {
          const mapped = mapLandmarksToStage(rawLm, crop, mirror);
          const prev = smoothedFaces[idx];
          return {
            landmarks: smoothLandmarks(mapped, prev?.landmarks, 0.55),
            blendshapes: extractSmoothBlendshapes(rawBlend[idx], prev?.blendshapes)
          };
        });
        smoothedFaces = nextFaces;
      } else {
        smoothedFaces = [];
      }
    } catch (err) {
      console.warn("Face tracking frame skipped:", err);
    }
  }

  // 1. Render warped (or raw) video via WebGL
  const aspect = sw / Math.max(1, sh);
  const controls = filterEnabled && smoothedFaces.length > 0
    ? warper.buildControls(smoothedFaces.map((f) => f.landmarks), variant.warp, aspect)
    : [];

  warper.render(video, crop, mirror, controls);

  // 2. Blit WebGL output to 2D stage canvas
  ctx.drawImage(warper.canvas, 0, 0, sw, sh);

  // 3. Draw Fuggler eyes & human-like flat teeth over warped face(s)
  if (filterEnabled && smoothedFaces.length > 0) {
    renderFugglerFeatures(ctx, sw, sh, smoothedFaces, variant, warper, controls);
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
    // Ignore audio restrictions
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

    // Show Web Share button if supported with files (iOS Safari supports this!)
    const testFile = new File([blob], "monster-booth.png", { type: "image/png" });
    const canShareFiles = Boolean(navigator.canShare && navigator.canShare({ files: [testFile] }));
    shareBtn.hidden = !canShareFiles;

    previewModal.hidden = false;
  }, "image/png");
}

async function shareCapturedPhoto() {
  if (!capturedBlob) return;
  const filename = `monster-booth-${Date.now()}.png`;
  const file = new File([capturedBlob], filename, { type: "image/png" });
  try {
    await navigator.share({
      title: "Monster Booth Photo",
      files: [file]
    });
  } catch (err) {
    if (err && err.name !== "AbortError") {
      downloadCapturedPhoto();
    }
  }
}

function downloadCapturedPhoto() {
  if (!capturedUrl) return;
  const a = document.createElement("a");
  a.href = capturedUrl;
  a.download = `monster-booth-${Date.now()}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

// Event wiring
window.addEventListener("resize", resizeStage);
startBtn.addEventListener("click", startCamera);
shutterBtn.addEventListener("click", capturePhoto);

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

// Expose debug hook for automated headless testing
window.__monsterBooth = {
  getState: () => ({
    facesDetected: smoothedFaces.length,
    filterEnabled,
    facingMode,
    variant: VARIANTS[activeVariantIndex].id,
    videoReady: video.readyState >= 2,
    stageSize: { w: stage.width, h: stage.height }
  }),
  setFilterEnabled: (val) => {
    filterEnabled = Boolean(val);
    compareBtn.classList.toggle("is-off", !filterEnabled);
    compareBtn.querySelector(".btn-label").textContent = filterEnabled ? "Filter On" : "Original";
  }
};

buildVariantPicker();
resizeStage();

// Auto-attempt camera start; if iOS Safari blocks without gesture, Start overlay remains ready
startCamera();
