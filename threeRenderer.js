/**
 * Photorealistic Three.js 3D PBR Face Overlay Renderer
 * - Lit 3D glass/doll eyeballs with Studio Ring-Light Environment Map (PMREMGenerator)
 *   + 3D curved skin/fur-matched eyelids (blink tracking).
 * - Lit 3D beveled sewing buttons (mismatched green & brown) + 3D round glasses.
 * - Wider, soft-feathered 3D mouth blended into real lips + 8 distinct 3D teeth sets:
 *   buck-teeth, snaggletooth, baby-teeth, huge-chompers, braces (3D brackets + archwire + ties),
 *   missing-front, overbite, gap-tooth, and full-row.
 * - 7 photoreal-style funny hair pieces (mohawk, rooster-crest, spiky-tuft, pigtails,
 *   comb-over, clown-fringe, bowl-cut; NO afro/poof) matched to live scene lighting.
 */

import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import {
  createDollEyeTexture,
  createButtonTextures,
  createToothEnamelTexture,
  createContactShadowTexture,
  createFeatheredLipTexture,
  createFeatheredCavityTexture
} from "./textures.js";
import { createHairPieceTexture } from "./hairTextures.js";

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

function buildStudioEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x1e1a22);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.2, 0.32, 16, 48),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  ring.position.set(-0.6, 1.4, 5.5);
  ring.lookAt(0, 0, 0);
  envScene.add(ring);

  const keyPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(4.5, 4.5),
    new THREE.MeshBasicMaterial({ color: 0xfff4e6, side: THREE.DoubleSide })
  );
  keyPanel.position.set(-4.5, 3.8, 3.2);
  keyPanel.lookAt(0, 0, 0);
  envScene.add(keyPanel);

  const fillPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(4.0, 3.5),
    new THREE.MeshBasicMaterial({ color: 0xcfe2ff, side: THREE.DoubleSide })
  );
  fillPanel.position.set(5.0, 1.2, 2.5);
  fillPanel.lookAt(0, 0, 0);
  envScene.add(fillPanel);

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

