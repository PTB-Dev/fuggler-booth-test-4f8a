/**
 * Photorealistic Three.js 3D PBR Face Overlay Renderer
 * - Lit 3D glass/doll eyeballs with procedural Studio Ring-Light Environment Map (PMREMGenerator)
 *   for authentic wet specular reflections, plus 3D curved plush/fleshy eyelids that track blinks.
 * - Lit 3D beveled sewing button eyes (mismatched green + brown) with bump maps & thread stitches.
 * - Lit 3D matte-black round glasses with reflective lenses.
 * - Lit 3D curved human dental arch (sculpted rounded ivory teeth + bumpy wet pink gums +
 *   thick fleshy pinkish lips, ZERO black outlines!) supporting full rows & gappy baby teeth.
 * - Fluffy wispy hair tuft on crown for Pink Specs.
 * - Dynamic lighting synced to the live video's brightness and color temperature.
 */

import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import {
  createDollEyeTexture,
  createButtonTextures,
  createToothEnamelTexture,
  createContactShadowTexture,
  createHairTuftTexture
} from "./textures.js";

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function hash1(i, seed = 17) {
  const s = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
}

function sampleCanvasSkinRGB(ctx, x, y, w, h) {
  try {
    const px = clamp(Math.round(x), 2, w - 3);
    const py = clamp(Math.round(y), 2, h - 3);
    const d = ctx.getImageData(px - 1, py - 1, 3, 3).data;
    let r = 0, g = 0, b = 0;
    for (let i = 0; i < d.length; i += 4) {
      r += d[i];
      g += d[i + 1];
      b += d[i + 2];
    }
    return [r / (9 * 255), g / (9 * 255), b / (9 * 255)];
  } catch {
    return [0.65, 0.48, 0.38];
  }
}

/**
 * Procedural Studio + Ring-Light Environment Map via PMREMGenerator.
 * Gives every 3D glass eye, button, glasses lens, and wet tooth real studio reflections!
 */
function buildStudioEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x1e1a22);

  // Bright photo-booth ring light straight ahead (+Z) and slightly above
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.32, 16, 48), ringMat);
  ring.position.set(-0.6, 1.4, 5.5);
  ring.lookAt(0, 0, 0);
  envScene.add(ring);

  // Soft warm key softbox upper-left
  const keyPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(4.5, 4.5),
    new THREE.MeshBasicMaterial({ color: 0xfff4e6, side: THREE.DoubleSide })
  );
  keyPanel.position.set(-4.5, 3.8, 3.2);
  keyPanel.lookAt(0, 0, 0);
  envScene.add(keyPanel);

  // Cool soft fill panel right
  const fillPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(4.0, 3.5),
    new THREE.MeshBasicMaterial({ color: 0xcfe2ff, side: THREE.DoubleSide })
  );
  fillPanel.position.set(5.0, 1.2, 2.5);
  fillPanel.lookAt(0, 0, 0);
  envScene.add(fillPanel);

  // Subtle warm bounce floor
  const floorPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    new THREE.MeshBasicMaterial({ color: 0x54443c, side: THREE.DoubleSide })
  );
  floorPanel.position.set(0, -4.5, 0);
  floorPanel.rotation.x = -Math.PI / 2;
  envScene.add(floorPanel);

  const envRT = pmrem.fromScene(envScene, 0.03);
  pmrem.dispose();
  return envRT.texture;
}

/**
 * Sculpted rounded human tooth geometry (slightly tapered flat incisor/canine, NOT a sharp box!)
 */
