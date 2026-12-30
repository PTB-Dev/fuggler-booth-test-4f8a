/**
 * Fuggler-Style Monster Booth - 14 Photorealistic 3D Variants
 * - Unicorn Fuggler (defaultFurOn: true): lavender patchy plush fur, glossy 3D pink spiral horn,
 *   droopy half-closed eyes with pink fuzzy rims, fluffy cat-like ears, wide red gummy mouth with
 *   scattered uneven teeth.
 * - 9 natural-skin funny looks (defaultFurOn: false) + 4 colored plush looks (defaultFurOn: true).
 * - 14 distinct 3D teeth sets rotated across all 14 looks (ZERO duplicates):
 *   unicorn-scattered, rabbit-gap, braces, single-giant, jack-o-lantern, shark-teeth,
 *   double-row, vampire-fangs, baby-teeth, gold-teeth, huge-chompers, snaggletooth,
 *   overbite, missing-front.
 * - Tongue-out detection: lets real tongue show through naturally on all looks, plus
 *   Button Munch extends a photoreal 3D glossy wet pink Fuggler tongue!
 */

export const VARIANTS = [
  // === NEW: UNICORN FUGGLER (matches reference image) ===
  {
    id: "unicorn",
    name: "Unicorn",
    badgeColor: "#C892F2",
    defaultFurOn: true,
    bald: false,
    horn: { enabled: true },
    hair: { type: "unicorn-ears", color: "#C694F0", highlight: "#E8CAFF", rootColor: "#9965C9" },
    warp: {
      skullBulge: 0.30,
      skullAsymmetry: 0.04,
      cheekPuff: 0.44,
      jawWiden: 0.34,
      chinDrop: 0.08,
      noseWiden: 0.14,
      foreheadSquash: 0.12
    },
    fur: { rgb: [0.77, 0.57, 0.96], strength: 0.85, fiberStrength: 0.28, fiberScale: 165.0, patchy: 0.62 },
    eyes: {
      type: "doll",
      leftScale: 1.06,
      rightScale: 1.06,
      irisColor: "#1E121B",
      irisHighlight: "#4A3142",
      droopLeft: 0.64,
      droopRight: 0.66,
      lidColor: "#CC82DE",
      rimColor: "#D58DE8",
      leftGazeBias: { x: 0.0, y: 0.02 },
      rightGazeBias: { x: 0.0, y: 0.02 }
    },
    mouth: {
      layout: "unicorn-scattered",
      widthScale: 1.66,
      minOpenRatio: 0.36,
      maxOpenRatio: 0.78,
      crookedness: 0.28,
      toothYellowing: 0.24,
      gumColor: "#B82648",
      lipColor: "#D94366",
      lipBlend: 0.78
    }
  },

  // === 9 NATURAL-SKIN LOOKS (each with a unique teeth set!) ===
  {
    id: "bald-buck",
    name: "Bald Rabbit",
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
      layout: "rabbit-gap",
      widthScale: 1.56,
      minOpenRatio: 0.35,
      maxOpenRatio: 0.78,
      crookedness: 0.14,
      toothYellowing: 0.18,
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
    fur: { rgb: [0.95, 0.52, 0.16], strength: 0.80, fiberStrength: 0.22, fiberScale: 165.0 },
    eyes: {
      type: "doll",
      leftScale: 1.06,
      rightScale: 1.20,
      irisColor: "#483022",
      irisHighlight: "#8E6242",
      droopLeft: 0.34,
      droopRight: 0.20,
      leftGazeBias: { x: 0.05, y: 0.04 },
      rightGazeBias: { x: -0.06, y: -0.02 }
    },
    mouth: {
      layout: "single-giant",
      widthScale: 1.56,
      minOpenRatio: 0.36,
      maxOpenRatio: 0.78,
      crookedness: 0.10,
      toothYellowing: 0.22,
      gumColor: "#C66474",
      lipColor: "#B46472",
      lipBlend: 0.64
    }
  },
  {
    id: "clown-missing",
    name: "Clown Rotten",
    badgeColor: "#FF5E3A",
    defaultFurOn: false,
    bald: true,
    hair: { type: "clown-fringe", color: "#E6392E", highlight: "#FF7849", rootColor: "#9E1B16" },
    warp: {
      skullBulge: 0.36,
      skullAsymmetry: -0.08,
      cheekPuff: 0.42,
      jawWiden: 0.26,
      chinDrop: 0.08,
      noseWiden: 0.24,
      foreheadSquash: 0.08
    },
    fur: { rgb: [0.96, 0.64, 0.76], strength: 0.80, fiberStrength: 0.20, fiberScale: 180.0 },
    eyes: {
      type: "doll",
      leftScale: 1.16,
      rightScale: 1.22,
      irisColor: "#2C5E8A",
      irisHighlight: "#6BA8D9",
      droopLeft: 0.24,
      droopRight: 0.28,
      leftGazeBias: { x: -0.08, y: 0.04 },
      rightGazeBias: { x: 0.09, y: -0.04 }
    },
    mouth: {
      layout: "jack-o-lantern",
      widthScale: 1.60,
      minOpenRatio: 0.36,
      maxOpenRatio: 0.80,
      crookedness: 0.32,
      toothYellowing: 0.52,
      gumColor: "#A84A58",
      lipColor: "#A85664",
      lipBlend: 0.64
    }
  },
  {
    id: "rooster-snaggle",
    name: "Rooster Shark",
    badgeColor: "#FF8C1A",
    defaultFurOn: false,
    bald: false,
    hair: { type: "rooster-crest", color: "#FF5E1A", highlight: "#FFD43B", rootColor: "#8C1D0B" },
    warp: {
      skullBulge: 0.26,
      skullAsymmetry: 0.06,
      cheekPuff: 0.26,
      jawWiden: 0.36,
      chinDrop: 0.12,
      noseWiden: 0.16,
      foreheadSquash: -0.02
    },
    fur: { rgb: [0.94, 0.48, 0.16], strength: 0.82, fiberStrength: 0.24, fiberScale: 160.0 },
    eyes: {
      type: "doll",
      leftScale: 1.00,
      rightScale: 1.26,
      irisColor: "#63401F",
      irisHighlight: "#C98D40",
      droopLeft: 0.36,
      droopRight: 0.16,
      leftGazeBias: { x: 0.08, y: -0.02 },
      rightGazeBias: { x: -0.08, y: 0.04 }
    },
    mouth: {
      layout: "shark-teeth",
      widthScale: 1.62,
      minOpenRatio: 0.36,
      maxOpenRatio: 0.80,
      crookedness: 0.14,
      toothYellowing: 0.10,
      gumColor: "#B03248",
      lipColor: "#B25866",
      lipBlend: 0.64
    }
  },
  {
    id: "pigtails-chompers",
    name: "Pigtail Double",
    badgeColor: "#FF66B2",
    defaultFurOn: false,
    bald: false,
    hair: { type: "pigtails", color: "#5C3A21", highlight: "#9E6B43", rootColor: "#301D10", tieColor: "#FF4DA6" },
    warp: {
      skullBulge: 0.26,
      skullAsymmetry: 0.04,
      cheekPuff: 0.40,
      jawWiden: 0.28,
      chinDrop: 0.08,
      noseWiden: 0.14,
      foreheadSquash: 0.06
    },
    fur: { rgb: [0.96, 0.64, 0.76], strength: 0.80, fiberStrength: 0.20, fiberScale: 185.0 },
    eyes: {
      type: "doll",
      leftScale: 1.22,
      rightScale: 1.18,
      irisColor: "#4A2E1B",
      irisHighlight: "#9E6A40",
      droopLeft: 0.20,
      droopRight: 0.22,
      leftGazeBias: { x: -0.04, y: 0.02 },
      rightGazeBias: { x: 0.04, y: 0.02 }
    },
    mouth: {
      layout: "double-row",
      widthScale: 1.62,
      minOpenRatio: 0.36,
      maxOpenRatio: 0.80,
      crookedness: 0.16,
      toothYellowing: 0.18,
      gumColor: "#C45E70",
      lipColor: "#B86674",
      lipBlend: 0.65
    }
  },
  {
    id: "spiky-gap",
    name: "Spiky Fang",
    badgeColor: "#38B6FF",
    defaultFurOn: false,
    bald: false,
    hair: { type: "spiky-tuft", color: "#1A75FF", highlight: "#66D9FF", rootColor: "#0D3B8C" },
    warp: {
      skullBulge: 0.32,
      skullAsymmetry: -0.06,
      cheekPuff: 0.28,
      jawWiden: 0.32,
      chinDrop: 0.10,
      noseWiden: 0.16,
      foreheadSquash: 0.04
    },
    fur: { rgb: [0.24, 0.76, 0.94], strength: 0.82, fiberStrength: 0.24, fiberScale: 165.0 },
    eyes: {
      type: "buttons",
      leftScale: 1.06,
      rightScale: 1.20,
      leftButton: { color: "#8C5B32", rimColor: "#4A2B12", threadColor: "#261508" },
      rightButton: { color: "#68C454", rimColor: "#2C6B22", threadColor: "#14380F" }
    },
    mouth: {
      layout: "vampire-fangs",
      widthScale: 1.56,
      minOpenRatio: 0.35,
      maxOpenRatio: 0.78,
      crookedness: 0.12,
      toothYellowing: 0.10,
      gumColor: "#BA4458",
      lipColor: "#B25E6C",
      lipBlend: 0.64
    }
  },
  {
    id: "bowlcut-baby",
    name: "Bowl Baby",
    badgeColor: "#8D6E63",
    defaultFurOn: false,
    bald: false,
    hair: { type: "bowl-cut", color: "#4E3524", highlight: "#8C6244", rootColor: "#2B1B12" },
    warp: {
      skullBulge: 0.24,
      skullAsymmetry: 0.04,
      cheekPuff: 0.42,
      jawWiden: 0.24,
      chinDrop: 0.06,
      noseWiden: 0.14,
      foreheadSquash: 0.10
    },
    fur: { rgb: [0.64, 0.46, 0.30], strength: 0.80, fiberStrength: 0.24, fiberScale: 170.0 },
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
      layout: "baby-teeth",
      widthScale: 1.52,
      minOpenRatio: 0.34,
      maxOpenRatio: 0.76,
      crookedness: 0.22,
      toothYellowing: 0.16,
      gumColor: "#CF687E",
      lipColor: "#BE6B7B",
      lipBlend: 0.64
    }
  },
  {
    id: "bald-chompers",
    name: "Bald Gold",
    badgeColor: "#F5C242",
    defaultFurOn: false,
    bald: true,
    hair: null,
    warp: {
      skullBulge: 0.34,
      skullAsymmetry: 0.06,
      cheekPuff: 0.34,
      jawWiden: 0.32,
      chinDrop: 0.10,
      noseWiden: 0.18,
      foreheadSquash: 0.06
    },
    fur: { rgb: [0.58, 0.38, 0.92], strength: 0.82, fiberStrength: 0.24, fiberScale: 160.0 },
    eyes: {
      type: "doll",
      leftScale: 1.24,
      rightScale: 1.10,
      irisColor: "#2C5E8A",
      irisHighlight: "#6BA8D9",
      droopLeft: 0.22,
      droopRight: 0.30,
      leftGazeBias: { x: -0.06, y: 0.03 },
      rightGazeBias: { x: 0.08, y: -0.02 }
    },
    mouth: {
      layout: "gold-teeth",
      widthScale: 1.58,
      minOpenRatio: 0.35,
      maxOpenRatio: 0.78,
      crookedness: 0.10,
      toothYellowing: 0.14,
      gumColor: "#C46272",
      lipColor: "#B66472",
      lipBlend: 0.64
    }
  },

  // === 4 EXISTING COLORED PLUSH LOOKS (defaultFurOn: true, toggleable to natural skin!) ===
  {
    id: "lime-slime",
    name: "Lime Slime",
    badgeColor: "#7CE83A",
    defaultFurOn: true,
    bald: false,
    hair: null,
    warp: {
      skullBulge: 0.32,
      skullAsymmetry: 0.07,
      cheekPuff: 0.34,
      jawWiden: 0.30,
      chinDrop: 0.10,
      noseWiden: 0.16,
      foreheadSquash: 0.08
    },
    fur: { rgb: [0.52, 0.88, 0.22], strength: 0.85, fiberStrength: 0.24, fiberScale: 165.0 },
    eyes: {
      type: "doll",
      leftScale: 1.24,
      rightScale: 0.96,
      irisColor: "#63401F",
      irisHighlight: "#C98D40",
      droopLeft: 0.22,
      droopRight: 0.38,
      leftGazeBias: { x: -0.09, y: 0.03 },
      rightGazeBias: { x: 0.10, y: -0.04 }
    },
    mouth: {
      layout: "huge-chompers",
      widthScale: 1.58,
      minOpenRatio: 0.34,
      maxOpenRatio: 0.76,
      crookedness: 0.16,
      toothYellowing: 0.24,
      gumColor: "#C46272",
      lipColor: "#BD6574",
      lipBlend: 0.66
    }
  },
  {
    id: "button-munch",
    name: "Button Tongue",
    badgeColor: "#F57E25",
    defaultFurOn: true,
    bald: false,
    hair: null,
    warp: {
      skullBulge: 0.28,
      skullAsymmetry: -0.05,
      cheekPuff: 0.28,
      jawWiden: 0.36,
      chinDrop: 0.12,
      noseWiden: 0.16,
      foreheadSquash: 0.04
    },
    fur: { rgb: [0.95, 0.48, 0.16], strength: 0.84, fiberStrength: 0.24, fiberScale: 155.0 },
    eyes: {
      type: "buttons",
      leftScale: 1.04,
      rightScale: 1.18,
      leftButton: { color: "#8C5B32", rimColor: "#4A2B12", threadColor: "#261508" },
      rightButton: { color: "#68C454", rimColor: "#2C6B22", threadColor: "#14380F" }
    },
    mouth: {
      layout: "snaggletooth",
      fugglerTongue: true,
      widthScale: 1.58,
      minOpenRatio: 0.35,
      maxOpenRatio: 0.78,
      crookedness: 0.26,
      toothYellowing: 0.26,
      gumColor: "#BA586A",
      lipColor: "#B55D6D",
      lipBlend: 0.64
    }
  },
  {
    id: "pink-specs",
    name: "Pink Specs",
    badgeColor: "#F29BB8",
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
      layout: "overbite",
      widthScale: 1.52,
      minOpenRatio: 0.33,
      maxOpenRatio: 0.72,
      crookedness: 0.16,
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
      layout: "missing-front",
      widthScale: 1.56,
      minOpenRatio: 0.35,
      maxOpenRatio: 0.78,
      crookedness: 0.22,
      toothYellowing: 0.18,
      gumColor: "#D46482",
      lipColor: "#CE6A86",
      lipBlend: 0.64
    }
  }
];
