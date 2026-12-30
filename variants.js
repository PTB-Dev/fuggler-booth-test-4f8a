/**
 * Fuggler-Style Monster Booth - 13 Photorealistic 3D Variants
 * - 9 new natural-skin looks (defaultFurOn: false) mixing bald scalp, 7 funny hair pieces,
 *   and 8 distinct 3D teeth sets (buck teeth, snaggletooth, baby teeth, huge chompers,
 *   braces, missing front teeth, overbite, gap-tooth grin).
 * - 4 existing plush-colored looks (defaultFurOn: true) preserved and toggleable to natural skin.
 * - Any look can toggle "Fur Color" on or off at any time!
 */

export const VARIANTS = [
  // === 9 NEW NATURAL-SKIN LOOKS ===
  {
    id: "bald-buck",
    name: "Bald Buck",
    badgeColor: "#E8B98A",
    defaultFurOn: false,
    bald: true,
    hair: null,
    warp: {
      skullBulge: 0.32,
      skullAsymmetry: 0.08,
      cheekPuff: 0.36,
      jawWiden: 0.24,
      chinDrop: 0.10,
      noseWiden: 0.16,
      foreheadSquash: 0.04
    },
    fur: { rgb: [0.52, 0.88, 0.22], strength: 0.82, fiberStrength: 0.22, fiberScale: 165.0 },
    eyes: {
      type: "doll",
      leftScale: 1.24,
      rightScale: 0.98,
      irisColor: "#5E3A1E",
      irisHighlight: "#BD8048",
      droopLeft: 0.20,
      droopRight: 0.34,
      leftGazeBias: { x: -0.09, y: 0.03 },
      rightGazeBias: { x: 0.10, y: -0.03 }
    },
    mouth: {
      layout: "buck-teeth",
      widthScale: 1.54,
      minOpenRatio: 0.34,
      maxOpenRatio: 0.78,
      crookedness: 0.16,
      toothYellowing: 0.20,
      gumColor: "#C46272",
      lipColor: "#B86674",
      lipBlend: 0.65
    }
  },
  {
    id: "mohawk-braces",
    name: "Mohawk Braces",
    badgeColor: "#FF4D6D",
    defaultFurOn: false,
    bald: false,
    hair: { type: "mohawk", color: "#1F1A22", highlight: "#FF3B6B", rootColor: "#0F0C12" },
    warp: {
      skullBulge: 0.28,
      skullAsymmetry: -0.06,
      cheekPuff: 0.24,
      jawWiden: 0.34,
      chinDrop: 0.10,
      noseWiden: 0.14,
      foreheadSquash: -0.04
    },
    fur: { rgb: [0.22, 0.72, 0.96], strength: 0.82, fiberStrength: 0.24, fiberScale: 160.0 },
    eyes: {
      type: "doll",
      leftScale: 1.18,
      rightScale: 1.12,
      irisColor: "#3D6B35",
      irisHighlight: "#86C262",
      droopLeft: 0.18,
      droopRight: 0.24,
      leftGazeBias: { x: -0.06, y: 0.02 },
      rightGazeBias: { x: 0.07, y: 0.02 }
    },
    mouth: {
      layout: "braces",
      widthScale: 1.58,
      minOpenRatio: 0.33,
      maxOpenRatio: 0.76,
      crookedness: 0.12,
      toothYellowing: 0.14,
      gumColor: "#C96A7A",
      lipColor: "#B56A76",
      lipBlend: 0.62
    }
  },
  {
    id: "combover-overbite",
    name: "Comb-Over",
    badgeColor: "#C49A6C",
    defaultFurOn: false,
    bald: true,
    hair: { type: "comb-over", color: "#4A3628", highlight: "#7A5E48", rootColor: "#261B14" },
    warp: {
      skullBulge: 0.30,
      skullAsymmetry: 0.10,
      cheekPuff: 0.30,
      jawWiden: 0.28,
      chinDrop: 0.14,
      noseWiden: 0.18,
      foreheadSquash: 0.02
    },
    fur: { rgb: [0.92, 0.54, 0.18], strength: 0.82, fiberStrength: 0.24, fiberScale: 160.0 },
    eyes: {
      type: "doll",
      leftScale: 1.16,
      rightScale: 1.02,
      irisColor: "#4E3829",
      irisHighlight: "#9E7858",
      droopLeft: 0.38,
      droopRight: 0.44,
      leftGazeBias: { x: -0.05, y: 0.06 },
      rightGazeBias: { x: 0.08, y: 0.05 }
    },
    mouth: {
      layout: "overbite",
      widthScale: 1.56,
      minOpenRatio: 0.35,
      maxOpenRatio: 0.78,
      crookedness: 0.18,
      toothYellowing: 0.26,
      gumColor: "#C66474",
      lipColor: "#B86672",
      lipBlend: 0.64
    }
  },
  {
    id: "clown-missing",
    name: "Clown Gap",
    badgeColor: "#FF5E3A",
    defaultFurOn: false,
    bald: true,
    hair: { type: "clown-fringe", color: "#E64022", highlight: "#FF844B", rootColor: "#991E0C" },
    warp: {
      skullBulge: 0.34,
      skullAsymmetry: 0.06,
      cheekPuff: 0.42,
      jawWiden: 0.26,
      chinDrop: 0.08,
      noseWiden: 0.22,
      foreheadSquash: 0.08
    },
    fur: { rgb: [0.96, 0.62, 0.74], strength: 0.80, fiberStrength: 0.22, fiberScale: 170.0 },
    eyes: {
      type: "doll",
      leftScale: 1.22,
      rightScale: 1.04,
      irisColor: "#2C6BB0",
      irisHighlight: "#7AC0F5",
      droopLeft: 0.22,
      droopRight: 0.30,
      leftGazeBias: { x: -0.10, y: -0.02 },
      rightGazeBias: { x: 0.10, y: 0.03 }
    },
    mouth: {
      layout: "missing-front",
      widthScale: 1.60,
      minOpenRatio: 0.36,
      maxOpenRatio: 0.80,
      crookedness: 0.20,
      toothYellowing: 0.18,
      gumColor: "#CC667A",
      lipColor: "#BF6878",
      lipBlend: 0.64
    }
  },
  {
    id: "rooster-snaggle",
    name: "Rooster Snaggle",
    badgeColor: "#FF8C24",
    defaultFurOn: false,
    bald: false,
    hair: { type: "rooster-crest", color: "#EB581C", highlight: "#FFB042", rootColor: "#9E2A08" },
    warp: {
      skullBulge: 0.36,
      skullAsymmetry: -0.11,
      cheekPuff: 0.26,
      jawWiden: 0.36,
      chinDrop: 0.12,
      noseWiden: 0.16,
      foreheadSquash: -0.06
    },
    fur: { rgb: [0.58, 0.38, 0.92], strength: 0.82, fiberStrength: 0.25, fiberScale: 160.0 },
    eyes: {
      type: "doll",
      leftScale: 1.26,
      rightScale: 0.96,
      irisColor: "#6B4E1E",
      irisHighlight: "#D1A64B",
      droopLeft: 0.24,
      droopRight: 0.36,
      leftGazeBias: { x: -0.12, y: 0.04 },
      rightGazeBias: { x: 0.12, y: -0.04 }
    },
    mouth: {
      layout: "snaggletooth",
      widthScale: 1.56,
      minOpenRatio: 0.34,
      maxOpenRatio: 0.78,
      crookedness: 0.28,
      toothYellowing: 0.30,
      gumColor: "#B85C6A",
      lipColor: "#AC606D",
      lipBlend: 0.65
    }
  },
  {
    id: "pigtails-chompers",
    name: "Pigtail Chompers",
    badgeColor: "#FF6BC1",
    defaultFurOn: false,
    bald: false,
    hair: { type: "pigtails", color: "#5C3522", highlight: "#9E6644", rootColor: "#2C160C", tieColor: "#FF4D94" },
    warp: {
      skullBulge: 0.26,
      skullAsymmetry: 0.04,
      cheekPuff: 0.40,
      jawWiden: 0.32,
      chinDrop: 0.10,
      noseWiden: 0.14,
      foreheadSquash: 0.10
    },
    fur: { rgb: [0.96, 0.64, 0.76], strength: 0.80, fiberStrength: 0.20, fiberScale: 180.0 },
    eyes: {
      type: "doll",
      leftScale: 1.24,
      rightScale: 1.18,
      irisColor: "#483022",
      irisHighlight: "#A3704C",
      droopLeft: 0.16,
      droopRight: 0.20,
      leftGazeBias: { x: -0.04, y: 0.02 },
      rightGazeBias: { x: 0.04, y: 0.02 }
    },
    mouth: {
      layout: "huge-chompers",
      widthScale: 1.66,
      minOpenRatio: 0.38,
      maxOpenRatio: 0.82,
      crookedness: 0.14,
      toothYellowing: 0.16,
      gumColor: "#CC6A7E",
      lipColor: "#BA6978",
      lipBlend: 0.62
    }
  },
  {
    id: "spiky-gap",
    name: "Spiky Gap",
    badgeColor: "#38B6FF",
    defaultFurOn: false,
    bald: false,
    hair: { type: "spiky-tuft", color: "#1A65C2", highlight: "#68D2FF", rootColor: "#0B2954" },
    warp: {
      skullBulge: 0.34,
      skullAsymmetry: -0.08,
      cheekPuff: 0.26,
      jawWiden: 0.34,
      chinDrop: 0.09,
      noseWiden: 0.15,
      foreheadSquash: -0.04
    },
    fur: { rgb: [0.22, 0.64, 0.98], strength: 0.82, fiberStrength: 0.24, fiberScale: 160.0 },
    eyes: {
      type: "buttons",
      leftScale: 1.22,
      rightScale: 1.04,
      leftButton: { color: "#76D456", rimColor: "#4E9E35", threadColor: "#2C591E" },
      rightButton: { color: "#9C6B3C", rimColor: "#6B4522", threadColor: "#3D240E" }
    },
    mouth: {
      layout: "gap-tooth",
      widthScale: 1.56,
      minOpenRatio: 0.33,
      maxOpenRatio: 0.76,
      crookedness: 0.20,
      toothYellowing: 0.22,
      gumColor: "#C06070",
      lipColor: "#B36472",
      lipBlend: 0.64
    }
  },
  {
    id: "bowlcut-baby",
    name: "Bowl Baby",
    badgeColor: "#8A624A",
    defaultFurOn: false,
    bald: false,
    hair: { type: "bowl-cut", color: "#3B261A", highlight: "#73503A", rootColor: "#1D110B" },
    warp: {
      skullBulge: 0.28,
      skullAsymmetry: 0.04,
      cheekPuff: 0.44,
      jawWiden: 0.26,
      chinDrop: 0.08,
      noseWiden: 0.14,
      foreheadSquash: 0.12
    },
    fur: { rgb: [0.58, 0.38, 0.92], strength: 0.80, fiberStrength: 0.22, fiberScale: 170.0 },
    eyes: {
      type: "glasses-doll",
      leftScale: 1.04,
      rightScale: 1.00,
      irisColor: "#483022",
      irisHighlight: "#8E6242",
      droopLeft: 0.34,
      droopRight: 0.38,
      leftGazeBias: { x: 0.03, y: 0.04 },
      rightGazeBias: { x: -0.03, y: 0.04 },
      glassesColor: "#1B191E"
    },
    mouth: {
      layout: "baby-teeth",
      widthScale: 1.50,
      minOpenRatio: 0.34,
      maxOpenRatio: 0.78,
      crookedness: 0.22,
      toothYellowing: 0.14,
      gumColor: "#D46A84",
      lipColor: "#C46D82",
      lipBlend: 0.64
    }
  },
  {
    id: "bald-chompers",
    name: "Shiny Chompers",
    badgeColor: "#50C4ED",
    defaultFurOn: false,
    bald: true,
    hair: null,
    warp: {
      skullBulge: 0.38,
      skullAsymmetry: 0.06,
      cheekPuff: 0.30,
      jawWiden: 0.38,
      chinDrop: 0.14,
      noseWiden: 0.18,
      foreheadSquash: -0.02
    },
    fur: { rgb: [0.52, 0.88, 0.22], strength: 0.82, fiberStrength: 0.24, fiberScale: 165.0 },
    eyes: {
      type: "doll",
      leftScale: 1.28,
      rightScale: 1.00,
      irisColor: "#2D6FB0",
      irisHighlight: "#7AC0F2",
      droopLeft: 0.22,
      droopRight: 0.32,
      leftGazeBias: { x: -0.08, y: -0.02 },
      rightGazeBias: { x: 0.10, y: 0.03 }
    },
    mouth: {
      layout: "huge-chompers",
      widthScale: 1.66,
      minOpenRatio: 0.36,
      maxOpenRatio: 0.82,
      crookedness: 0.22,
      toothYellowing: 0.24,
      gumColor: "#C25E6E",
      lipColor: "#B36270",
      lipBlend: 0.64
    }
  },

  // === 4 EXISTING COLORED PLUSH LOOKS (default Fur Color ON, toggleable OFF) ===
  {
    id: "lime-slime",
    name: "Lime Slime",
    badgeColor: "#7CE038",
    defaultFurOn: true,
    bald: false,
    hair: null,
    warp: {
      skullBulge: 0.30,
      skullAsymmetry: 0.09,
      cheekPuff: 0.36,
      jawWiden: 0.28,
      chinDrop: 0.10,
      noseWiden: 0.16,
      foreheadSquash: 0.08
    },
    fur: { rgb: [0.52, 0.88, 0.22], strength: 0.84, fiberStrength: 0.24, fiberScale: 165.0 },
    eyes: {
      type: "doll",
      leftScale: 1.24,
      rightScale: 0.98,
      irisColor: "#5E3A1E",
      irisHighlight: "#B87C44",
      droopLeft: 0.22,
      droopRight: 0.36,
      leftGazeBias: { x: -0.10, y: 0.04 },
      rightGazeBias: { x: 0.12, y: -0.03 }
    },
    mouth: {
      layout: "full-row",
      widthScale: 1.54,
      minOpenRatio: 0.32,
      maxOpenRatio: 0.76,
      upperTeethCount: 8,
      lowerTeethCount: 7,
      crookedness: 0.20,
      toothYellowing: 0.22,
      gumColor: "#C86274",
      lipColor: "#C96A7E",
      lipBlend: 0.64
    }
  },
  {
    id: "button-munch",
    name: "Button Munch",
    badgeColor: "#F28B30",
    defaultFurOn: true,
    bald: false,
    hair: null,
    warp: {
      skullBulge: 0.36,
      skullAsymmetry: -0.10,
      cheekPuff: 0.22,
      jawWiden: 0.34,
      chinDrop: 0.08,
      noseWiden: 0.14,
      foreheadSquash: -0.05
    },
    fur: { rgb: [0.92, 0.51, 0.16], strength: 0.85, fiberStrength: 0.26, fiberScale: 155.0 },
    eyes: {
      type: "buttons",
      leftScale: 1.22,
      rightScale: 1.04,
      leftButton: { color: "#76D456", rimColor: "#4E9E35", threadColor: "#2C591E" },
      rightButton: { color: "#9C6B3C", rimColor: "#6B4522", threadColor: "#3D240E" }
    },
    mouth: {
      layout: "full-row",
      widthScale: 1.50,
      minOpenRatio: 0.30,
      maxOpenRatio: 0.72,
      upperTeethCount: 8,
      lowerTeethCount: 6,
      crookedness: 0.18,
      toothYellowing: 0.26,
      gumColor: "#B85966",
      lipColor: "#BC6470",
      lipBlend: 0.64
    }
  },
  {
    id: "pink-specs",
    name: "Pink Specs",
    badgeColor: "#F598B8",
    defaultFurOn: true,
    bald: false,
    hair: { type: "spiky-tuft", color: "#F06B22", highlight: "#FFA84D", rootColor: "#B03B0C" },
    warp: {
      skullBulge: 0.24,
      skullAsymmetry: 0.04,
      cheekPuff: 0.40,
      jawWiden: 0.24,
      chinDrop: 0.06,
      noseWiden: 0.12,
      foreheadSquash: 0.10
    },
    fur: { rgb: [0.96, 0.64, 0.76], strength: 0.80, fiberStrength: 0.18, fiberScale: 190.0 },
    eyes: {
      type: "glasses-doll",
      leftScale: 1.04,
      rightScale: 1.00,
      irisColor: "#483022",
      irisHighlight: "#8E6242",
      droopLeft: 0.36,
      droopRight: 0.40,
      leftGazeBias: { x: 0.04, y: 0.05 },
      rightGazeBias: { x: -0.04, y: 0.05 },
      glassesColor: "#1B191E"
    },
    mouth: {
      layout: "full-row",
      widthScale: 1.48,
      minOpenRatio: 0.29,
      maxOpenRatio: 0.70,
      upperTeethCount: 8,
      lowerTeethCount: 6,
      crookedness: 0.14,
      toothYellowing: 0.20,
      gumColor: "#C96A7D",
      lipColor: "#CC7084",
      lipBlend: 0.64
    }
  },
  {
    id: "baby-gappy",
    name: "Baby Gappy",
    badgeColor: "#9B62F2",
    defaultFurOn: true,
    bald: false,
    hair: null,
    warp: {
      skullBulge: 0.34,
      skullAsymmetry: 0.05,
      cheekPuff: 0.44,
      jawWiden: 0.30,
      chinDrop: 0.12,
      noseWiden: 0.18,
      foreheadSquash: 0.14
    },
    fur: { rgb: [0.58, 0.38, 0.92], strength: 0.84, fiberStrength: 0.25, fiberScale: 160.0 },
    eyes: {
      type: "doll",
      leftScale: 1.18,
      rightScale: 1.14,
      irisColor: "#2C5E8A",
      irisHighlight: "#6BA8D9",
      droopLeft: 0.36,
      droopRight: 0.42,
      leftGazeBias: { x: -0.06, y: 0.06 },
      rightGazeBias: { x: 0.08, y: 0.04 }
    },
    mouth: {
      layout: "baby-teeth",
      widthScale: 1.54,
      minOpenRatio: 0.35,
      maxOpenRatio: 0.78,
      crookedness: 0.24,
      toothYellowing: 0.18,
      gumColor: "#D46482",
      lipColor: "#CE6A86",
      lipBlend: 0.64
    }
  }
];