function createRoundedToothGeometry() {
  const geo = new THREE.BoxGeometry(1, 1, 0.62, 6, 8, 4);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Taper gently toward the gum root (top) and round corners smoothly
    const ny = y + 0.5; // 0 at bottom biting edge, 1 at top gum root
    const taper = 1.0 - ny * 0.14;
    x *= taper;

    // Bulge front enamel face convexly like a real human tooth
    const frontCurve = Math.cos(x * 1.35) * Math.cos(y * 1.15);
    if (z > 0) z += frontCurve * 0.16;

    // Round off the 4 vertical corners and biting edge slightly
    const rx = Math.abs(x) / 0.5;
    const ry = Math.abs(y) / 0.5;
    const edgeRound = Math.max(0, rx * rx + ry * ry - 1.0);
    if (edgeRound > 0) {
      const shrink = 1.0 / (1.0 + edgeRound * 0.22);
      x *= shrink;
      y *= shrink;
      z *= shrink;
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

export class ThreeFaceRenderer {
  constructor() {
    this.canvas = document.createElement("canvas");
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance"
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.envMap = buildStudioEnvMap(this.renderer);
    this.scene.environment = this.envMap;

    // Orthographic camera: X in [0, W], Y in [0, H] (top = 0, bottom = -H mapped cleanly)
    this.camera = new THREE.OrthographicCamera(0, 780, 0, -1688, -1000, 1000);
    this.camera.position.z = 500;

    // Dynamic lights synced to live video
    this.hemiLight = new THREE.HemisphereLight(0xfff6ee, 0x3b2c2a, 0.95);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff8f0, 1.55);
    this.keyLight.position.set(-180, 260, 420);
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.DirectionalLight(0xdce8ff, 0.55);
    this.fillLight.position.set(240, -60, 260);
    this.scene.add(this.fillLight);

    // Shared geometries & textures
    this.contactShadowTex = createContactShadowTexture();
    this.sphereGeo = new THREE.SphereGeometry(1, 36, 28);
    // Upper eyelid spherical shell (covers top hemisphere & rotates down on blink)
    this.upperLidGeo = new THREE.SphereGeometry(1.045, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52);
    // Lower eyelid spherical shell
    this.lowerLidGeo = new THREE.SphereGeometry(1.042, 32, 16, 0, Math.PI * 2, Math.PI * 0.72, Math.PI * 0.28);
    this.toothGeo = createRoundedToothGeometry();
    this.buttonGeo = new THREE.CylinderGeometry(1, 1.03, 0.26, 36);
    this.buttonGeo.rotateX(Math.PI / 2);

    this.eyeTexCache = new Map();
    this.buttonTexCache = new Map();
    this.toothTexCache = new Map();
    this.tuftTexCache = new Map();

    // Pool of up to 2 face rigs
    this.faceRigs = [this.createFaceRig(), this.createFaceRig()];
    this.faceRigs.forEach((rig) => {
      rig.root.visible = false;
      this.scene.add(rig.root);
    });
    this.activeVariantId = null;
  }

  getEyeTexture(irisColor, irisHighlight) {
    const key = irisColor + "|" + irisHighlight;
    if (!this.eyeTexCache.has(key)) {
      this.eyeTexCache.set(key, createDollEyeTexture(irisColor, irisHighlight));
    }
    return this.eyeTexCache.get(key);
  }

  getButtonTextures(btnCfg) {
    const key = btnCfg.color + "|" + btnCfg.rimColor + "|" + btnCfg.threadColor;
    if (!this.buttonTexCache.has(key)) {
      this.buttonTexCache.set(key, createButtonTextures(btnCfg.color, btnCfg.rimColor, btnCfg.threadColor));
    }
    return this.buttonTexCache.get(key);
  }

  getToothTexture(yellowing) {
    const key = yellowing.toFixed(2);
    if (!this.toothTexCache.has(key)) {
      this.toothTexCache.set(key, createToothEnamelTexture(yellowing));
    }
    return this.toothTexCache.get(key);
  }

  getTuftTexture(tuftCfg) {
    const key = tuftCfg.color + "|" + tuftCfg.highlight;
    if (!this.tuftTexCache.has(key)) {
      this.tuftTexCache.set(key, createHairTuftTexture(tuftCfg.color, tuftCfg.highlight, tuftCfg.rootColor));
    }
    return this.tuftTexCache.get(key);
  }

  createEyeRig() {
    const group = new THREE.Group();

    // Soft contact shadow directly on the skin behind the eyeball/button
    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.78
    });
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.85, 2.75), shadowMat);
    shadow.position.z = -0.35;
    group.add(shadow);

    // 3D Glossy Doll Eyeball
    const ballMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.08,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      reflectivity: 1.0,
      envMapIntensity: 1.85
    });
    const ball = new THREE.Mesh(this.sphereGeo, ballMat);
    // Rotate sphere so equirectangular U=0.5 faces +Z (toward camera)
    ball.rotation.y = -Math.PI / 2;
    const ballPivot = new THREE.Group();
    ballPivot.add(ball);
    group.add(ballPivot);

    // 3D Curved Upper & Lower Plush Eyelids (soft suede/fur finish, no harsh shiny plastic)
    const lidMat = new THREE.MeshStandardMaterial({
      color: 0xaa8877,
      roughness: 0.88,
      metalness: 0.0,
      side: THREE.DoubleSide
    });
    const upperLidPivot = new THREE.Group();
    const upperLid = new THREE.Mesh(this.upperLidGeo, lidMat);
    upperLidPivot.add(upperLid);
    group.add(upperLidPivot);

    const lowerLid = new THREE.Mesh(this.lowerLidGeo, lidMat);
    group.add(lowerLid);

    // 3D Button Eye mesh (toggled on for button-eye variants)
    const buttonMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.28,
      metalness: 0.02,
      clearcoat: 0.65,
      clearcoatRoughness: 0.18,
      bumpScale: 0.06,
      envMapIntensity: 1.25
    });
    const buttonMesh = new THREE.Mesh(this.buttonGeo, buttonMat);
    buttonMesh.visible = false;
    group.add(buttonMesh);

    return { group, shadow, ballPivot, ballMat, upperLidPivot, lowerLid, lidMat, buttonMesh, buttonMat };
  }

  createGlassesRig() {
    const group = new THREE.Group();
    const frameMat = new THREE.MeshPhysicalMaterial({
      color: 0x18161c,
      roughness: 0.25,
      metalness: 0.15,
      clearcoat: 0.7,
      clearcoatRoughness: 0.15
    });
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.16,
      roughness: 0.04,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 2.2
    });

    const leftRim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.13, 18, 40), frameMat);
    const rightRim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.13, 18, 40), frameMat);
    const leftLens = new THREE.Mesh(new THREE.CircleGeometry(0.95, 32), lensMat);
    const rightLens = new THREE.Mesh(new THREE.CircleGeometry(0.95, 32), lensMat);
    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1, 12), frameMat);
    bridge.rotation.z = Math.PI / 2;

    group.add(leftRim, rightRim, leftLens, rightLens, bridge);
    group.visible = false;
    return { group, leftRim, rightRim, leftLens, rightLens, bridge, frameMat };
  }

  createMouthRig() {
    const group = new THREE.Group();

    // Soft contact shadow around outer lips so mouth sits organically in the face
    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55
    });
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 1.55), shadowMat);
    shadow.position.z = -0.35;
    group.add(shadow);

    // Dark velvety inner mouth cavity (scaled ellipse)
    const cavityMat = new THREE.MeshBasicMaterial({ color: 0x160509 });
    const cavity = new THREE.Mesh(new THREE.CircleGeometry(1, 40), cavityMat);
    cavity.position.z = -0.22;
    group.add(cavity);

    // Thick fleshy pinkish 3D lip ring (NO black outline — realistic plush/fleshy lips!)
    const lipMat = new THREE.MeshPhysicalMaterial({
      color: 0xd16e82,
      roughness: 0.62,
      metalness: 0.0,
      clearcoat: 0.22,
      clearcoatRoughness: 0.45,
      sheen: 0.5,
      sheenColor: new THREE.Color(0xffb8c6),
      sheenRoughness: 0.7
    });
    const lipRing = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.19, 22, 48), lipMat);
    lipRing.position.z = 10;
    group.add(lipRing);

    // Upper & lower fleshy pink wet gum ridges
    const gumMat = new THREE.MeshPhysicalMaterial({
      color: 0xc86274,
      roughness: 0.26,
      metalness: 0.0,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.15
    });
    const upperGum = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.72, 16), gumMat);
    upperGum.rotation.z = Math.PI / 2;
    const lowerGum = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 1.60, 16), gumMat);
    lowerGum.rotation.z = Math.PI / 2;
    group.add(upperGum, lowerGum);

    // Tooth material (wet human enamel PBR)
    const toothMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.16,
      metalness: 0.0,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.45
    });

    // Pools of 3D sculpted upper (10) & lower (9) teeth
    const upperTeeth = [];
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(this.toothGeo, toothMat);
      group.add(m);
      upperTeeth.push(m);
    }
    const lowerTeeth = [];
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(this.toothGeo, toothMat);
      group.add(m);
      lowerTeeth.push(m);
    }

    return { group, shadow, cavity, lipRing, lipMat, upperGum, lowerGum, gumMat, toothMat, upperTeeth, lowerTeeth };
  }

  createFaceRig() {
    const root = new THREE.Group();
    const leftEye = this.createEyeRig();
    const rightEye = this.createEyeRig();
    const glasses = this.createGlassesRig();
    const mouth = this.createMouthRig();

    // Optional fluffy hair tuft card
    const tuftMat = new THREE.MeshBasicMaterial({
      transparent: true,
      depthWrite: false
    });
    const tuftMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.75), tuftMat);
    tuftMesh.visible = false;

    root.add(leftEye.group, rightEye.group, glasses.group, mouth.group, tuftMesh);
    return { root, leftEye, rightEye, glasses, mouth, tuftMesh, tuftMat };
  }

  configureVariant(variant) {
    if (this.activeVariantId === variant.id) return;
    this.activeVariantId = variant.id;

    const eCfg = variant.eyes;
    const mCfg = variant.mouth;
    const toothTex = this.getToothTexture(mCfg.toothYellowing || 0.22);

    for (const rig of this.faceRigs) {
      // Configure eyes
      if (eCfg.type === "buttons") {
        const lTex = this.getButtonTextures(eCfg.leftButton);
        const rTex = this.getButtonTextures(eCfg.rightButton);

        rig.leftEye.ballPivot.visible = false;
        rig.leftEye.upperLidPivot.visible = false;
        rig.leftEye.lowerLid.visible = false;
        rig.leftEye.buttonMesh.visible = true;
        rig.leftEye.buttonMat.map = lTex.map;
        rig.leftEye.buttonMat.bumpMap = lTex.bumpMap;
        rig.leftEye.buttonMat.needsUpdate = true;

        rig.rightEye.ballPivot.visible = false;
        rig.rightEye.upperLidPivot.visible = false;
        rig.rightEye.lowerLid.visible = false;
        rig.rightEye.buttonMesh.visible = true;
        rig.rightEye.buttonMat.map = rTex.map;
        rig.rightEye.buttonMat.bumpMap = rTex.bumpMap;
        rig.rightEye.buttonMat.needsUpdate = true;
      } else {
        const eyeTex = this.getEyeTexture(eCfg.irisColor, eCfg.irisHighlight);
        for (const eye of [rig.leftEye, rig.rightEye]) {
          eye.ballPivot.visible = true;
          eye.upperLidPivot.visible = true;
          eye.lowerLid.visible = true;
          eye.buttonMesh.visible = false;
          eye.ballMat.map = eyeTex;
          eye.ballMat.needsUpdate = true;
        }
      }

      // Glasses
      rig.glasses.group.visible = eCfg.type === "glasses-doll";
      if (eCfg.glassesColor) {
        rig.glasses.frameMat.color.set(eCfg.glassesColor);
      }

      // Mouth colors & enamel texture
      rig.mouth.lipMat.color.set(mCfg.lipColor);
      rig.mouth.gumMat.color.set(mCfg.gumColor);
      rig.mouth.toothMat.map = toothTex;
      rig.mouth.toothMat.needsUpdate = true;

      // Hair tuft
      if (variant.tuft) {
        rig.tuftMat.map = this.getTuftTexture(variant.tuft);
        rig.tuftMat.needsUpdate = true;
        rig.tuftMesh.visible = true;
      } else {
        rig.tuftMesh.visible = false;
      }
    }
  }

  resize(width, height) {
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.renderer.setSize(width, height, false);
      this.camera.left = 0;
      this.camera.right = width;
      this.camera.top = 0;
      this.camera.bottom = -height;
      this.camera.updateProjectionMatrix();
    }
  }

  updateLighting(sceneLighting) {
    if (!sceneLighting) return;
    const b = sceneLighting.brightness;
    const [tr, tg, tb] = sceneLighting.tint;
    this.keyLight.color.setRGB(tr, tg, tb);
    this.keyLight.intensity = 1.45 * b;
    this.hemiLight.intensity = 0.90 * b;
    this.fillLight.intensity = 0.50 * b;
  }

  positionMouth(mouthRig, mCx, mCy, mouthW, openH, angle, jawOpen, mCfg) {
    const halfW = mouthW * 0.5;
    const halfH = Math.max(10, openH * 0.5);

    mouthRig.group.position.set(mCx, -mCy, 20);
    mouthRig.group.rotation.z = -angle;

    // Scale shadow & cavity to mouth opening
    mouthRig.shadow.scale.set(halfW * 1.05, halfH * 1.15, 1);
    mouthRig.cavity.scale.set(halfW * 0.96, halfH * 0.92, 1);

    // Thick fleshy pinkish lip ring
    const lipScale = mCfg.lipThickness || 1.0;
    mouthRig.lipRing.scale.set(halfW * 0.98, halfH * 0.94, halfH * 0.42 * lipScale);

    // Upper & lower gum ridges recessed cleanly inside lip ring
    mouthRig.upperGum.position.set(0, halfH * 0.62, 1);
    mouthRig.upperGum.scale.set(halfH * 0.55, halfW * 0.94, halfH * 0.45);

    const lowerReveal = clamp(jawOpen * 1.4 + 0.35, 0.35, 1.0);
    mouthRig.lowerGum.position.set(0, -halfH * 0.66, 1);
    mouthRig.lowerGum.scale.set(halfH * 0.48 * lowerReveal, halfW * 0.88, halfH * 0.40);

    // Arrange 3D sculpted upper teeth along a curved dental arch
    const isGappy = mCfg.layout === "gappy-baby";
    const upperSlots = isGappy ? mCfg.upperSlots : new Array(mCfg.upperTeethCount).fill(1);
    const uTotal = upperSlots.length;
    const uArcW = mouthW * 0.76;
    const uToothH = clamp(mouthW * 0.165, halfH * 0.52, halfH * 0.95);
    const crook = mCfg.crookedness || 0.2;

    mouthRig.upperTeeth.forEach((mesh, idx) => {
      if (idx >= uTotal || !upperSlots[idx]) {
        mesh.visible = false;
        return;
      }
      mesh.visible = true;
      const t = ((idx + 0.5) / uTotal) * 2 - 1; // -1..1 across mouth
      const norm = Math.abs(t);
      const cellW = uArcW / uTotal;
      const tw = cellW * (isGappy ? 0.92 : 0.88) * (1.12 - norm * 0.26);
      const th = uToothH * (1.0 - norm * norm * 0.20) * (1 + hash1(idx, 13) * crook * 0.28);

      const x = t * uArcW * 0.5 + hash1(idx, 23) * cellW * crook * 0.18;
      // Curve arch slightly in Y & Z for true 3D depth!
      const y = halfH * 0.60 - th * 0.45 + norm * norm * halfH * 0.18;
      const z = (1 - norm * norm) * halfH * 0.18 + 2;

      mesh.position.set(x, y, z);
      mesh.scale.set(tw, th, tw * 0.72);
      mesh.rotation.set(0.08, t * 0.42, hash1(idx, 31) * crook * 0.28);
    });

    // Arrange 3D sculpted lower teeth
    const lowerSlots = isGappy ? mCfg.lowerSlots : new Array(mCfg.lowerTeethCount).fill(1);
    const lTotal = lowerSlots.length;
    const lArcW = mouthW * 0.74;
    const lToothH = clamp(mouthW * 0.135, halfH * 0.36, halfH * 0.78) * lowerReveal;

    mouthRig.lowerTeeth.forEach((mesh, idx) => {
      if (idx >= lTotal || !lowerSlots[idx]) {
        mesh.visible = false;
        return;
      }
      mesh.visible = true;
      const t = ((idx + 0.5) / lTotal) * 2 - 1;
      const norm = Math.abs(t);
      const cellW = lArcW / lTotal;
      const tw = cellW * (isGappy ? 0.88 : 0.84) * (1.08 - norm * 0.22);
      const th = lToothH * (1.0 - norm * norm * 0.18) * (1 + hash1(idx, 41) * crook * 0.28);

      const x = t * lArcW * 0.5 + hash1(idx, 47) * cellW * crook * 0.18;
      const y = -halfH * 0.64 + th * 0.42 - norm * norm * halfH * 0.14;
      const z = (1 - norm * norm) * halfH * 0.14 + 0;

      mesh.position.set(x, y, z);
      mesh.scale.set(tw, th, tw * 0.68);
      mesh.rotation.set(-0.08, t * 0.38, hash1(idx, 59) * crook * 0.28);
    });
  }

  render(stageCtx, stageW, stageH, faceDataList, variant, warper, controls, sceneLighting) {
    this.resize(stageW, stageH);
    this.configureVariant(variant);
    this.updateLighting(sceneLighting);

    const aspect = stageW / Math.max(1, stageH);
    const toScreen = (lm) => {
      const warped = warper.mapPointForward(lm.x, lm.y, controls, aspect);
      return { x: warped.x * stageW, y: warped.y * stageH };
    };

    const eCfg = variant.eyes;
    const mCfg = variant.mouth;

    for (let f = 0; f < this.faceRigs.length; f++) {
      const rig = this.faceRigs[f];
      const face = faceDataList[f];
      if (!face) {
        rig.root.visible = false;
        continue;
      }
      rig.root.visible = true;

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

      const leftScreenEye = lCx <= rCx ? { x: lCx, y: lCy } : { x: rCx, y: rCy };
      const rightScreenEye = lCx <= rCx ? { x: rCx, y: rCy } : { x: lCx, y: lCy };
      const headAngle = Math.atan2(rightScreenEye.y - leftScreenEye.y, rightScreenEye.x - leftScreenEye.x);

      const lEyeW = Math.hypot(lIn.x - lOut.x, lIn.y - lOut.y);
      const rEyeW = Math.hypot(rOut.x - rIn.x, rOut.y - rIn.y);
      const baseEyeR = Math.max(12, (lEyeW + rEyeW) * 0.27);

      // Sample recolored fur/skin right above brow so 3D eyelids blend seamlessly!
      const browPt = toScreen(lm[105]);
      const skinRGB = sampleCanvasSkinRGB(stageCtx, browPt.x, browPt.y, stageW, stageH);

      const blinkL = bs.eyeBlinkLeft || 0;
      const blinkR = bs.eyeBlinkRight || 0;
      const lookX = ((bs.eyeLookOutLeft || 0) - (bs.eyeLookInLeft || 0)) * 0.45;
      const lookY = ((bs.eyeLookDownLeft || 0) - (bs.eyeLookUpLeft || 0)) * 0.35;

      const lRad = baseEyeR * eCfg.leftScale;
      const rRad = baseEyeR * eCfg.rightScale;

      // Position Left Eye Rig
      rig.leftEye.group.position.set(lCx, -lCy, 40);
      rig.leftEye.group.rotation.z = -headAngle;
      rig.leftEye.group.scale.set(lRad * 1.08, lRad * 0.96, lRad);
      if (eCfg.type !== "buttons") {
        const gx = clamp(lookX + (eCfg.leftGazeBias?.x || 0), -0.35, 0.35);
        const gy = clamp(lookY + (eCfg.leftGazeBias?.y || 0), -0.30, 0.30);
        rig.leftEye.ballPivot.rotation.set(gy * 0.85, gx * 0.95, 0);

        const droopL = clamp((eCfg.droopLeft || 0.25) + blinkL * (1.0 - (eCfg.droopLeft || 0.25)), 0.08, 1.02);
        rig.leftEye.upperLidPivot.rotation.x = -0.78 + droopL * 1.45;
        rig.leftEye.lidMat.color.setRGB(
          skinRGB[0] * 0.72,
          skinRGB[1] * 0.72,
          skinRGB[2] * 0.72
        );
      } else {
        rig.leftEye.buttonMesh.rotation.set(0.08, -0.10, 0.15);
      }

      // Position Right Eye Rig
      rig.rightEye.group.position.set(rCx, -rCy, 40);
      rig.rightEye.group.rotation.z = -headAngle;
      rig.rightEye.group.scale.set(rRad * 1.08, rRad * 0.96, rRad);
      if (eCfg.type !== "buttons") {
        const gx = clamp(lookX + (eCfg.rightGazeBias?.x || 0), -0.35, 0.35);
        const gy = clamp(lookY + (eCfg.rightGazeBias?.y || 0), -0.30, 0.30);
        rig.rightEye.ballPivot.rotation.set(gy * 0.85, gx * 0.95, 0);

        const droopR = clamp((eCfg.droopRight || 0.35) + blinkR * (1.0 - (eCfg.droopRight || 0.35)), 0.08, 1.02);
        rig.rightEye.upperLidPivot.rotation.x = -0.78 + droopR * 1.45;
        rig.rightEye.lidMat.color.setRGB(
          skinRGB[0] * 0.72,
          skinRGB[1] * 0.72,
          skinRGB[2] * 0.72
        );
      } else {
        rig.rightEye.buttonMesh.rotation.set(-0.06, 0.12, -0.22);
      }

      // Position Round Glasses (Pink Specs)
      if (rig.glasses.group.visible) {
        const midX = (lCx + rCx) * 0.5;
        const midY = (lCy + rCy) * 0.5;
        const eyeDist = Math.hypot(rCx - lCx, rCy - lCy);
        const lensR = Math.max(lRad, rRad) * 1.24;

        rig.glasses.group.position.set(midX, -midY, 95);
        rig.glasses.group.rotation.z = -headAngle;

        const halfSpan = eyeDist * 0.5;
        rig.glasses.leftRim.position.set(-halfSpan, 0, 0);
        rig.glasses.leftRim.scale.set(lensR, lensR, lensR * 0.6);
        rig.glasses.leftLens.position.set(-halfSpan, 0, -1);
        rig.glasses.leftLens.scale.set(lensR, lensR, 1);

        rig.glasses.rightRim.position.set(halfSpan, 0, 0);
        rig.glasses.rightRim.scale.set(lensR, lensR, lensR * 0.6);
        rig.glasses.rightLens.position.set(halfSpan, 0, -1);
        rig.glasses.rightLens.scale.set(lensR, lensR, 1);

        const bridgeLen = Math.max(4, eyeDist - lensR * 1.85);
        rig.glasses.bridge.position.set(0, lensR * 0.08, 0);
        rig.glasses.bridge.scale.set(lensR * 0.6, bridgeLen, lensR * 0.6);
      }

      // Position 3D Mouth
      const mA = toScreen(lm[61]);
      const mB = toScreen(lm[291]);
      const mLeft = mA.x <= mB.x ? mA : mB;
      const mRight = mA.x <= mB.x ? mB : mA;
      const mTop = toScreen(lm[13]);
      const mBot = toScreen(lm[14]);

      const mCx = (mLeft.x + mRight.x) * 0.5;
      const mCy = (mTop.y + mBot.y) * 0.5;
      const realMouthW = Math.max(26, Math.hypot(mRight.x - mLeft.x, mRight.y - mLeft.y));
      const mouthAngle = Math.atan2(mRight.y - mLeft.y, mRight.x - mLeft.x);
      const jawOpen = bs.jawOpen || 0;

      const mouthW = realMouthW * mCfg.widthScale;
      const openRatio = mCfg.minOpenRatio + jawOpen * (mCfg.maxOpenRatio - mCfg.minOpenRatio);
      const openH = mouthW * openRatio;

      this.positionMouth(rig.mouth, mCx, mCy, mouthW, openH, mouthAngle, jawOpen, mCfg);

      // Position Fluffy Hair Tuft (Pink Specs)
      if (rig.tuftMesh.visible) {
        const crown = toScreen(lm[10]);
        const chin = toScreen(lm[152]);
        const faceH = Math.hypot(chin.x - crown.x, chin.y - crown.y);
        const tuftW = faceH * 1.05;
        const tuftH = tuftW * 0.72;
        const ux = Math.sin(headAngle);
        const uy = -Math.cos(headAngle);
        rig.tuftMesh.position.set(
          crown.x + ux * faceH * 0.36,
          -(crown.y + uy * faceH * 0.36),
          15
        );
        rig.tuftMesh.rotation.z = -headAngle;
        rig.tuftMesh.scale.set(tuftW, tuftH, 1);
      }
    }

    this.renderer.render(this.scene, this.camera);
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
    let val = 0;
    if (rawBlendshapes && rawBlendshapes.categories) {
      for (let i = 0; i < rawBlendshapes.categories.length; i++) {
        if (rawBlendshapes.categories[i].categoryName === name) {
          val = rawBlendshapes.categories[i].score;
          break;
        }
      }
    }
    out[name] = prev[name] !== undefined ? prev[name] * (1 - alpha) + val * alpha : val;
  }
  return out;
}