function createRoundedToothGeometry() {
  const geo = new THREE.BoxGeometry(1, 1, 0.62, 6, 8, 4);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const ny = y + 0.5;
    x *= 1.0 - ny * 0.14;
    const frontCurve = Math.cos(x * 1.35) * Math.cos(y * 1.15);
    if (z > 0) z += frontCurve * 0.16;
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

    this.camera = new THREE.OrthographicCamera(0, 780, 0, -1688, -1000, 1000);
    this.camera.position.z = 500;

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
    this.featheredLipTex = createFeatheredLipTexture();
    this.featheredCavityTex = createFeatheredCavityTexture();
    this.sphereGeo = new THREE.SphereGeometry(1, 36, 28);
    this.upperLidGeo = new THREE.SphereGeometry(1.045, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52);
    this.lowerLidGeo = new THREE.SphereGeometry(1.042, 32, 16, 0, Math.PI * 2, Math.PI * 0.72, Math.PI * 0.28);
    this.toothGeo = createRoundedToothGeometry();
    this.buttonGeo = new THREE.CylinderGeometry(1, 1.03, 0.26, 36);
    this.buttonGeo.rotateX(Math.PI / 2);
    this.bracketGeo = new THREE.BoxGeometry(0.42, 0.34, 0.26);
    this.tieGeo = new THREE.TorusGeometry(0.18, 0.06, 8, 16);

    this.eyeTexCache = new Map();
    this.buttonTexCache = new Map();
    this.toothTexCache = new Map();
    this.hairTexCache = new Map();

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

  getHairTexture(hairCfg) {
    const key = [hairCfg.type, hairCfg.color, hairCfg.highlight, hairCfg.tieColor || ""].join("|");
    if (!this.hairTexCache.has(key)) {
      this.hairTexCache.set(key, createHairPieceTexture(hairCfg));
    }
    return this.hairTexCache.get(key);
  }

  createEyeRig() {
    const group = new THREE.Group();

    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.78
    });
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.85, 2.75), shadowMat);
    shadow.position.z = -0.35;
    group.add(shadow);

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
    ball.rotation.y = -Math.PI / 2;
    const ballPivot = new THREE.Group();
    ballPivot.add(ball);
    group.add(ballPivot);

    const lidMat = new THREE.MeshStandardMaterial({
      color: 0xaa8877,
      roughness: 0.88,
      metalness: 0.0,
      side: THREE.DoubleSide
    });
    const upperLidPivot = new THREE.Group();
    upperLidPivot.add(new THREE.Mesh(this.upperLidGeo, lidMat));
    group.add(upperLidPivot);

    const lowerLid = new THREE.Mesh(this.lowerLidGeo, lidMat);
    group.add(lowerLid);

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

    // Soft outer contact shadow blending into real skin/lips
    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.58
    });
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.65, 1.75), shadowMat);
    shadow.position.z = -4;
    group.add(shadow);

    // Soft-feathered dark velvety inner mouth cavity (zero hard black edge!)
    const cavity = new THREE.Mesh(
      new THREE.PlaneGeometry(2.12, 2.12),
      new THREE.MeshBasicMaterial({ map: this.featheredCavityTex, transparent: true, depthWrite: false })
    );
    cavity.position.z = -3;
    group.add(cavity);

    // Soft-feathered fleshy lip cushion (fades organically into real lips, ZERO hard edge!)
    const lipMat = new THREE.MeshBasicMaterial({
      map: this.featheredLipTex,
      color: 0xd16e82,
      transparent: true,
      depthWrite: false,
      opacity: 0.94
    });
    const lipPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.38, 2.38), lipMat);
    lipPlane.position.z = 11;
    group.add(lipPlane);

    // Wet bumpy 3D pink upper & lower gum ridges
    const gumMat = new THREE.MeshPhysicalMaterial({
      color: 0xc86274,
      roughness: 0.24,
      metalness: 0.0,
      clearcoat: 0.88,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.2
    });
    const upperGum = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 1.72, 16), gumMat);
    upperGum.rotation.z = Math.PI / 2;
    const lowerGum = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.60, 16), gumMat);
    lowerGum.rotation.z = Math.PI / 2;
    group.add(upperGum, lowerGum);

    // Wet human enamel PBR material
    const toothMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.14,
      metalness: 0.0,
      clearcoat: 0.95,
      clearcoatRoughness: 0.07,
      envMapIntensity: 1.5
    });

    // Metallic 3D orthodontic braces materials (silver brackets + gleaming archwire + colorful ties)
    const metalMat = new THREE.MeshStandardMaterial({
      color: 0xdde3eb,
      roughness: 0.18,
      metalness: 0.92,
      envMapIntensity: 1.6
    });
    const tieColors = [0xff4d94, 0x38b6ff, 0x5ce65c, 0xffb833];

    const upperTeeth = [];
    const upperBrackets = [];
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(this.toothGeo, toothMat);
      const br = new THREE.Mesh(this.bracketGeo, metalMat);
      br.position.set(0, -0.05, 0.36);
      const tie = new THREE.Mesh(
        this.tieGeo,
        new THREE.MeshStandardMaterial({ color: tieColors[i % tieColors.length], roughness: 0.4 })
      );
      tie.position.set(0, 0, 0.14);
      br.add(tie);
      br.visible = false;
      m.add(br);
      group.add(m);
      upperTeeth.push(m);
      upperBrackets.push(br);
    }

    const lowerTeeth = [];
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(this.toothGeo, toothMat);
      group.add(m);
      lowerTeeth.push(m);
    }

    // Gleaming 3D orthodontic archwire curving across upper teeth
    const archWire = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1, 8), metalMat);
    archWire.rotation.z = Math.PI / 2;
    archWire.visible = false;
    group.add(archWire);

    return {
      group, shadow, cavity, lipPlane, lipMat,
      upperGum, lowerGum, gumMat, toothMat,
      upperTeeth, upperBrackets, lowerTeeth, archWire
    };
  }

  createFaceRig() {
    const root = new THREE.Group();
    const leftEye = this.createEyeRig();
    const rightEye = this.createEyeRig();
    const glasses = this.createGlassesRig();
    const mouth = this.createMouthRig();

    // Funny hair piece card (matched to scene lighting via MeshBasicMaterial color tint)
    const hairMat = new THREE.MeshBasicMaterial({
      transparent: true,
      depthWrite: false
    });
    const hairMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), hairMat);
    hairMesh.visible = false;

    root.add(leftEye.group, rightEye.group, glasses.group, mouth.group, hairMesh);
    return { root, leftEye, rightEye, glasses, mouth, hairMesh, hairMat };
  }

  configureVariant(variant) {
    if (this.activeVariantId === variant.id) return;
    this.activeVariantId = variant.id;

    const eCfg = variant.eyes;
    const mCfg = variant.mouth;
    const toothTex = this.getToothTexture(mCfg.toothYellowing || 0.20);

    for (const rig of this.faceRigs) {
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

      rig.glasses.group.visible = eCfg.type === "glasses-doll";
      if (eCfg.glassesColor) rig.glasses.frameMat.color.set(eCfg.glassesColor);

      rig.mouth.gumMat.color.set(mCfg.gumColor);
      rig.mouth.toothMat.map = toothTex;
      rig.mouth.toothMat.needsUpdate = true;

      if (variant.hair) {
        rig.hairMat.map = this.getHairTexture(variant.hair);
        rig.hairMat.needsUpdate = true;
        rig.hairMesh.visible = true;
      } else {
        rig.hairMesh.visible = false;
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

  positionMouth(mouthRig, mCx, mCy, mouthW, openH, angle, jawOpen, mCfg, lipSkinRGB) {
    const halfW = mouthW * 0.5;
    const halfH = Math.max(12, openH * 0.5);
    const layout = mCfg.layout || "full-row";
    const crook = mCfg.crookedness || 0.18;

    mouthRig.group.position.set(mCx, -mCy, 22);
    mouthRig.group.rotation.z = -angle;

    // Soft-feathered lip color blended between real sampled lip/skin tone and warm pink lip tint
    const baseLip = new THREE.Color(mCfg.lipColor || "#C46878");
    const blendAmt = mCfg.lipBlend !== undefined ? mCfg.lipBlend : 0.62;
    mouthRig.lipMat.color.setRGB(
      baseLip.r * blendAmt + lipSkinRGB[0] * (1 - blendAmt),
      baseLip.g * blendAmt + lipSkinRGB[1] * (1 - blendAmt),
      baseLip.b * blendAmt + lipSkinRGB[2] * (1 - blendAmt)
    );

    mouthRig.shadow.scale.set(halfW * 1.12, halfH * 1.25, 1);
    mouthRig.cavity.scale.set(halfW * 0.92, halfH * 0.86, 1);
    mouthRig.lipPlane.scale.set(halfW * 1.06, halfH * 1.08, 1);

    const isOverbite = layout === "overbite";
    const isBraces = layout === "braces";

    // Upper & lower wet pink gums
    mouthRig.upperGum.position.set(0, halfH * (isOverbite ? 0.54 : 0.62), isOverbite ? 4 : 1);
    mouthRig.upperGum.scale.set(halfH * (isOverbite ? 0.66 : 0.52), halfW * 0.74, halfH * 0.42);

    const lowerReveal = clamp(jawOpen * 1.4 + 0.36, 0.36, 1.0);
    mouthRig.lowerGum.position.set(0, -halfH * 0.66, isOverbite ? -2 : 1);
    mouthRig.lowerGum.scale.set(halfH * 0.44 * lowerReveal, halfW * 0.68, halfH * 0.36);

    // Define upper & lower teeth specs for each of the 8+ distinct teeth sets!
    let uSpecs = [];
    let lSpecs = [];

    if (layout === "buck-teeth") {
      // 2 HUGE prominent center buck teeth + smaller flanking teeth
      uSpecs = [
        { t: -0.72, w: 0.75, h: 0.62, z: 0, tilt: -0.05 },
        { t: -0.45, w: 0.82, h: 0.72, z: 1, tilt: -0.04 },
        { t: -0.14, w: 1.38, h: 1.42, z: 6, tilt: 0.05 },  // HUGE left buck incisor
        { t:  0.14, w: 1.38, h: 1.42, z: 6, tilt: -0.05 }, // HUGE right buck incisor
        { t:  0.45, w: 0.82, h: 0.72, z: 1, tilt: 0.04 },
        { t:  0.72, w: 0.75, h: 0.62, z: 0, tilt: 0.05 }
      ];
      lSpecs = [
        { t: -0.42, w: 0.8, h: 0.65 }, { t: -0.14, w: 0.85, h: 0.72 },
        { t:  0.14, w: 0.85, h: 0.72 }, { t:  0.42, w: 0.8, h: 0.65 }
      ];
    } else if (layout === "snaggletooth") {
      // Crooked row with ONE oversized jutting canine snaggletooth sticking out!
      uSpecs = [
        { t: -0.75, w: 0.82, h: 0.78, z: 0, tilt: -0.12 },
        { t: -0.50, w: 0.88, h: 0.86, z: 1, tilt: 0.08 },
        { t: -0.24, w: 0.96, h: 0.95, z: 2, tilt: -0.06 },
        { t:  0.04, w: 0.94, h: 0.90, z: 2, tilt: 0.09 },
        { t:  0.32, w: 1.24, h: 1.48, z: 7, tilt: -0.26 }, // BIG crooked snaggletooth!
        { t:  0.64, w: 0.84, h: 0.76, z: 1, tilt: 0.14 }
      ];
      lSpecs = [
        { t: -0.55, w: 0.85, h: 0.85 },
        { t: -0.22, w: 1.15, h: 1.32, z: 5, tilt: 0.24 }, // Lower jutting snaggle!
        { t:  0.12, w: 0.85, h: 0.78 },
        { t:  0.44, w: 0.85, h: 0.80 }
      ];
    } else if (layout === "baby-teeth") {
      // Tiny widely-spaced baby teeth in prominent pink gums
      uSpecs = [
        { t: -0.60, w: 0.62, h: 0.68, z: 1, tilt: -0.08 },
        { t: -0.16, w: 0.72, h: 0.78, z: 2, tilt: 0.05 },
        { t:  0.32, w: 0.66, h: 0.74, z: 2, tilt: -0.07 },
        { t:  0.68, w: 0.56, h: 0.62, z: 1, tilt: 0.09 }
      ];
      lSpecs = [
        { t: -0.30, w: 0.62, h: 0.68 },
        { t:  0.22, w: 0.62, h: 0.70 }
      ];
    } else if (layout === "huge-chompers") {
      // Giant wall-to-wall oversized blocky dentures
      for (let i = 0; i < 8; i++) {
        const t = ((i + 0.5) / 8) * 2 - 1;
        uSpecs.push({ t: t * 0.92, w: 1.18, h: 1.28, z: 4, tilt: hash1(i, 9) * 0.05 });
      }
      for (let i = 0; i < 7; i++) {
        const t = ((i + 0.5) / 7) * 2 - 1;
        lSpecs.push({ t: t * 0.88, w: 1.12, h: 1.12, z: 2 });
      }
    } else if (layout === "missing-front") {
      // Big hilarious gap where the 2 center front teeth are knocked out!
      uSpecs = [
        { t: -0.80, w: 0.88, h: 0.88, z: 1, tilt: -0.06 },
        { t: -0.56, w: 0.94, h: 0.96, z: 2, tilt: -0.04 },
        { t: -0.34, w: 0.96, h: 1.02, z: 2, tilt: 0.06 },
        // Center -0.15 .. +0.15 completely MISSING!
        { t:  0.34, w: 0.96, h: 1.02, z: 2, tilt: -0.06 },
        { t:  0.56, w: 0.94, h: 0.96, z: 2, tilt: 0.04 },
        { t:  0.80, w: 0.88, h: 0.88, z: 1, tilt: 0.06 }
      ];
      for (let i = 0; i < 6; i++) {
        const t = ((i + 0.5) / 6) * 2 - 1;
        lSpecs.push({ t: t * 0.82, w: 0.88, h: 0.82 });
      }
    } else if (layout === "overbite") {
      // Dramatic forward-jutting upper arch over recessed small lower teeth
      for (let i = 0; i < 8; i++) {
        const t = ((i + 0.5) / 8) * 2 - 1;
        const centerBoost = 1.0 + (1 - Math.abs(t)) * 0.30;
        uSpecs.push({ t: t * 0.90, w: 1.05, h: 1.18 * centerBoost, z: 7, tilt: hash1(i, 19) * 0.08, pitch: 0.24 });
      }
      for (let i = 0; i < 6; i++) {
        const t = ((i + 0.5) / 6) * 2 - 1;
        lSpecs.push({ t: t * 0.72, w: 0.76, h: 0.65, z: -2 });
      }
    } else if (layout === "gap-tooth") {
      // Classic wide diastema gap right between the 2 front incisors
      uSpecs = [
        { t: -0.82, w: 0.85, h: 0.85, z: 1 },
        { t: -0.58, w: 0.92, h: 0.95, z: 2 },
        { t: -0.34, w: 0.96, h: 1.00, z: 2 },
        { t: -0.17, w: 1.04, h: 1.08, z: 3, tilt: -0.05 }, // Left of center gap
        { t:  0.17, w: 1.04, h: 1.08, z: 3, tilt:  0.05 }, // Right of center gap
        { t:  0.34, w: 0.96, h: 1.00, z: 2 },
        { t:  0.58, w: 0.92, h: 0.95, z: 2 },
        { t:  0.82, w: 0.85, h: 0.85, z: 1 }
      ];
      for (let i = 0; i < 6; i++) {
        const t = ((i + 0.5) / 6) * 2 - 1;
        lSpecs.push({ t: t * 0.80, w: 0.86, h: 0.82 });
      }
    } else {
      // "full-row" or "braces"
      const uCount = isBraces ? 8 : (mCfg.upperTeethCount || 8);
      const lCount = isBraces ? 6 : (mCfg.lowerTeethCount || 6);
      for (let i = 0; i < uCount; i++) {
        const t = ((i + 0.5) / uCount) * 2 - 1;
        uSpecs.push({
          t: t * 0.88,
          w: 0.95 * (1.12 - Math.abs(t) * 0.24),
          h: 1.0 * (1.0 - t * t * 0.18),
          z: 2,
          tilt: hash1(i, 31) * crook * 0.24
        });
      }
      for (let i = 0; i < lCount; i++) {
        const t = ((i + 0.5) / lCount) * 2 - 1;
        lSpecs.push({
          t: t * 0.82,
          w: 0.88 * (1.08 - Math.abs(t) * 0.20),
          h: 0.88 * (1.0 - t * t * 0.16)
        });
      }
    }

    const uArcW = mouthW * 0.78;
    const baseCellW = uArcW / Math.max(6, uSpecs.length);
    const baseUToothH = clamp(mouthW * 0.165, halfH * 0.50, halfH * 0.96);

    mouthRig.upperTeeth.forEach((mesh, idx) => {
      const br = mouthRig.upperBrackets[idx];
      if (idx >= uSpecs.length) {
        mesh.visible = false;
        br.visible = false;
        return;
      }
      const sp = uSpecs[idx];
      mesh.visible = true;
      br.visible = isBraces;

      const norm = Math.abs(sp.t);
      const tw = baseCellW * (sp.w || 1.0);
      const th = baseUToothH * (sp.h || 1.0) * (1 + hash1(idx, 13) * crook * 0.18);
      const x = sp.t * uArcW * 0.5;
      const y = halfH * (isOverbite ? 0.52 : 0.58) - th * 0.44 + norm * norm * halfH * 0.15;
      const z = (1 - norm * norm) * halfH * 0.18 + (sp.z || 2);

      mesh.position.set(x, y, z);
      mesh.scale.set(tw, th, tw * 0.70);
      mesh.rotation.set(sp.pitch || 0.08, sp.t * 0.40, sp.tilt || 0);
    });

    // Show & position metallic archwire for braces!
    mouthRig.archWire.visible = isBraces;
    if (isBraces) {
      mouthRig.archWire.position.set(0, halfH * 0.58 - baseUToothH * 0.46, halfH * 0.22 + 5.5);
      mouthRig.archWire.scale.set(baseUToothH * 0.55, uArcW * 0.92, baseUToothH * 0.55);
    }

    const lArcW = mouthW * 0.72;
    const baseLCellW = lArcW / Math.max(6, lSpecs.length);
    const baseLToothH = clamp(mouthW * 0.13, halfH * 0.34, halfH * 0.76) * lowerReveal;

    mouthRig.lowerTeeth.forEach((mesh, idx) => {
      if (idx >= lSpecs.length) {
        mesh.visible = false;
        return;
      }
      const sp = lSpecs[idx];
      mesh.visible = true;
      const norm = Math.abs(sp.t);
      const tw = baseLCellW * (sp.w || 1.0);
      const th = baseLToothH * (sp.h || 1.0);
      const x = sp.t * lArcW * 0.5;
      const y = -halfH * 0.62 + th * 0.40 - norm * norm * halfH * 0.12;
      const z = (1 - norm * norm) * halfH * 0.14 + (sp.z || 0);

      mesh.position.set(x, y, z);
      mesh.scale.set(tw, th, tw * 0.66);
      mesh.rotation.set(-0.08, sp.t * 0.36, sp.tilt || (hash1(idx, 59) * crook * 0.20));
    });
  }

  positionHairPiece(hairMesh, hairMat, hairCfg, lm, toScreen, headAngle, sceneLighting) {
    const crown = toScreen(lm[10]);
    const chin = toScreen(lm[152]);
    const lSide = toScreen(lm[234]);
    const rSide = toScreen(lm[454]);

    const faceH = Math.max(60, Math.hypot(chin.x - crown.x, chin.y - crown.y));
    const faceW = Math.max(60, Math.hypot(rSide.x - lSide.x, rSide.y - lSide.y));
    const ux = Math.sin(headAngle);
    const uy = -Math.cos(headAngle);

    // Match hair brightness & color temperature to live scene lighting!
    if (sceneLighting) {
      const b = clamp(sceneLighting.brightness * 0.96, 0.68, 1.25);
      hairMat.color.setRGB(
        clamp(sceneLighting.tint[0] * b, 0, 1.15),
        clamp(sceneLighting.tint[1] * b, 0, 1.15),
        clamp(sceneLighting.tint[2] * b, 0, 1.15)
      );
    }

    let sizeW = faceW * 1.35;
    let sizeH = faceH * 1.15;
    let lift = faceH * 0.30;
    let z = 30;

    if (hairCfg.type === "mohawk") {
      sizeW = faceW * 1.12;
      sizeH = faceH * 1.22;
      lift = faceH * 0.50;
    } else if (hairCfg.type === "rooster-crest") {
      sizeW = faceW * 1.26;
      sizeH = faceH * 1.18;
      lift = faceH * 0.48;
    } else if (hairCfg.type === "spiky-tuft") {
      sizeW = faceW * 1.30;
      sizeH = faceH * 1.08;
      lift = faceH * 0.46;
    } else if (hairCfg.type === "pigtails") {
      sizeW = faceW * 1.42;
      sizeH = faceH * 1.18;
      lift = faceH * 0.12;
      z = 18;
    } else if (hairCfg.type === "comb-over") {
      sizeW = faceW * 1.22;
      sizeH = faceH * 0.90;
      lift = faceH * 0.18;
      z = 32;
    } else if (hairCfg.type === "clown-fringe") {
      sizeW = faceW * 1.38;
      sizeH = faceH * 1.10;
      lift = faceH * 0.06;
      z = 18;
    } else if (hairCfg.type === "bowl-cut") {
      sizeW = faceW * 1.56;
      sizeH = faceH * 1.24;
      lift = faceH * 0.10;
      z = 36;
    }

    hairMesh.position.set(crown.x + ux * lift, -(crown.y + uy * lift), z);
    hairMesh.rotation.z = -headAngle;
    hairMesh.scale.set(sizeW, sizeH, 1);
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

      const browPt = toScreen(lm[105]);
      const skinRGB = sampleCanvasSkinRGB(stageCtx, browPt.x, browPt.y, stageW, stageH);

      const blinkL = bs.eyeBlinkLeft || 0;
      const blinkR = bs.eyeBlinkRight || 0;
      const lookX = ((bs.eyeLookOutLeft || 0) - (bs.eyeLookInLeft || 0)) * 0.45;
      const lookY = ((bs.eyeLookDownLeft || 0) - (bs.eyeLookUpLeft || 0)) * 0.35;

      const lRad = baseEyeR * eCfg.leftScale;
      const rRad = baseEyeR * eCfg.rightScale;

      rig.leftEye.group.position.set(lCx, -lCy, 40);
      rig.leftEye.group.rotation.z = -headAngle;
      rig.leftEye.group.scale.set(lRad * 1.08, lRad * 0.96, lRad);
      if (eCfg.type !== "buttons") {
        const gx = clamp(lookX + (eCfg.leftGazeBias?.x || 0), -0.35, 0.35);
        const gy = clamp(lookY + (eCfg.leftGazeBias?.y || 0), -0.30, 0.30);
        rig.leftEye.ballPivot.rotation.set(gy * 0.85, gx * 0.95, 0);
        const droopL = clamp((eCfg.droopLeft || 0.25) + blinkL * (1.0 - (eCfg.droopLeft || 0.25)), 0.08, 1.02);
        rig.leftEye.upperLidPivot.rotation.x = -0.78 + droopL * 1.45;
        rig.leftEye.lidMat.color.setRGB(skinRGB[0] * 0.72, skinRGB[1] * 0.72, skinRGB[2] * 0.72);
      } else {
        rig.leftEye.buttonMesh.rotation.set(0.08, -0.10, 0.15);
      }

      rig.rightEye.group.position.set(rCx, -rCy, 40);
      rig.rightEye.group.rotation.z = -headAngle;
      rig.rightEye.group.scale.set(rRad * 1.08, rRad * 0.96, rRad);
      if (eCfg.type !== "buttons") {
        const gx = clamp(lookX + (eCfg.rightGazeBias?.x || 0), -0.35, 0.35);
        const gy = clamp(lookY + (eCfg.rightGazeBias?.y || 0), -0.30, 0.30);
        rig.rightEye.ballPivot.rotation.set(gy * 0.85, gx * 0.95, 0);
        const droopR = clamp((eCfg.droopRight || 0.35) + blinkR * (1.0 - (eCfg.droopRight || 0.35)), 0.08, 1.02);
        rig.rightEye.upperLidPivot.rotation.x = -0.78 + droopR * 1.45;
        rig.rightEye.lidMat.color.setRGB(skinRGB[0] * 0.72, skinRGB[1] * 0.72, skinRGB[2] * 0.72);
      } else {
        rig.rightEye.buttonMesh.rotation.set(-0.06, 0.12, -0.22);
      }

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

      const mA = toScreen(lm[61]);
      const mB = toScreen(lm[291]);
      const mLeft = mA.x <= mB.x ? mA : mB;
      const mRight = mA.x <= mB.x ? mB : mA;
      const mTop = toScreen(lm[13]);
      const mBot = toScreen(lm[14]);
      const lipSamplePt = toScreen(lm[17]);
      const lipSkinRGB = sampleCanvasSkinRGB(stageCtx, lipSamplePt.x, lipSamplePt.y, stageW, stageH);

      const mCx = (mLeft.x + mRight.x) * 0.5;
      const mCy = (mTop.y + mBot.y) * 0.5;
      const realMouthW = Math.max(26, Math.hypot(mRight.x - mLeft.x, mRight.y - mLeft.y));
      const mouthAngle = Math.atan2(mRight.y - mLeft.y, mRight.x - mLeft.x);
      const jawOpen = bs.jawOpen || 0;

      const mouthW = realMouthW * mCfg.widthScale;
      const openRatio = mCfg.minOpenRatio + jawOpen * (mCfg.maxOpenRatio - mCfg.minOpenRatio);
      const openH = mouthW * openRatio;

      this.positionMouth(rig.mouth, mCx, mCy, mouthW, openH, mouthAngle, jawOpen, mCfg, lipSkinRGB);

      if (variant.hair && rig.hairMesh.visible) {
        this.positionHairPiece(rig.hairMesh, rig.hairMat, variant.hair, lm, toScreen, headAngle, sceneLighting);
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
