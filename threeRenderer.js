/**
 * Photorealistic Three.js 3D PBR Face Overlay Renderer
 * - Lit 3D glass/doll eyeballs with Studio Ring-Light Environment Map (PMREMGenerator)
 *   + 3D curved skin/fur-matched eyelids (blink tracking) + optional fuzzy plush eye rims (Unicorn).
 * - Lit 3D beveled sewing buttons + 3D round glasses + 3D pearlescent spiral Unicorn horn.
 * - 14 distinct 3D teeth sets: unicorn-scattered, rabbit-gap, braces, single-giant,
 *   jack-o-lantern, shark-teeth, double-row, vampire-fangs, baby-teeth, gold-teeth,
 *   huge-chompers, snaggletooth, overbite, missing-front (plus buck-teeth & full-row).
 * - Real-time tongue-out detection (blendshape + pink tongue pixel check): parts lower teeth
 *   & cavity so the kid's real tongue shows naturally beneath upper teeth, or extends a
 *   glossy wet 3D Fuggler tongue on looks with fugglerTongue: true.
 */

import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import {
  createDollEyeTexture,
  createButtonTextures,
  createToothEnamelTexture,
  createContactShadowTexture,
  createFeatheredLipTexture,
  createFeatheredCavityTexture,
  createUnicornHornTexture,
  createFuzzyEyeRimTexture,
  createRottenToothTexture,
  createWetTongueTexture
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

function createFangToothGeometry() {
  // Sharp glossy vampire fang pointing downward (-Y)
  const geo = new THREE.ConeGeometry(0.46, 1.18, 16, 6);
  geo.rotateX(Math.PI); // point down
  geo.scale(1.0, 1.0, 0.68);
  geo.computeVertexNormals();
  return geo;
}

function createSharkToothGeometry() {
  // Razor-sharp triangular shark tooth pointing downward (-Y)
  const geo = new THREE.ConeGeometry(0.54, 1.05, 4, 4);
  geo.rotateY(Math.PI / 4);
  geo.rotateX(Math.PI);
  geo.scale(1.05, 1.0, 0.42);
  geo.computeVertexNormals();
  return geo;
}

function createUnicornHornGeometry() {
  // True 3D twisted spiral unicorn horn pointing upward (+Y)
  const geo = new THREE.ConeGeometry(1.0, 3.3, 40, 36, false);
  geo.translate(0, 1.65, 0); // base at y=0, tip at y=3.3
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const yNorm = clamp(y / 3.3, 0, 1);
    const r = Math.hypot(x, z);
    if (r > 0.001) {
      const theta = Math.atan2(z, x);
      // 3-start helical spiral ridges that taper toward the tip
      const spiral = Math.sin(theta * 3.0 + yNorm * 15.0) * 0.14 * (1.0 - yNorm * 0.65);
      // Softly round/tuck the very bottom rim so there is no flat cone cut
      const baseRound = yNorm < 0.10 ? 0.78 + (yNorm / 0.10) * 0.22 : 1.0;
      const scaleR = ((r + spiral) * baseRound) / r;
      x *= scaleR;
      z *= scaleR;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createWetTongueGeometry() {
  // Smooth curved fleshy 3D Fuggler tongue extending outward (+Z) and downward (-Y)
  const geo = new THREE.SphereGeometry(1, 24, 20);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    // Flatten top-to-bottom, elongate downward, curl tip slightly forward
    x *= 0.85 * (1.0 - Math.max(0, -y) * 0.28);
    y = (y - 1.0) * 0.95; // extends from y=0 down to y=-1.9
    const downT = clamp(-y / 1.9, 0, 1);
    z = z * 0.34 + Math.sin(downT * Math.PI * 0.75) * 0.55;
    // Slight center crease
    if (z > 0) z -= Math.exp(-x * x * 18.0) * 0.09;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}


/**
 * 3D Boxy Fuggler Bald Skull-Cap Mesh:
 * Flat top, squared-off top corners, smooth 3D forehead/temple curvature,
 * and subtle ambient-occlusion darkening at the left/right temple edges.
 */
function createBoxySkullCapGeometry() {
  const segX = 44;
  const segY = 32;
  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];

  const smoothstep = (e0, e1, x) => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };

  for (let iy = 0; iy <= segY; iy++) {
    const v = iy / segY; // 0 = lower forehead (blend edge), 1 = flat boxy crown top
    const ny = -0.46 + v * 1.46; // [-0.46 .. +1.0]

    for (let ix = 0; ix <= segX; ix++) {
      const u = ix / segX; // 0 = left temple, 1 = right temple
      const nx = u * 2.0 - 1.0; // [-1 .. +1]

      // Superellipse boxy shape for upper skull (flat top + squared-off corners)
      const ax = Math.abs(nx);
      const ay = Math.max(0, ny);
      const p = 4.4;
      const superR = Math.pow(Math.pow(ax, p) + Math.pow(ay, p), 1.0 / p);

      // Pull outer rim cleanly onto a rounded-rectangle contour
      let px = nx;
      let py = ny;
      if (superR > 1.0) {
        const inv = 1.0 / superR;
        px = nx * inv;
        py = ny * inv;
      }

      // 3D dome depth: projects forward in forehead, curves smoothly over boxy top & temples
      const domeDist = Math.min(1.0, Math.hypot(px * 0.92, Math.max(0, py) * 0.92));
      const boxDepth = Math.sqrt(Math.max(0.02, 1.0 - domeDist * domeDist * 0.88));
      const pz = boxDepth * 0.56;

      positions.push(px, py, pz);
      uvs.push(u, v);

      // Natural temple-edge darkening + gentle 3D crown roll-off so cap hugs head realistically
      const templeAO = 1.0 - 0.24 * smoothstep(0.54, 1.0, Math.abs(px));
      const topAO = 1.0 - 0.14 * smoothstep(0.74, 1.0, Math.max(0, py));
      const rimAO = 1.0 - 0.12 * smoothstep(0.72, 1.0, superR);
      const shade = templeAO * topAO * rimAO;
      colors.push(shade, shade, shade);
    }
  }

  for (let iy = 0; iy < segY; iy++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iy * (segX + 1) + ix;
      const b = a + 1;
      const c = a + (segX + 1);
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Wide soft hairline gradient alpha map (flipY = true: top of canvas = crown, bottom = lower forehead).
 */
function createBaldFeatherAlphaTexture() {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(size, size);
  const data = img.data;

  const smoothstep = (e0, e1, x) => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };

  for (let py = 0; py < size; py++) {
    const v = 1.0 - py / (size - 1); // 1 = top crown, 0 = bottom lower forehead
    for (let px = 0; px < size; px++) {
      const u = px / (size - 1);
      const nx = u * 2.0 - 1.0;

      // Wide, ultra-smooth hairline feather across the forehead (no tonal step!)
      const bottomFeather = smoothstep(0.02, 0.44, v);
      // Soft feather along lower temple sides so it melts into real temples
      const lowerSideMask = 1.0 - smoothstep(0.32, 0.68, v);
      const sideFeather = 1.0 - smoothstep(0.76 - lowerSideMask * 0.14, 0.99, Math.abs(nx));
      // Crisp yet anti-aliased top boxy edge
      const topEdge = 1.0 - smoothstep(0.955, 1.0, v);

      const alpha = Math.max(0, Math.min(1, bottomFeather * sideFeather * topEdge));
      const val = Math.round(alpha * 255);
      const idx = (py * size + px) * 4;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Subtle procedural skin pore bump map for photoreal 3D bald scalp sheen.
 */
function createSkinPoreBumpTexture() {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(size, size);
  const data = img.data;

  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < size * size; i++) {
    const fine = (rand() - 0.5) * 48;
    const v = Math.max(0, Math.min(255, Math.round(128 + fine)));
    const p = i * 4;
    data[p] = v;
    data[p + 1] = v;
    data[p + 2] = v;
    data[p + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  return tex;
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
    this.unicornHornTex = createUnicornHornTexture();
    this.rottenToothTex = createRottenToothTexture();
    this.wetTongueTex = createWetTongueTexture();

    this.sphereGeo = new THREE.SphereGeometry(1, 36, 28);
    this.upperLidGeo = new THREE.SphereGeometry(1.045, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52);
    this.lowerLidGeo = new THREE.SphereGeometry(1.042, 32, 16, 0, Math.PI * 2, Math.PI * 0.72, Math.PI * 0.28);
    this.toothGeo = createRoundedToothGeometry();
    this.fangGeo = createFangToothGeometry();
    this.sharkGeo = createSharkToothGeometry();
    this.hornGeo = createUnicornHornGeometry();
    this.tongueGeo = createWetTongueGeometry();
    this.baldCapGeo = createBoxySkullCapGeometry();
    this.baldAlphaTex = createBaldFeatherAlphaTexture();
    this.baldPoreBumpTex = createSkinPoreBumpTexture();
    this.buttonGeo = new THREE.CylinderGeometry(1, 1.03, 0.26, 36);
    this.buttonGeo.rotateX(Math.PI / 2);
    this.bracketGeo = new THREE.BoxGeometry(0.42, 0.34, 0.26);
    this.tieGeo = new THREE.TorusGeometry(0.18, 0.06, 8, 16);

    this.eyeTexCache = new Map();
    this.buttonTexCache = new Map();
    this.toothTexCache = new Map();
    this.hairTexCache = new Map();
    this.rimTexCache = new Map();

    this.tongueScores = [0, 0];

    this.faceRigs = [this.createFaceRig(), this.createFaceRig()];
    this.faceRigs.forEach((rig) => {
      rig.root.visible = false;
      this.scene.add(rig.root);
    });
    this.activeVariantId = null;
  }

  getLastTongueScore() {
    return this.tongueScores[0] || 0;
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

  getFuzzyRimTexture(hex) {
    if (!this.rimTexCache.has(hex)) {
      this.rimTexCache.set(hex, createFuzzyEyeRimTexture(hex));
    }
    return this.rimTexCache.get(hex);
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

    // Optional fuzzy plush stitched eye rim (Unicorn Fuggler)
    const rimMat = new THREE.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      opacity: 0.96
    });
    const rimMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.95, 2.95), rimMat);
    rimMesh.position.z = 0.85;
    rimMesh.visible = false;
    group.add(rimMesh);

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

    return { group, shadow, rimMesh, rimMat, ballPivot, ballMat, upperLidPivot, lowerLid, lidMat, buttonMesh, buttonMat };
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

  createHornRig() {
    const group = new THREE.Group();
    const baseShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 2.2),
      new THREE.MeshBasicMaterial({
        map: this.contactShadowTex,
        color: 0xd96cb8,
        transparent: true,
        depthWrite: false,
        opacity: 0.65
      })
    );
    baseShadow.position.set(0, 0.15, -0.4);
    group.add(baseShadow);

    const hornMat = new THREE.MeshPhysicalMaterial({
      map: this.unicornHornTex,
      color: 0xffd8f0,
      roughness: 0.12,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      iridescence: 0.85,
      iridescenceIOR: 1.4,
      envMapIntensity: 1.9
    });
    const mesh = new THREE.Mesh(this.hornGeo, hornMat);
    mesh.rotation.x = 0.18;
    group.add(mesh);
    group.visible = false;
    return { group, mesh, hornMat };
  }

  createMouthRig() {
    const group = new THREE.Group();

    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.58
    });
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.65, 1.75), shadowMat);
    shadow.position.z = -4;
    group.add(shadow);

    const cavity = new THREE.Mesh(
      new THREE.PlaneGeometry(2.12, 2.12),
      new THREE.MeshBasicMaterial({ map: this.featheredCavityTex, transparent: true, depthWrite: false })
    );
    cavity.position.z = -3;
    group.add(cavity);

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

    // Tooth materials: normal ivory enamel, 24k gleaming gold, rotten jack-o-lantern
    const toothMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.14,
      metalness: 0.0,
      clearcoat: 0.95,
      clearcoatRoughness: 0.07,
      envMapIntensity: 1.5
    });
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: 0xffc840,
      roughness: 0.14,
      metalness: 0.96,
      clearcoat: 0.85,
      clearcoatRoughness: 0.08,
      envMapIntensity: 2.1
    });
    const rottenMat = new THREE.MeshPhysicalMaterial({
      map: this.rottenToothTex,
      color: 0xd9c282,
      roughness: 0.36,
      metalness: 0.0,
      clearcoat: 0.55,
      clearcoatRoughness: 0.22,
      envMapIntensity: 1.1
    });

    // Metallic 3D orthodontic braces materials
    const metalMat = new THREE.MeshStandardMaterial({
      color: 0xdde3eb,
      roughness: 0.18,
      metalness: 0.92,
      envMapIntensity: 1.6
    });
    const tieColors = [0xff4d94, 0x38b6ff, 0x5ce65c, 0xffb833];

    const upperTeeth = [];
    const upperBrackets = [];
    for (let i = 0; i < 12; i++) {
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

    // Second inner row for double-row teeth!
    const upperTeeth2 = [];
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(this.toothGeo, toothMat);
      m.visible = false;
      group.add(m);
      upperTeeth2.push(m);
    }

    const lowerTeeth = [];
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(this.toothGeo, toothMat);
      group.add(m);
      lowerTeeth.push(m);
    }

    const lowerTeeth2 = [];
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(this.toothGeo, toothMat);
      m.visible = false;
      group.add(m);
      lowerTeeth2.push(m);
    }

    const archWire = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1, 8), metalMat);
    archWire.rotation.z = Math.PI / 2;
    archWire.visible = false;
    group.add(archWire);

    // Optional photoreal 3D glossy wet pink Fuggler tongue!
    const tongueMat = new THREE.MeshPhysicalMaterial({
      map: this.wetTongueTex,
      color: 0xff8ea6,
      roughness: 0.16,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.65
    });
    const tongueMesh = new THREE.Mesh(this.tongueGeo, tongueMat);
    tongueMesh.visible = false;
    group.add(tongueMesh);

    return {
      group, shadow, cavity, lipPlane, lipMat,
      upperGum, lowerGum, gumMat,
      toothMat, goldMat, rottenMat,
      upperTeeth, upperBrackets, upperTeeth2,
      lowerTeeth, lowerTeeth2, archWire,
      tongueMesh
    };
  }


  createBaldCapRig() {
    const group = new THREE.Group();
    const skinCanvas = document.createElement("canvas");
    skinCanvas.width = 64;
    skinCanvas.height = 64;
    const skinCtx = skinCanvas.getContext("2d", { willReadFrequently: true });
    skinCtx.fillStyle = "#c89b7b";
    skinCtx.fillRect(0, 0, 64, 64);

    const skinTex = new THREE.CanvasTexture(skinCanvas);
    skinTex.colorSpace = THREE.SRGBColorSpace;
    skinTex.wrapS = THREE.MirroredRepeatWrapping;
    skinTex.wrapT = THREE.MirroredRepeatWrapping;

    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0.58, 0.56, 0.54),
      map: skinTex,
      alphaMap: this.baldAlphaTex,
      bumpMap: this.baldPoreBumpTex,
      bumpScale: 0.42,
      vertexColors: true,
      roughness: 0.50,
      metalness: 0.0,
      clearcoat: 0.12,
      clearcoatRoughness: 0.58,
      transparent: true,
      depthWrite: false
    });

    const mesh = new THREE.Mesh(this.baldCapGeo, mat);
    mesh.renderOrder = 1;
    group.add(mesh);
    group.visible = false;

    return {
      group,
      mesh,
      mat,
      skinCanvas,
      skinCtx,
      skinTex,
      smoothedRGB: [0.72, 0.56, 0.46],
      sampleTick: 0
    };
  }

  sampleForeheadPatch(stageCtx, lm, toScreen, stageW, stageH, baldRig) {
    baldRig.sampleTick++;
    if (baldRig.sampleTick % 3 !== 1 && baldRig.sampleTick > 5) return;

    const browMid = toScreen(lm[9]);
    const foreMid = toScreen(lm[151]);
    const lFore = toScreen(lm[108]);
    const rFore = toScreen(lm[337]);

    // Sample cleanly between brows and mid-forehead so we never pull hair pixels
    const cx = (browMid.x + foreMid.x) * 0.5;
    const cy = browMid.y * 0.48 + foreMid.y * 0.52;
    const spanW = Math.max(18, Math.min(72, Math.hypot(rFore.x - lFore.x, rFore.y - lFore.y) * 0.72));
    const spanH = Math.max(12, Math.min(44, Math.hypot(foreMid.x - browMid.x, foreMid.y - browMid.y) * 0.72));

    const sx = Math.max(0, Math.min(stageW - 4, Math.round(cx - spanW * 0.5)));
    const sy = Math.max(0, Math.min(stageH - 4, Math.round(cy - spanH * 0.5)));
    const sw = Math.max(4, Math.min(stageW - sx, Math.round(spanW)));
    const sh = Math.max(4, Math.min(stageH - sy, Math.round(spanH)));

    try {
      const patch = stageCtx.getImageData(sx, sy, sw, sh);
      const pd = patch.data;

      // Compute median-filtered forehead skin color histogram (reject dark hair outliers)
      const lumas = [];
      for (let i = 0; i < pd.length; i += 4) {
        lumas.push(0.299 * pd[i] + 0.587 * pd[i + 1] + 0.114 * pd[i + 2]);
      }
      const sortedL = lumas.slice().sort((a, b) => a - b);
      const medianL = sortedL[Math.floor(sortedL.length * 0.55)] || 128;
      const minKeepL = medianL * 0.62;

      let rSum = 0, gSum = 0, bSum = 0, cnt = 0;
      for (let i = 0; i < pd.length; i += 4) {
        const l = lumas[i >> 2];
        if (l >= minKeepL) {
          rSum += pd[i];
          gSum += pd[i + 1];
          bSum += pd[i + 2];
          cnt++;
        }
      }
      if (cnt < 4) return;

      const mr = rSum / cnt / 255;
      const mg = gSum / cnt / 255;
      const mb = bSum / cnt / 255;

      const a = baldRig.sampleTick <= 4 ? 0.72 : 0.25;
      baldRig.smoothedRGB[0] = baldRig.smoothedRGB[0] * (1 - a) + mr * a;
      baldRig.smoothedRGB[1] = baldRig.smoothedRGB[1] * (1 - a) + mg * a;
      baldRig.smoothedRGB[2] = baldRig.smoothedRGB[2] * (1 - a) + mb * a;

      const baseR = Math.round(baldRig.smoothedRGB[0] * 255);
      const baseG = Math.round(baldRig.smoothedRGB[1] * 255);
      const baseB = Math.round(baldRig.smoothedRGB[2] * 255);

      // Build seamless 64x64 forehead texture preserving real skin micro-variation + pores
      const sctx = baldRig.skinCtx;
      const out = sctx.createImageData(64, 64);
      const od = out.data;

      for (let y = 0; y < 64; y++) {
        // Mirror-tile coordinates so there are zero tile seams
        const fy = y < 32 ? y / 31 : (63 - y) / 31;
        const py = Math.min(sh - 1, Math.floor(fy * (sh - 1)));
        for (let x = 0; x < 64; x++) {
          const fx = x < 32 ? x / 31 : (63 - x) / 31;
          const px = Math.min(sw - 1, Math.floor(fx * (sw - 1)));
          const srcIdx = (py * sw + px) * 4;
          const l = lumas[py * sw + px];

          // Extract high-frequency forehead skin texture delta around the patch mean
          let dr = 0, dg = 0, db = 0;
          if (l >= minKeepL) {
            dr = (pd[srcIdx] - rSum / cnt) * 0.42;
            dg = (pd[srcIdx + 1] - gSum / cnt) * 0.42;
            db = (pd[srcIdx + 2] - bSum / cnt) * 0.42;
          }

          const dstIdx = (y * 64 + x) * 4;
          od[dstIdx] = Math.max(0, Math.min(255, Math.round(baseR + dr)));
          od[dstIdx + 1] = Math.max(0, Math.min(255, Math.round(baseG + dg)));
          od[dstIdx + 2] = Math.max(0, Math.min(255, Math.round(baseB + db)));
          od[dstIdx + 3] = 255;
        }
      }
      sctx.putImageData(out, 0, 0);
      baldRig.skinTex.needsUpdate = true;

      // Keep emissive at 0 and calibrate albedo gain so lit 3D dome matches live forehead luminance!
      baldRig.mat.emissive.setRGB(0, 0, 0);
      const lumGain = 0.56;
      baldRig.mat.color.setRGB(lumGain, lumGain * 0.98, lumGain * 0.96);
    } catch {
      // Keep last valid forehead patch
    }
  }

  positionBaldCap(baldRig, lm, toScreen, headAngle, variant, furOn, stageCtx, stageW, stageH) {
    const showBald = Boolean(variant.bald && !furOn);
    baldRig.group.visible = showBald;
    if (!showBald) return;

    this.sampleForeheadPatch(stageCtx, lm, toScreen, stageW, stageH, baldRig);

    const browMid = toScreen(lm[9]);
    const foreTop = toScreen(lm[10]);
    const chin = toScreen(lm[152]);
    const lTemple = toScreen(lm[54]);
    const rTemple = toScreen(lm[284]);
    const lCheek = toScreen(lm[234]);
    const rCheek = toScreen(lm[454]);

    const faceH = Math.max(60, Math.hypot(chin.x - foreTop.x, chin.y - foreTop.y));
    const templeW = Math.max(50, Math.hypot(rTemple.x - lTemple.x, rTemple.y - lTemple.y));
    const cheekW = Math.max(50, Math.hypot(rCheek.x - lCheek.x, rCheek.y - lCheek.y));

    const box = (variant.warp && variant.warp.box) || {};
    const boxW = box.boxWidth ?? 1.04;
    const boxH = box.boxHeight ?? 1.08;

    // Slightly larger than real cranium (covers hair mask + margin) with crisp boxy flat-top silhouette
    const capHalfW = Math.max(templeW * 0.62, cheekW * 0.56) * Math.max(0.96, Math.min(1.12, boxW));
    const capH = faceH * 0.44 * Math.max(0.94, Math.min(1.10, boxH));

    // Anchor at upper-mid forehead so wide feathered edge melts seamlessly above the brows
    const anchorX = (lTemple.x + rTemple.x) * 0.5;
    const anchorY = browMid.y * 0.22 + foreTop.y * 0.78;

    baldRig.group.position.set(anchorX, -anchorY, 4);
    baldRig.group.rotation.z = -headAngle;
    baldRig.mesh.scale.set(capHalfW, capH, capHalfW * 0.65);
  }

  createFaceRig() {
    const root = new THREE.Group();
    const leftEye = this.createEyeRig();
    const rightEye = this.createEyeRig();
    const glasses = this.createGlassesRig();
    const horn = this.createHornRig();
    const mouth = this.createMouthRig();
    const baldCap = this.createBaldCapRig();

    const hairMat = new THREE.MeshBasicMaterial({
      transparent: true,
      depthWrite: false
    });
    const hairMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), hairMat);
    hairMesh.visible = false;

    root.add(baldCap.group, leftEye.group, rightEye.group, glasses.group, horn.group, mouth.group, hairMesh);
    return { root, baldCap, leftEye, rightEye, glasses, horn, mouth, hairMesh, hairMat };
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
        rig.leftEye.rimMesh.visible = false;
        rig.leftEye.buttonMesh.visible = true;
        rig.leftEye.buttonMat.map = lTex.map;
        rig.leftEye.buttonMat.bumpMap = lTex.bumpMap;
        rig.leftEye.buttonMat.needsUpdate = true;

        rig.rightEye.ballPivot.visible = false;
        rig.rightEye.upperLidPivot.visible = false;
        rig.rightEye.lowerLid.visible = false;
        rig.rightEye.rimMesh.visible = false;
        rig.rightEye.buttonMesh.visible = true;
        rig.rightEye.buttonMat.map = rTex.map;
        rig.rightEye.buttonMat.bumpMap = rTex.bumpMap;
        rig.rightEye.buttonMat.needsUpdate = true;
      } else {
        const eyeTex = this.getEyeTexture(eCfg.irisColor, eCfg.irisHighlight);
        const rimTex = eCfg.rimColor ? this.getFuzzyRimTexture(eCfg.rimColor) : null;
        for (const eye of [rig.leftEye, rig.rightEye]) {
          eye.ballPivot.visible = true;
          eye.upperLidPivot.visible = true;
          eye.lowerLid.visible = true;
          eye.buttonMesh.visible = false;
          eye.ballMat.map = eyeTex;
          eye.ballMat.needsUpdate = true;
          if (rimTex) {
            eye.rimMesh.visible = true;
            eye.rimMat.map = rimTex;
            eye.rimMat.needsUpdate = true;
          } else {
            eye.rimMesh.visible = false;
          }
        }
      }

      rig.glasses.group.visible = eCfg.type === "glasses-doll";
      if (eCfg.glassesColor) {
        rig.glasses.frameMat.color.set(eCfg.glassesColor);
      }

      rig.horn.group.visible = Boolean(variant.horn && variant.horn.enabled);

      rig.mouth.toothMat.map = toothTex;
      rig.mouth.toothMat.needsUpdate = true;
      rig.mouth.gumMat.color.set(mCfg.gumColor || "#C46272");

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
    const b = clamp(sceneLighting.brightness || 0.55, 0.25, 0.92);
    const tint = sceneLighting.tint || [1, 1, 1];
    this.keyLight.color.setRGB(clamp(tint[0], 0.78, 1.15), clamp(tint[1], 0.78, 1.15), clamp(tint[2], 0.78, 1.15));
    this.keyLight.intensity = 1.05 + b * 0.95;
    this.hemiLight.intensity = 0.65 + b * 0.55;
    this.renderer.toneMappingExposure = 0.88 + b * 0.32;
  }

  detectTongueOut(stageCtx, stageW, stageH, lm, toScreen, bs, prevScore) {
    // 1. Check MediaPipe blendshape first (if present in this Face Landmarker build)
    const bsTongue = bs.tongueOut || 0;
    if (bsTongue > 0.35) {
      return prevScore * 0.45 + bsTongue * 0.55;
    }

    // 2. Pixel-based pink tongue detector below the inner lip compared to cheek skin tone
    const mL = toScreen(lm[61]);
    const mR = toScreen(lm[291]);
    const mTop = toScreen(lm[13]);
    const mBot = toScreen(lm[14]);
    const mLowOuter = toScreen(lm[17]);
    const mouthW = Math.max(24, Math.hypot(mR.x - mL.x, mR.y - mL.y));
    const lipGap = Math.hypot(mBot.x - mTop.x, mBot.y - mTop.y);
    const jawOpen = bs.jawOpen || 0;

    // Sample cheek skin reference for adaptive redness baseline
    const cheekL = toScreen(lm[116]);
    const cheekR = toScreen(lm[345]);
    const cL = sampleCanvasSkinRGB(stageCtx, cheekL.x, cheekL.y, stageW, stageH);
    const cR = sampleCanvasSkinRGB(stageCtx, cheekR.x, cheekR.y, stageW, stageH);
    const cheekRG = ((cL[0] - cL[1]) + (cR[0] - cR[1])) * 0.5;

    const cx = (mL.x + mR.x) * 0.5;
    // Sample grid from just below upper inner lip down below lower outer lip
    const yStart = mTop.y + lipGap * 0.35;
    const yEnd = Math.max(mLowOuter.y + mouthW * 0.16, mBot.y + mouthW * 0.24);
    const halfSpanX = mouthW * 0.26;

    let hits = 0;
    let total = 0;
    try {
      for (let gy = 0; gy < 4; gy++) {
        const py = clamp(Math.round(yStart + (yEnd - yStart) * (gy / 3)), 2, stageH - 3);
        for (let gx = -2; gx <= 2; gx++) {
          const px = clamp(Math.round(cx + (gx / 2) * halfSpanX), 2, stageW - 3);
          const d = stageCtx.getImageData(px, py, 1, 1).data;
          const r = d[0] / 255;
          const g = d[1] / 255;
          const b = d[2] / 255;
          const luma = 0.299 * r + 0.587 * g + 0.114 * b;
          const rg = r - g;
          // Tongue is distinctly pinker/redder than cheek skin, not dark shadow, warm pink-red
          if (luma > 0.24 && luma < 0.88 && rg > cheekRG + 0.055 && rg > 0.10 && r > b * 1.05) {
            hits++;
          }
          total++;
        }
      }
    } catch {
      return prevScore * 0.7;
    }

    const pinkFrac = total > 0 ? hits / total : 0;
    // Require either mouth visibly open OR strong lower-lip/below-lip tongue pink presence
    const openGate = (jawOpen > 0.07 || lipGap > mouthW * 0.10 || pinkFrac > 0.42) ? 1.0 : 0.0;
    const raw = openGate * clamp((pinkFrac - 0.20) / 0.32, 0, 1);
    return prevScore * 0.55 + raw * 0.45;
  }

  positionEye(eyeRig, cx, cy, radius, angle, gazeX, gazeY, blink, droop, skinRGB, isButton, lidColorHex) {
    eyeRig.group.position.set(cx, -cy, 0);
    eyeRig.group.rotation.z = -angle;
    eyeRig.group.scale.set(radius, radius, radius);

    if (isButton) {
      eyeRig.buttonMesh.rotation.y = gazeX * 0.14;
      eyeRig.buttonMesh.rotation.x = -gazeY * 0.12;
      return;
    }

    if (lidColorHex) {
      eyeRig.lidMat.color.set(lidColorHex);
    } else {
      eyeRig.lidMat.color.setRGB(
        clamp(skinRGB[0] * 0.90, 0.08, 1.0),
        clamp(skinRGB[1] * 0.88, 0.08, 1.0),
        clamp(skinRGB[2] * 0.86, 0.08, 1.0)
      );
    }

    eyeRig.ballPivot.rotation.y = clamp(gazeX, -0.45, 0.45);
    eyeRig.ballPivot.rotation.x = clamp(gazeY, -0.35, 0.35);

    const effectiveDroop = clamp(droop + blink * 0.72, 0.05, 0.95);
    eyeRig.upperLidPivot.rotation.x = -0.36 + effectiveDroop * 0.96;
  }

  positionMouth(mouthRig, cx, cy, mouthW, openH, angle, jawOpen, mCfg, lipSkinRGB, tongueScore) {
    mouthRig.group.position.set(cx, -cy, 12);
    mouthRig.group.rotation.z = -angle;

    const halfW = mouthW * 0.5;
    const halfH = Math.max(10, openH * 0.5);
    const layout = mCfg.layout || "full-row";
    const tongueOut = tongueScore > 0.35;
    const realTonguePassThrough = tongueOut && !mCfg.fugglerTongue;
    const showFugglerTongue = tongueOut && Boolean(mCfg.fugglerTongue);

    // Blend lip cushion toward real lip skin tone (unless Unicorn bright red gummy mouth)
    const targetLip = new THREE.Color(mCfg.lipColor || "#C46878");
    const realLip = new THREE.Color(lipSkinRGB[0], lipSkinRGB[1], lipSkinRGB[2]);
    realLip.lerp(targetLip, mCfg.lipBlend ?? 0.65);
    mouthRig.lipMat.color.copy(realLip);

    if (realTonguePassThrough) {
      // Shift dark cavity UP so ONLY the upper mouth interior is covered, letting the kid's real tongue shine through!
      mouthRig.shadow.position.set(0, halfH * 0.35, -4);
      mouthRig.shadow.scale.set(halfW * 0.95, halfH * 0.55, 1);
      mouthRig.cavity.position.set(0, halfH * 0.45, -3);
      mouthRig.cavity.scale.set(halfW * 0.86, halfH * 0.46, 1);
      mouthRig.lipPlane.visible = false;
    } else {
      mouthRig.shadow.position.set(0, 0, -4);
      mouthRig.shadow.scale.set(halfW * 1.15, halfH * 1.15, 1);
      mouthRig.cavity.position.set(0, 0, -3);
      mouthRig.cavity.scale.set(halfW * 0.92, halfH * 0.86, 1);
      mouthRig.lipPlane.visible = true;
      mouthRig.lipPlane.scale.set(halfW * 1.06, halfH * 1.08, 1);
    }

    const isOverbite = layout === "overbite";
    const isBraces = layout === "braces";

    // Upper & lower wet pink gums
    mouthRig.upperGum.position.set(0, halfH * (isOverbite ? 0.54 : 0.62), isOverbite ? 4 : 1);
    mouthRig.upperGum.scale.set(halfH * (isOverbite ? 0.66 : 0.52), halfW * 0.74, halfH * 0.42);

    const lowerReveal = clamp(jawOpen * 1.4 + 0.36, 0.36, 1.0);
    mouthRig.lowerGum.visible = !tongueOut;
    mouthRig.lowerGum.position.set(0, -halfH * 0.66, isOverbite ? -2 : 1);
    mouthRig.lowerGum.scale.set(halfH * 0.44 * lowerReveal, halfW * 0.68, halfH * 0.36);

    // Optional 3D glossy wet pink Fuggler tongue!
    if (showFugglerTongue) {
      mouthRig.tongueMesh.visible = true;
      const ext = clamp((tongueScore - 0.25) / 0.55, 0.35, 1.0);
      mouthRig.tongueMesh.position.set(0, -halfH * 0.12, 4);
      mouthRig.tongueMesh.scale.set(halfW * 0.46, halfH * (1.25 + ext * 0.85), halfH * 0.75);
      mouthRig.tongueMesh.rotation.x = 0.22;
    } else {
      mouthRig.tongueMesh.visible = false;
    }

    // Build upper, lower, and optional inner double-row tooth specs
    let uSpecs = [];
    let lSpecs = [];
    let uSpecs2 = [];
    let lSpecs2 = [];

    if (layout === "unicorn-scattered") {
      // Exact match to Unicorn Fuggler: scattered uneven human teeth + big upper-right gap!
      uSpecs = [
        { t: -0.78, w: 0.74, h: 0.82, z: 1, tilt: -0.14 },
        { t: -0.56, w: 0.82, h: 0.94, z: 2, tilt: 0.06 },
        { t: -0.34, w: 0.78, h: 0.90, z: 2, tilt: -0.08 },
        { t: -0.08, w: 0.94, h: 0.98, z: 3, tilt: 0.05 },
        // BIG MISSING GAP from +0.08 to +0.36 just like the Unicorn reference!
        { t:  0.46, w: 0.76, h: 1.02, z: 3, tilt: -0.12 },
        { t:  0.72, w: 0.68, h: 0.84, z: 1, tilt: 0.16 }
      ];
      lSpecs = [
        { t: -0.72, w: 0.74, h: 0.90, tilt: 0.10 },
        { t: -0.48, w: 0.72, h: 0.84, tilt: -0.06 },
        { t: -0.26, w: 0.78, h: 0.88, tilt: 0.05 },
        { t: -0.04, w: 0.76, h: 0.92, tilt: -0.05 },
        { t:  0.18, w: 0.82, h: 0.96, tilt: 0.08 },
        { t:  0.42, w: 0.74, h: 0.88, tilt: -0.10 },
        { t:  0.66, w: 0.78, h: 0.94, tilt: 0.14 }
      ];
    } else if (layout === "vampire-fangs") {
      // Sharp elongated glossy vampire fangs flanking human incisors!
      uSpecs = [
        { t: -0.78, w: 0.78, h: 0.76, z: 1, tilt: -0.06 },
        { t: -0.50, w: 0.98, h: 1.56, z: 7, tilt: 0.04, geo: "fang" }, // Left Vampire Fang!
        { t: -0.24, w: 0.84, h: 0.82, z: 2, tilt: 0.02 },
        { t:  0.00, w: 0.86, h: 0.84, z: 2, tilt: 0.00 },
        { t:  0.24, w: 0.84, h: 0.82, z: 2, tilt: -0.02 },
        { t:  0.50, w: 0.98, h: 1.56, z: 7, tilt: -0.04, geo: "fang" }, // Right Vampire Fang!
        { t:  0.78, w: 0.78, h: 0.76, z: 1, tilt: 0.06 }
      ];
      lSpecs = [
        { t: -0.46, w: 0.74, h: 1.12, z: 3, geo: "fang" },
        { t: -0.18, w: 0.76, h: 0.72 },
        { t:  0.18, w: 0.76, h: 0.72 },
        { t:  0.46, w: 0.74, h: 1.12, z: 3, geo: "fang" }
      ];
    } else if (layout === "shark-teeth") {
      // Two razor-sharp serrated triangular shark tooth rows!
      for (let i = 0; i < 9; i++) {
        const t = ((i + 0.5) / 9) * 2 - 1;
        const centerBoost = 1.0 + (1.0 - Math.abs(t)) * 0.35;
        uSpecs.push({ t: t * 0.88, w: 0.88, h: 1.12 * centerBoost, z: 4, tilt: -t * 0.14, geo: "shark" });
      }
      for (let i = 0; i < 8; i++) {
        const t = ((i + 0.5) / 8) * 2 - 1;
        lSpecs.push({ t: t * 0.84, w: 0.82, h: 1.02, z: 2, tilt: t * 0.12, geo: "shark" });
      }
    } else if (layout === "single-giant") {
      // ONE hilariously massive square tooth smack in the center!
      uSpecs = [
        { t: 0.0, w: 3.15, h: 1.54, z: 8, tilt: 0.04 }
      ];
      lSpecs = [
        { t: -0.58, w: 0.62, h: 0.62 },
        { t:  0.58, w: 0.62, h: 0.62 }
      ];
    } else if (layout === "rabbit-gap") {
      // Two ultra-long rabbit incisors separated by a BIG comical vertical gap!
      uSpecs = [
        { t: -0.68, w: 0.68, h: 0.60, z: 0 },
        { t: -0.26, w: 1.06, h: 1.62, z: 7, tilt: 0.06 },  // Long left rabbit tooth
        // Big vertical gap in the dead center!
        { t:  0.26, w: 1.06, h: 1.62, z: 7, tilt: -0.06 }, // Long right rabbit tooth
        { t:  0.68, w: 0.68, h: 0.60, z: 0 }
      ];
      lSpecs = [
        { t: -0.34, w: 0.72, h: 0.66 },
        { t:  0.34, w: 0.72, h: 0.66 }
      ];
    } else if (layout === "gold-teeth") {
      // Gleaming 24k metallic gold front grillz with ivory molars!
      for (let i = 0; i < 8; i++) {
        const t = ((i + 0.5) / 8) * 2 - 1;
        const isGold = i >= 1 && i <= 6;
        uSpecs.push({ t: t * 0.88, w: 1.08, h: 1.12, z: isGold ? 5 : 2, tilt: hash1(i, 3) * 0.04, mat: isGold ? "gold" : "tooth" });
      }
      for (let i = 0; i < 6; i++) {
        const t = ((i + 0.5) / 6) * 2 - 1;
        const isGold = i >= 1 && i <= 4;
        lSpecs.push({ t: t * 0.80, w: 0.98, h: 0.92, z: isGold ? 3 : 1, mat: isGold ? "gold" : "tooth" });
      }
    } else if (layout === "jack-o-lantern") {
      // Rotten darkly-stained crooked jack-o-lantern teeth with big alternating gaps!
      uSpecs = [
        { t: -0.72, w: 0.86, h: 1.08, z: 2, tilt: -0.22, mat: "rotten" },
        { t: -0.20, w: 1.04, h: 1.24, z: 4, tilt:  0.16, mat: "rotten" },
        { t:  0.42, w: 0.96, h: 1.18, z: 3, tilt: -0.20, mat: "rotten" }
      ];
      lSpecs = [
        { t: -0.46, w: 0.94, h: 1.10, z: 2, tilt:  0.18, mat: "rotten" },
        { t:  0.12, w: 0.98, h: 1.16, z: 3, tilt: -0.15, mat: "rotten" },
        { t:  0.68, w: 0.82, h: 0.96, z: 1, tilt:  0.22, mat: "rotten" }
      ];
    } else if (layout === "double-row") {
      // Creepy-funny Fuggler double row of teeth (outer + staggered inner row!)
      for (let i = 0; i < 8; i++) {
        const t = ((i + 0.5) / 8) * 2 - 1;
        uSpecs.push({ t: t * 0.88, w: 0.96, h: 0.92, z: 6, tilt: hash1(i, 7) * 0.08 });
      }
      for (let i = 0; i < 7; i++) {
        const t = ((i + 0.5) / 7) * 2 - 1;
        uSpecs2.push({ t: t * 0.80, w: 0.92, h: 1.04, z: -0.5, yOff: -0.24, tilt: hash1(i, 19) * 0.10 });
      }
      for (let i = 0; i < 7; i++) {
        const t = ((i + 0.5) / 7) * 2 - 1;
        lSpecs.push({ t: t * 0.84, w: 0.92, h: 0.82, z: 4 });
      }
      for (let i = 0; i < 6; i++) {
        const t = ((i + 0.5) / 6) * 2 - 1;
        lSpecs2.push({ t: t * 0.76, w: 0.86, h: 0.90, z: -0.5, yOff: 0.22 });
      }
    } else if (layout === "buck-teeth") {
      uSpecs = [
        { t: -0.72, w: 0.75, h: 0.62, z: 0, tilt: -0.05 },
        { t: -0.45, w: 0.82, h: 0.72, z: 1, tilt: -0.04 },
        { t: -0.14, w: 1.38, h: 1.42, z: 6, tilt: 0.05 },
        { t:  0.14, w: 1.38, h: 1.42, z: 6, tilt: -0.05 },
        { t:  0.45, w: 0.82, h: 0.72, z: 1, tilt: 0.04 },
        { t:  0.72, w: 0.75, h: 0.62, z: 0, tilt: 0.05 }
      ];
      lSpecs = [
        { t: -0.42, w: 0.8, h: 0.65 }, { t: -0.14, w: 0.85, h: 0.72 },
        { t:  0.14, w: 0.85, h: 0.72 }, { t:  0.42, w: 0.8, h: 0.65 }
      ];
    } else if (layout === "snaggletooth") {
      uSpecs = [
        { t: -0.75, w: 0.82, h: 0.78, z: 0, tilt: -0.12 },
        { t: -0.50, w: 0.88, h: 0.86, z: 1, tilt: 0.08 },
        { t: -0.24, w: 0.96, h: 0.95, z: 2, tilt: -0.06 },
        { t:  0.04, w: 0.94, h: 0.90, z: 2, tilt: 0.09 },
        { t:  0.32, w: 1.24, h: 1.48, z: 7, tilt: -0.26 },
        { t:  0.64, w: 0.84, h: 0.76, z: 1, tilt: 0.14 }
      ];
      lSpecs = [
        { t: -0.55, w: 0.85, h: 0.85 },
        { t: -0.22, w: 1.15, h: 1.32, z: 5, tilt: 0.24 },
        { t:  0.12, w: 0.85, h: 0.78 },
        { t:  0.44, w: 0.85, h: 0.80 }
      ];
    } else if (layout === "baby-teeth") {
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
      for (let i = 0; i < 8; i++) {
        const t = ((i + 0.5) / 8) * 2 - 1;
        uSpecs.push({ t: t * 0.92, w: 1.18, h: 1.28, z: 4, tilt: hash1(i, 9) * 0.05 });
      }
      for (let i = 0; i < 7; i++) {
        const t = ((i + 0.5) / 7) * 2 - 1;
        lSpecs.push({ t: t * 0.88, w: 1.12, h: 1.12, z: 2 });
      }
    } else if (layout === "missing-front") {
      uSpecs = [
        { t: -0.80, w: 0.88, h: 0.88, z: 1, tilt: -0.06 },
        { t: -0.56, w: 0.94, h: 0.96, z: 2, tilt: -0.04 },
        { t: -0.34, w: 0.96, h: 1.02, z: 2, tilt: 0.06 },
        { t:  0.34, w: 0.96, h: 1.02, z: 2, tilt: -0.06 },
        { t:  0.56, w: 0.94, h: 0.96, z: 2, tilt: 0.04 },
        { t:  0.80, w: 0.88, h: 0.88, z: 1, tilt: 0.06 }
      ];
      for (let i = 0; i < 6; i++) {
        const t = ((i + 0.5) / 6) * 2 - 1;
        lSpecs.push({ t: t * 0.82, w: 0.88, h: 0.82 });
      }
    } else if (layout === "overbite") {
      for (let i = 0; i < 7; i++) {
        const t = ((i + 0.5) / 7) * 2 - 1;
        uSpecs.push({ t: t * 0.88, w: 1.08, h: 1.38, z: 9, tilt: hash1(i, 12) * 0.06 });
      }
      for (let i = 0; i < 5; i++) {
        const t = ((i + 0.5) / 5) * 2 - 1;
        lSpecs.push({ t: t * 0.72, w: 0.76, h: 0.62, z: -2 });
      }
    } else if (layout === "gap-tooth") {
      uSpecs = [
        { t: -0.78, w: 0.88, h: 0.88, z: 1, tilt: -0.06 },
        { t: -0.52, w: 0.94, h: 0.96, z: 2, tilt: -0.04 },
        { t: -0.24, w: 1.10, h: 1.16, z: 3, tilt: 0.04 },
        { t:  0.24, w: 1.10, h: 1.16, z: 3, tilt: -0.04 },
        { t:  0.52, w: 0.94, h: 0.96, z: 2, tilt: 0.04 },
        { t:  0.78, w: 0.88, h: 0.88, z: 1, tilt: 0.06 }
      ];
      for (let i = 0; i < 6; i++) {
        const t = ((i + 0.5) / 6) * 2 - 1;
        lSpecs.push({ t: t * 0.82, w: 0.88, h: 0.82 });
      }
    } else {
      // braces or full-row
      const uCount = isBraces ? 8 : (mCfg.upperTeethCount || 8);
      for (let i = 0; i < uCount; i++) {
        const t = ((i + 0.5) / uCount) * 2 - 1;
        uSpecs.push({ t: t * 0.88, w: 1.0, h: isBraces ? 1.04 : 1.0, z: 2, tilt: hash1(i, 5) * 0.06 });
      }
      const lCount = mCfg.lowerTeethCount || 6;
      for (let i = 0; i < lCount; i++) {
        const t = ((i + 0.5) / lCount) * 2 - 1;
        lSpecs.push({ t: t * 0.82, w: 0.92, h: 0.86 });
      }
    }

    const pickGeo = (kind) => (kind === "fang" ? this.fangGeo : kind === "shark" ? this.sharkGeo : this.toothGeo);
    const pickMat = (kind) => (kind === "gold" ? mouthRig.goldMat : kind === "rotten" ? mouthRig.rottenMat : mouthRig.toothMat);

    const baseW = (halfW * 1.56) / 7.2;
    const baseH = halfH * 0.86;
    const crooked = mCfg.crookedness || 0.16;

    // Position primary upper teeth
    for (let i = 0; i < mouthRig.upperTeeth.length; i++) {
      const m = mouthRig.upperTeeth[i];
      const br = mouthRig.upperBrackets[i];
      if (i >= uSpecs.length) {
        m.visible = false;
        br.visible = false;
        continue;
      }
      const sp = uSpecs[i];
      m.visible = true;
      m.geometry = pickGeo(sp.geo);
      m.material = pickMat(sp.mat);
      const t = sp.t;
      const archCurve = (1 - t * t) * halfH * 0.14;
      const tw = baseW * sp.w;
      const th = baseH * sp.h;
      const x = t * halfW * 0.78;
      const y = halfH * (isOverbite ? 0.42 : 0.50) - th * 0.5 + archCurve + hash1(i, 3) * crooked * halfH * 0.08;
      const z = 3.5 + (sp.z || 0) + (1 - t * t) * 3.5;

      m.position.set(x, y, z);
      m.scale.set(tw, th, tw * 0.82);
      m.rotation.set(isOverbite ? -0.22 : 0, t * 0.25, (sp.tilt || 0) + hash1(i, 11) * crooked * 0.22);
      br.visible = isBraces;
    }

    // Position inner double-row upper teeth
    for (let i = 0; i < mouthRig.upperTeeth2.length; i++) {
      const m = mouthRig.upperTeeth2[i];
      if (i >= uSpecs2.length) {
        m.visible = false;
        continue;
      }
      const sp = uSpecs2[i];
      m.visible = true;
      m.geometry = pickGeo(sp.geo);
      m.material = pickMat(sp.mat);
      const t = sp.t;
      const tw = baseW * sp.w;
      const th = baseH * sp.h;
      const x = t * halfW * 0.74;
      const y = halfH * (0.48 + (sp.yOff || 0)) - th * 0.5;
      m.position.set(x, y, sp.z || 0);
      m.scale.set(tw, th, tw * 0.78);
      m.rotation.set(0, t * 0.22, sp.tilt || 0);
    }

    // Braces archwire
    mouthRig.archWire.visible = isBraces;
    if (isBraces) {
      mouthRig.archWire.position.set(0, halfH * 0.10, 9.5);
      mouthRig.archWire.scale.set(halfH * 0.55, halfW * 1.48, halfH * 0.55);
    }

    // Position primary lower teeth (hidden when tongue is out so real tongue or 3D Fuggler tongue shows cleanly!)
    for (let i = 0; i < mouthRig.lowerTeeth.length; i++) {
      const m = mouthRig.lowerTeeth[i];
      if (tongueOut || i >= lSpecs.length) {
        m.visible = false;
        continue;
      }
      const sp = lSpecs[i];
      m.visible = true;
      m.geometry = pickGeo(sp.geo);
      m.material = pickMat(sp.mat);
      const t = sp.t;
      const tw = baseW * sp.w * 0.92;
      const th = baseH * sp.h * 0.76 * lowerReveal;
      const x = t * halfW * 0.74;
      const y = -halfH * 0.54 + th * 0.42 - (1 - t * t) * halfH * 0.08;
      const z = 2.0 + (sp.z || 0) + (1 - t * t) * 2.5;
      const flipPoint = (sp.geo === "fang" || sp.geo === "shark") ? Math.PI : 0;

      m.position.set(x, y, z);
      m.scale.set(tw, th, tw * 0.76);
      m.rotation.set(flipPoint, t * 0.20, (sp.tilt || 0) + hash1(i, 23) * crooked * 0.20);
    }

    // Position inner double-row lower teeth
    for (let i = 0; i < mouthRig.lowerTeeth2.length; i++) {
      const m = mouthRig.lowerTeeth2[i];
      if (tongueOut || i >= lSpecs2.length) {
        m.visible = false;
        continue;
      }
      const sp = lSpecs2[i];
      m.visible = true;
      m.geometry = pickGeo(sp.geo);
      m.material = pickMat(sp.mat);
      const t = sp.t;
      const tw = baseW * sp.w * 0.88;
      const th = baseH * sp.h * 0.72 * lowerReveal;
      const x = t * halfW * 0.68;
      const y = -halfH * (0.52 - (sp.yOff || 0)) + th * 0.40;
      m.position.set(x, y, sp.z || 0);
      m.scale.set(tw, th, tw * 0.72);
      m.rotation.set(0, t * 0.18, sp.tilt || 0);
    }
  }

  positionHorn(hornRig, lm, toScreen, headAngle) {
    const fTop = toScreen(lm[10]);
    const browMid = toScreen(lm[9]);
    const lTemple = toScreen(lm[234]);
    const rTemple = toScreen(lm[454]);
    const faceW = Math.max(80, Math.hypot(rTemple.x - lTemple.x, rTemple.y - lTemple.y));

    const cx = fTop.x * 0.68 + browMid.x * 0.32;
    const cy = fTop.y * 0.68 + browMid.y * 0.32;
    const hornRadius = faceW * 0.108;

    hornRig.group.position.set(cx, -cy, 36);
    hornRig.group.rotation.z = -headAngle;
    hornRig.group.scale.set(hornRadius, hornRadius, hornRadius);
  }

  positionHairPiece(hairMesh, hairMat, hairCfg, lm, toScreen, headAngle, sceneLighting) {
    const fTop = toScreen(lm[10]);
    const chin = toScreen(lm[152]);
    const lTemple = toScreen(lm[234]);
    const rTemple = toScreen(lm[454]);
    const faceW = Math.max(80, Math.hypot(rTemple.x - lTemple.x, rTemple.y - lTemple.y));
    const faceH = Math.max(100, Math.hypot(chin.x - fTop.x, chin.y - fTop.y));

    const upX = Math.sin(headAngle);
    const upY = -Math.cos(headAngle);

    let sizeW = faceW * 1.45;
    let sizeH = faceH * 1.15;
    let lift = faceH * 0.25;
    let z = 25;

    if (hairCfg.type === "unicorn-ears") {
      sizeW = faceW * 1.56;
      sizeH = faceH * 0.96;
      lift = faceH * 0.30;
      z = 16;
    } else if (hairCfg.type === "mohawk") {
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
      sizeW = faceW * 1.50;
      sizeH = faceH * 1.05;
      lift = faceH * 0.14;
      z = 34;
    }

    hairMesh.position.set(fTop.x + upX * lift, -(fTop.y + upY * lift), z);
    hairMesh.rotation.z = -headAngle;
    hairMesh.scale.set(sizeW, sizeH, 1);

    const b = clamp((sceneLighting.brightness || 0.55) * 1.35 + 0.25, 0.55, 1.05);
    const tint = sceneLighting.tint || [1, 1, 1];
    hairMat.color.setRGB(
      clamp(b * tint[0], 0.4, 1.05),
      clamp(b * tint[1], 0.4, 1.05),
      clamp(b * tint[2], 0.4, 1.05)
    );
  }

  render(stageCtx, stageW, stageH, faces, variant, warper, controls, sceneLighting, furOn = false) {
    this.configureVariant(variant);
    this.updateLighting(sceneLighting);

    const aspect = stageW / Math.max(1, stageH);
    const eCfg = variant.eyes;
    const mCfg = variant.mouth;

    for (let fi = 0; fi < this.faceRigs.length; fi++) {
      const rig = this.faceRigs[fi];
      if (fi >= faces.length) {
        rig.root.visible = false;
        this.tongueScores[fi] = 0;
        continue;
      }

      rig.root.visible = true;
      const face = faces[fi];
      const lm = face.landmarks;
      const bs = face.blendshapes || {};

      const toScreen = (pt) => {
        const w = warper.mapPointForward(pt.x, pt.y, controls, aspect);
        return { x: w.x * stageW, y: w.y * stageH };
      };

      const rawL = toScreen(lm[33]);
      const rawR = toScreen(lm[263]);
      const leftEyeFirst = rawL.x <= rawR.x;

      const lOuter = toScreen(lm[leftEyeFirst ? 33 : 263]);
      const lInner = toScreen(lm[leftEyeFirst ? 133 : 362]);
      const rInner = toScreen(lm[leftEyeFirst ? 362 : 133]);
      const rOuter = toScreen(lm[leftEyeFirst ? 263 : 33]);

      const lCx = (lOuter.x + lInner.x) * 0.5;
      const lCy = (lOuter.y + lInner.y) * 0.5;
      const rCx = (rOuter.x + rInner.x) * 0.5;
      const rCy = (rOuter.y + rInner.y) * 0.5;

      const eyeSpan = Math.max(20, Math.hypot(rCx - lCx, rCy - lCy));
      const headAngle = Math.atan2(rCy - lCy, rCx - lCx);

      const baseEyeR = eyeSpan * 0.34;
      const lR = baseEyeR * (eCfg.leftScale || 1.1);
      const rR = baseEyeR * (eCfg.rightScale || 1.1);

      const lBrowPt = toScreen(lm[leftEyeFirst ? 105 : 334]);
      const rBrowPt = toScreen(lm[leftEyeFirst ? 334 : 105]);
      const lSkin = sampleCanvasSkinRGB(stageCtx, lBrowPt.x, lBrowPt.y, stageW, stageH);
      const rSkin = sampleCanvasSkinRGB(stageCtx, rBrowPt.x, rBrowPt.y, stageW, stageH);

      const gazeXBase = ((bs.eyeLookOutLeft || 0) - (bs.eyeLookInLeft || 0)) * 0.38;
      const gazeYBase = ((bs.eyeLookDownLeft || 0) - (bs.eyeLookUpLeft || 0)) * 0.28;
      const blinkL = bs.eyeBlinkLeft || 0;
      const blinkR = bs.eyeBlinkRight || 0;

      const isButtons = eCfg.type === "buttons";
      const lb = eCfg.leftGazeBias || { x: 0, y: 0 };
      const rb = eCfg.rightGazeBias || { x: 0, y: 0 };

      this.positionEye(rig.leftEye, lCx, lCy, lR, headAngle, gazeXBase + lb.x, gazeYBase + lb.y, blinkL, eCfg.droopLeft || 0.28, lSkin, isButtons, eCfg.lidColor);
      this.positionEye(rig.rightEye, rCx, rCy, rR, headAngle, gazeXBase + rb.x, gazeYBase + rb.y, blinkR, eCfg.droopRight || 0.28, rSkin, isButtons, eCfg.lidColor);

      if (eCfg.type === "glasses-doll") {
        const gMidX = (lCx + rCx) * 0.5;
        const gMidY = (lCy + rCy) * 0.5;
        const lensR = (lR + rR) * 0.62;
        rig.glasses.group.position.set(gMidX, -gMidY, 45);
        rig.glasses.group.rotation.z = -headAngle;
        rig.glasses.leftRim.position.set(-eyeSpan * 0.5, 0, 0);
        rig.glasses.leftRim.scale.set(lensR, lensR, lensR);
        rig.glasses.leftLens.position.set(-eyeSpan * 0.5, 0, -2);
        rig.glasses.leftLens.scale.set(lensR, lensR, 1);
        rig.glasses.rightRim.position.set(eyeSpan * 0.5, 0, 0);
        rig.glasses.rightRim.scale.set(lensR, lensR, lensR);
        rig.glasses.rightLens.position.set(eyeSpan * 0.5, 0, -2);
        rig.glasses.rightLens.scale.set(lensR, lensR, 1);
        const bridgeW = Math.max(4, eyeSpan - lensR * 1.9);
        rig.glasses.bridge.position.set(0, lensR * 0.08, 0);
        rig.glasses.bridge.scale.set(lensR * 0.35, bridgeW, lensR * 0.35);
      }

      this.positionBaldCap(rig.baldCap, lm, toScreen, headAngle, variant, furOn, stageCtx, stageW, stageH);

      if (variant.horn && variant.horn.enabled) {
        this.positionHorn(rig.horn, lm, toScreen, headAngle);
      }

      const mA = toScreen(lm[61]);
      const mB = toScreen(lm[291]);
      const mLeft = mA.x <= mB.x ? mA : mB;
      const mRight = mA.x <= mB.x ? mB : mA;
      const mTop = toScreen(lm[13]);
      const mBot = toScreen(lm[14]);
      const lipSamplePt = toScreen(lm[17]);
      const lipSkinRGB = sampleCanvasSkinRGB(stageCtx, lipSamplePt.x, lipSamplePt.y, stageW, stageH);

      // Detect tongue out (blendshape + pink tongue pixel detector)
      const tongueScore = this.detectTongueOut(stageCtx, stageW, stageH, lm, toScreen, bs, this.tongueScores[fi] || 0);
      this.tongueScores[fi] = tongueScore;

      const mCx = (mLeft.x + mRight.x) * 0.5;
      const mCy = (mTop.y + mBot.y) * 0.5;
      const realMouthW = Math.max(26, Math.hypot(mRight.x - mLeft.x, mRight.y - mLeft.y));
      const mouthAngle = Math.atan2(mRight.y - mLeft.y, mRight.x - mLeft.x);
      const jawOpen = bs.jawOpen || 0;

      const mouthW = realMouthW * mCfg.widthScale;
      const openRatio = mCfg.minOpenRatio + jawOpen * (mCfg.maxOpenRatio - mCfg.minOpenRatio);
      const openH = mouthW * openRatio;

      this.positionMouth(rig.mouth, mCx, mCy, mouthW, openH, mouthAngle, jawOpen, mCfg, lipSkinRGB, tongueScore);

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
    "jawOpen", "mouthSmileLeft", "mouthSmileRight", "tongueOut"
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
