/**
 * Fuggler-Style Monster Booth - 5 Photorealistic 3D Variants
 *
 * Each variant configures:
 *  - warp: Unique WebGL face & head mesh proportions
 *  - fur: Color shift preserving real skin luminance/texture + directional plush fur fibers
 *  - eyes: Three.js 3D PBR "doll" eyes, "buttons" (mismatched green/brown), or "glasses-doll"
 *  - mouth: Three.js 3D curved human teeth + wet pink gums + thick fleshy pinkish lips (no black outlines)
 *  - tuft: Optional fluffy hair tuft on top of head
 */

export const VARIANTS = [
  {
    id: "lime-slime",
    name: "Lime Slime",
    badgeColor: "#7CE038",
    warp: {
      skullBulge: 0.30,
      skullAsymmetry: 0.09,
      cheekPuff: 0.36,
      jawWiden: 0.28,
      chinDrop: 0.10,
      noseWiden: 0.16,
      foreheadSquash: 0.08
    },
    fur: {
      enabled: true,
      rgb: [0.52, 0.88, 0.22],
      strength: 0.84,
      fiberStrength: 0.24,
      fiberScale: 165.0
    },
    eyes: {
      type: "doll",
      leftScale: 1.24,
      rightScale: 0.98,
      irisColor: "#5E3A1E",
      irisHighlight: "#B87C44",
      droopLeft: 0.22,
      droopRight: 0.36,
      leftGazeBias: { x: -0.10, y: 0.04 },
      rightGazeBias: { x: 0.12, y: -0.03 },
      rimDarken: 0.58
    },
    mouth: {
      layout: "full-row",
      widthScale: 1.36,
      minOpenRatio: 0.30,
      maxOpenRatio: 0.72,
      upperTeethCount: 8,
      lowerTeethCount: 7,
      crookedness: 0.20,
      toothYellowing: 0.22,
      gumColor: "#C86274",
      lipColor: "#D16E82",
      lipThickness: 1.15
    },
    tuft: null
  },
  {
    id: "button-munch",
    name: "Button Munch",
    badgeColor: "#F28B30",
    warp: {
      skullBulge: 0.36,
      skullAsymmetry: -0.10,
      cheekPuff: 0.22,
      jawWiden: 0.34,
      chinDrop: 0.08,
      noseWiden: 0.14,
      foreheadSquash: -0.05
    },
    fur: {
      enabled: true,
      rgb: [0.92, 0.51, 0.16],
      strength: 0.85,
      fiberStrength: 0.26,
      fiberScale: 155.0
    },
    eyes: {
      type: "buttons",
      leftScale: 1.22,
      rightScale: 1.04,
      leftButton: { color: "#76D456", rimColor: "#4E9E35", threadColor: "#2C591E" },
      rightButton: { color: "#9C6B3C", rimColor: "#6B4522", threadColor: "#3D240E" }
    },
    mouth: {
      layout: "full-row",
      widthScale: 1.30,
      minOpenRatio: 0.27,
      maxOpenRatio: 0.66,
      upperTeethCount: 8,
      lowerTeethCount: 6,
      crookedness: 0.18,
      toothYellowing: 0.26,
      gumColor: "#B85966",
      lipColor: "#C46872",
      lipThickness: 1.0
    },
    tuft: null
  },
  {
    id: "pink-specs",
    name: "Pink Specs",
    badgeColor: "#F598B8",
    warp: {
      skullBulge: 0.24,
      skullAsymmetry: 0.04,
      cheekPuff: 0.40,
      jawWiden: 0.24,
      chinDrop: 0.06,
      noseWiden: 0.12,
      foreheadSquash: 0.10
    },
    fur: {
      enabled: true,
      rgb: [0.96, 0.64, 0.76],
      strength: 0.80,
      fiberStrength: 0.18,
      fiberScale: 190.0
    },
    eyes: {
      type: "glasses-doll",
      leftScale: 1.04,
      rightScale: 1.00,
      irisColor: "#483022",
      irisHighlight: "#8E6242",
      droopLeft: 0.44,
      droopRight: 0.48,
      leftGazeBias: { x: 0.04, y: 0.05 },
      rightGazeBias: { x: -0.04, y: 0.05 },
      rimDarken: 0.70,
      glassesColor: "#1B191E"
    },
    mouth: {
      layout: "full-row",
      widthScale: 1.28,
      minOpenRatio: 0.26,
      maxOpenRatio: 0.64,
      upperTeethCount: 8,
      lowerTeethCount: 6,
      crookedness: 0.14,
      toothYellowing: 0.20,
      gumColor: "#C96A7D",
      lipColor: "#D67B8E",
      lipThickness: 0.95
    },
    tuft: {
      color: "#F06B22",
      highlight: "#FFA048",
      rootColor: "#B84010",
      scale: 1.0
    }
  },
  {
    id: "baby-gappy",
    name: "Baby Gappy",
    badgeColor: "#9B62F2",
    warp: {
      skullBulge: 0.34,
      skullAsymmetry: 0.05,
      cheekPuff: 0.44,
      jawWiden: 0.30,
      chinDrop: 0.12,
      noseWiden: 0.18,
      foreheadSquash: 0.14
    },
    fur: {
      enabled: true,
      rgb: [0.58, 0.38, 0.92],
      strength: 0.84,
      fiberStrength: 0.25,
      fiberScale: 160.0
    },
    eyes: {
      type: "doll",
      leftScale: 1.18,
      rightScale: 1.14,
      irisColor: "#2C5E8A",
      irisHighlight: "#6BA8D9",
      droopLeft: 0.40,
      droopRight: 0.46,
      leftGazeBias: { x: -0.06, y: 0.06 },
      rightGazeBias: { x: 0.08, y: 0.04 },
      rimDarken: 0.54
    },
    mouth: {
      layout: "gappy-baby",
      widthScale: 1.38,
      minOpenRatio: 0.34,
      maxOpenRatio: 0.78,
      // Only a few spaced-out human teeth with wide gaps, like the baby Fuggler reference!
      upperSlots: [0, 1, 0, 1, 0, 0, 1, 0],
      lowerSlots: [0, 0, 1, 0, 1, 0, 0],
      crookedness: 0.26,
      toothYellowing: 0.18,
      gumColor: "#D46482",
      lipColor: "#DD6D8E",
      lipThickness: 1.35
    },
    tuft: null
  },
  {
    id: "classic-munch",
    name: "Classic Munch",
    badgeColor: "#7A5236",
    warp: {
      skullBulge: 0.32,
      skullAsymmetry: 0.12,
      cheekPuff: 0.28,
      jawWiden: 0.36,
      chinDrop: 0.11,
      noseWiden: 0.20,
      foreheadSquash: 0.06
    },
    fur: {
      enabled: true,
      rgb: [0.46, 0.31, 0.21],
      strength: 0.80,
      fiberStrength: 0.32,
      fiberScale: 135.0
    },
    eyes: {
      type: "doll",
      leftScale: 1.28,
      rightScale: 0.96,
      irisColor: "#2D6FB0",
      irisHighlight: "#7AC0F2",
      droopLeft: 0.26,
      droopRight: 0.34,
      leftGazeBias: { x: -0.09, y: -0.03 },
      rightGazeBias: { x: 0.11, y: 0.04 },
      rimDarken: 0.42
    },
    mouth: {
      layout: "crooked-munch",
      widthScale: 1.40,
      minOpenRatio: 0.32,
      maxOpenRatio: 0.76,
      upperTeethCount: 9,
      lowerTeethCount: 8,
      crookedness: 0.34,
      toothYellowing: 0.42,
      gumColor: "#A6535E",
      lipColor: "#9E5C64",
      lipThickness: 1.05
    },
    tuft: null
  }
];
