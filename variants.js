/**
 * Fuggler-Style Monster Booth - 14 Photorealistic 3D Variants
 * Round 5:
 * - True boxy Fuggler plush head silhouettes (flat/dipped crown, squared top corners,
 *   ear/horn bumps, straight vertical sides, wide flat square jaw & chunky neck block).
 * - Each of the 14 looks has its own distinct boxy shape profile.
 * - 3D boxy bald skull-cap mesh shaded from live forehead skin (for bald looks with Fur OFF)
 *   + fluffy boxy fur dome (for all Fur ON looks).
 * - 14 distinct 3D teeth sets rotated across all 14 looks (ZERO duplicates).
 */

export const VARIANTS = [
  // 1. UNICORN FUGGLER: boxy square with center dip + cat-ear corner bumps
  {
    id: "unicorn",
    name: "Unicorn",
    badgeColor: "#C892F2",
    defaultFurOn: true,
    bald: false,
    horn: { enabled: true },
    hair: { type: "unicorn-ears", color: "#C694F0", highlight: "#E8CAFF", rootColor: "#9965C9" },
    warp: {
      skullBulge: 0.14,
      skullAsymmetry: 0.02,
      cheekPuff: 0.22,
      jawWiden: 0.24,
      chinDrop: 0.04,
      noseWiden: 0.12,
      foreheadSquash: 0.08,
      box: {
        boxStrength: 0.88,
        boxWidth: 1.12,
        boxHeight: 1.04,
        crownFlat: 0.34,
        crownDip: 0.16,
        topCornerLift: 0.36,
        earBumps: 0.38,
        jawSquare: 0.46,
        neckBlock: 0.34
      }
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

  // 2. BALD RABBIT: tall boxy brick head + 3D boxy bald skull-cap
  {
    id: "bald-buck",
    name: "Bald Rabbit",
    badgeColor: "#E8B98A",
    defaultFurOn: false,
    bald: true,
    hair: null,
    warp: {
      skullBulge: 0.14,
      skullAsymmetry: 0.04,
      cheekPuff: 0.18,
      jawWiden: 0.20,
      chinDrop: 0.05,
      noseWiden: 0.14,
      foreheadSquash: 0.04,
      box: {
        boxStrength: 0.86,
        boxWidth: 0.98,
        boxHeight: 1.15,
        crownFlat: 0.36,
        crownDip: 0.04,
        topCornerLift: 0.34,
        earBumps: 0.0,
        jawSquare: 0.44,
        neckBlock: 0.32
      }
    },
    fur: { rgb: [0.52, 0.88, 0.22], strength: 0.82, fiberStrength: 0.24, fiberScale: 165.0 },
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

  // 3. MOHAWK BRACES: tall narrow rectangle block
  {
    id: "mohawk-braces",
    name: "Mohawk Braces",
    badgeColor: "#FF4D6D",
    defaultFurOn: false,
    bald: false,
    hair: { type: "mohawk", color: "#1F1A22", highlight: "#FF3B6B", rootColor: "#0F0C12" },
    warp: {
      skullBulge: 0.12,
      skullAsymmetry: -0.03,
      cheekPuff: 0.14,
      jawWiden: 0.24,
      chinDrop: 0.06,
      noseWiden: 0.12,
      foreheadSquash: -0.02,
      box: {
        boxStrength: 0.84,
        boxWidth: 0.94,
        boxHeight: 1.14,
        crownFlat: 0.30,
        crownDip: 0.0,
        topCornerLift: 0.30,
        earBumps: 0.06,
        jawSquare: 0.48,
        neckBlock: 0.34
      }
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
      crookedness: 0.10,
      toothYellowing: 0.14,
      gumColor: "#C86878",
      lipColor: "#BC6C7A",
      lipBlend: 0.62
    }
  },

  // 4. COMB-OVER: wide chunky square
  {
    id: "combover-overbite",
    name: "Comb-Over",
    badgeColor: "#8C6747",
    defaultFurOn: false,
    bald: false,
    hair: { type: "comb-over", color: "#5C4028", highlight: "#9E7852", rootColor: "#382414" },
    warp: {
      skullBulge: 0.14,
      skullAsymmetry: 0.03,
      cheekPuff: 0.22,
      jawWiden: 0.22,
      chinDrop: 0.04,
      noseWiden: 0.14,
      foreheadSquash: 0.06,
      box: {
        boxStrength: 0.86,
        boxWidth: 1.16,
        boxHeight: 0.98,
        crownFlat: 0.38,
        crownDip: 0.0,
        topCornerLift: 0.32,
        earBumps: 0.0,
        jawSquare: 0.44,
        neckBlock: 0.32
      }
    },
    fur: { rgb: [0.92, 0.72, 0.24], strength: 0.80, fiberStrength: 0.22, fiberScale: 170.0 },
    eyes: {
      type: "doll",
      leftScale: 1.06,
      rightScale: 1.22,
      irisColor: "#2F5878",
      irisHighlight: "#6DAAD6",
      droopLeft: 0.38,
      droopRight: 0.22,
      leftGazeBias: { x: 0.08, y: 0.04 },
      rightGazeBias: { x: -0.05, y: 0.02 }
    },
    mouth: {
      layout: "single-giant",
      widthScale: 1.54,
      minOpenRatio: 0.34,
      maxOpenRatio: 0.76,
      crookedness: 0.14,
      toothYellowing: 0.24,
      gumColor: "#C06072",
      lipColor: "#B66474",
      lipBlend: 0.65
    }
  },

  // 5. CLOWN ROTTEN: wide squat cushion block
  {
    id: "clown-missing",
    name: "Clown Rotten",
    badgeColor: "#FF6B35",
    defaultFurOn: false,
    bald: false,
    hair: { type: "clown-fringe", color: "#E6401E", highlight: "#FF8C42", rootColor: "#9E220C" },
    warp: {
      skullBulge: 0.12,
      skullAsymmetry: 0.02,
      cheekPuff: 0.24,
      jawWiden: 0.24,
      chinDrop: 0.04,
      noseWiden: 0.18,
      foreheadSquash: 0.08,
      box: {
        boxStrength: 0.86,
        boxWidth: 1.20,
        boxHeight: 0.92,
        crownFlat: 0.32,
        crownDip: 0.06,
        topCornerLift: 0.30,
        earBumps: 0.10,
        jawSquare: 0.48,
        neckBlock: 0.36
      }
    },
    fur: { rgb: [0.96, 0.44, 0.18], strength: 0.82, fiberStrength: 0.26, fiberScale: 155.0 },
    eyes: {
      type: "doll",
      leftScale: 1.20,
      rightScale: 1.20,
      irisColor: "#1D4E7A",
      irisHighlight: "#5CA8E6",
      droopLeft: 0.14,
      droopRight: 0.16,
      leftGazeBias: { x: -0.07, y: -0.02 },
      rightGazeBias: { x: 0.07, y: 0.02 }
    },
    mouth: {
      layout: "jack-o-lantern",
      widthScale: 1.62,
      minOpenRatio: 0.36,
      maxOpenRatio: 0.80,
      crookedness: 0.32,
      toothYellowing: 0.42,
      gumColor: "#963E4A",
      lipColor: "#A8525E",
      lipBlend: 0.68
    }
  },

  // 6. ROOSTER SHARK: tall squared rectangle with crisp top corners
  {
    id: "rooster-snaggle",
    name: "Rooster Shark",
    badgeColor: "#E63946",
    defaultFurOn: false,
    bald: false,
    hair: { type: "rooster-crest", color: "#D92638", highlight: "#FF6B5C", rootColor: "#8A1120" },
    warp: {
      skullBulge: 0.12,
      skullAsymmetry: -0.03,
      cheekPuff: 0.16,
      jawWiden: 0.24,
      chinDrop: 0.06,
      noseWiden: 0.14,
      foreheadSquash: 0.02,
      box: {
        boxStrength: 0.85,
        boxWidth: 0.98,
        boxHeight: 1.14,
        crownFlat: 0.32,
        crownDip: 0.04,
        topCornerLift: 0.34,
        earBumps: 0.12,
        jawSquare: 0.46,
        neckBlock: 0.34
      }
    },
    fur: { rgb: [0.88, 0.32, 0.38], strength: 0.80, fiberStrength: 0.24, fiberScale: 165.0 },
    eyes: {
      type: "doll",
      leftScale: 1.12,
      rightScale: 1.24,
      irisColor: "#7A4A12",
      irisHighlight: "#E09A2E",
      droopLeft: 0.32,
      droopRight: 0.18,
      leftGazeBias: { x: 0.06, y: 0.02 },
      rightGazeBias: { x: -0.08, y: -0.02 }
    },
    mouth: {
      layout: "shark-teeth",
      widthScale: 1.62,
      minOpenRatio: 0.36,
      maxOpenRatio: 0.82,
      crookedness: 0.18,
      toothYellowing: 0.14,
      gumColor: "#B64A5C",
      lipColor: "#B25868",
      lipBlend: 0.66
    }
  },

  // 7. PIGTAIL DOUBLE: wide boxy rectangle
  {
    id: "pigtails-chompers",
    name: "Pigtail Double",
    badgeColor: "#FF70A6",
    defaultFurOn: false,
    bald: false,
    hair: { type: "pigtails", color: "#4A2E1B", highlight: "#8B5E3C", rootColor: "#2B180C", tieColor: "#FF4D8D" },
    warp: {
      skullBulge: 0.14,
      skullAsymmetry: 0.02,
      cheekPuff: 0.22,
      jawWiden: 0.20,
      chinDrop: 0.04,
      noseWiden: 0.12,
      foreheadSquash: 0.06,
      box: {
        boxStrength: 0.84,
        boxWidth: 1.14,
        boxHeight: 1.00,
        crownFlat: 0.34,
        crownDip: 0.04,
        topCornerLift: 0.32,
        earBumps: 0.08,
        jawSquare: 0.42,
        neckBlock: 0.30
      }
    },
    fur: { rgb: [0.96, 0.56, 0.78], strength: 0.80, fiberStrength: 0.22, fiberScale: 175.0 },
    eyes: {
      type: "doll",
      leftScale: 1.22,
      rightScale: 1.18,
      irisColor: "#4E2B6E",
      irisHighlight: "#A86EE6",
      droopLeft: 0.22,
      droopRight: 0.26,
      leftGazeBias: { x: -0.05, y: 0.03 },
      rightGazeBias: { x: 0.05, y: 0.03 }
    },
    mouth: {
      layout: "double-row",
      widthScale: 1.60,
      minOpenRatio: 0.36,
      maxOpenRatio: 0.80,
      crookedness: 0.20,
      toothYellowing: 0.22,
      gumColor: "#BC5466",
      lipColor: "#B45E6E",
      lipBlend: 0.68
    }
  },

  // 8. SPIKY FANG: classic square Fuggler block with corner ear bumps
  {
    id: "spiky-gap",
    name: "Spiky Fang",
    badgeColor: "#3A86FF",
    defaultFurOn: false,
    bald: false,
    hair: { type: "spiky-tuft", color: "#1A2238", highlight: "#3A86FF", rootColor: "#0D1321" },
    warp: {
      skullBulge: 0.14,
      skullAsymmetry: 0.03,
      cheekPuff: 0.20,
      jawWiden: 0.22,
      chinDrop: 0.05,
      noseWiden: 0.14,
      foreheadSquash: 0.04,
      box: {
        boxStrength: 0.86,
        boxWidth: 1.06,
        boxHeight: 1.06,
        crownFlat: 0.30,
        crownDip: 0.10,
        topCornerLift: 0.34,
        earBumps: 0.20,
        jawSquare: 0.44,
        neckBlock: 0.32
      }
    },
    fur: { rgb: [0.28, 0.54, 0.96], strength: 0.82, fiberStrength: 0.24, fiberScale: 165.0 },
    eyes: {
      type: "doll",
      leftScale: 1.16,
      rightScale: 1.06,
      irisColor: "#1E6B52",
      irisHighlight: "#52C9A0",
      droopLeft: 0.20,
      droopRight: 0.30,
      leftGazeBias: { x: -0.08, y: 0.01 },
      rightGazeBias: { x: 0.08, y: 0.04 }
    },
    mouth: {
      layout: "vampire-fangs",
      widthScale: 1.58,
      minOpenRatio: 0.34,
      maxOpenRatio: 0.78,
      crookedness: 0.12,
      toothYellowing: 0.12,
      gumColor: "#B84C5E",
      lipColor: "#AE5868",
      lipBlend: 0.66
    }
  },

  // 9. BOWL BABY: squat wide square
  {
    id: "bowlcut-baby",
    name: "Bowl Baby",
    badgeColor: "#A67C52",
    defaultFurOn: false,
    bald: false,
    hair: { type: "bowl-cut", color: "#5A3D24", highlight: "#9E744C", rootColor: "#332011" },
    warp: {
      skullBulge: 0.14,
      skullAsymmetry: -0.02,
      cheekPuff: 0.24,
      jawWiden: 0.20,
      chinDrop: 0.04,
      noseWiden: 0.14,
      foreheadSquash: 0.08,
      box: {
        boxStrength: 0.85,
        boxWidth: 1.18,
        boxHeight: 0.94,
        crownFlat: 0.36,
        crownDip: 0.0,
        topCornerLift: 0.30,
        earBumps: 0.0,
        jawSquare: 0.46,
        neckBlock: 0.34
      }
    },
    fur: { rgb: [0.64, 0.46, 0.92], strength: 0.80, fiberStrength: 0.22, fiberScale: 170.0 },
    eyes: {
      type: "doll",
      leftScale: 1.24,
      rightScale: 1.24,
      irisColor: "#3D2B1F",
      irisHighlight: "#8E684A",
      droopLeft: 0.28,
      droopRight: 0.32,
      leftGazeBias: { x: 0.04, y: 0.05 },
      rightGazeBias: { x: -0.04, y: 0.05 }
    },
    mouth: {
      layout: "baby-teeth",
      widthScale: 1.54,
      minOpenRatio: 0.34,
      maxOpenRatio: 0.76,
      crookedness: 0.22,
      toothYellowing: 0.18,
      gumColor: "#D26E84",
      lipColor: "#C87286",
      lipBlend: 0.64
    }
  },

  // 10. BALD GOLD: wide bold square-jawed brick + 3D boxy bald skull-cap
  {
    id: "bald-chompers",
    name: "Bald Gold",
    badgeColor: "#E8B931",
    defaultFurOn: false,
    bald: true,
    hair: null,
    warp: {
      skullBulge: 0.14,
      skullAsymmetry: 0.03,
      cheekPuff: 0.20,
      jawWiden: 0.26,
      chinDrop: 0.05,
      noseWiden: 0.14,
      foreheadSquash: 0.06,
      box: {
        boxStrength: 0.88,
        boxWidth: 1.12,
        boxHeight: 1.04,
        crownFlat: 0.40,
        crownDip: 0.04,
        topCornerLift: 0.34,
        earBumps: 0.0,
        jawSquare: 0.50,
        neckBlock: 0.36
      }
    },
    fur: { rgb: [0.22, 0.82, 0.68], strength: 0.82, fiberStrength: 0.24, fiberScale: 165.0 },
    eyes: {
      type: "doll",
      leftScale: 1.24,
      rightScale: 1.08,
      irisColor: "#1F4F82",
      irisHighlight: "#5CA4E8",
      droopLeft: 0.34,
      droopRight: 0.44,
      leftGazeBias: { x: -0.04, y: 0.04 },
      rightGazeBias: { x: 0.06, y: 0.02 }
    },
    mouth: {
      layout: "gold-teeth",
      widthScale: 1.62,
      minOpenRatio: 0.35,
      maxOpenRatio: 0.80,
      crookedness: 0.14,
      toothYellowing: 0.18,
      gumColor: "#BA5466",
      lipColor: "#B25A6A",
      lipBlend: 0.68
    }
  },

  // 11. LIME SLIME: wide squat plush square (green Baby Fugg reference)
  {
    id: "lime-slime",
    name: "Lime Slime",
    badgeColor: "#78DC28",
    defaultFurOn: true,
    bald: false,
    hair: { type: "spiky-tuft", color: "#D6F230", highlight: "#F8FF78", rootColor: "#6CB018" },
    warp: {
      skullBulge: 0.14,
      skullAsymmetry: 0.03,
      cheekPuff: 0.24,
      jawWiden: 0.22,
      chinDrop: 0.04,
      noseWiden: 0.14,
      foreheadSquash: 0.08,
      box: {
        boxStrength: 0.88,
        boxWidth: 1.22,
        boxHeight: 0.94,
        crownFlat: 0.30,
        crownDip: 0.06,
        topCornerLift: 0.32,
        earBumps: 0.14,
        jawSquare: 0.48,
        neckBlock: 0.38
      }
    },
    fur: { rgb: [0.54, 0.90, 0.18], strength: 0.84, fiberStrength: 0.26, fiberScale: 165.0 },
    eyes: {
      type: "doll",
      leftScale: 1.22,
      rightScale: 1.02,
      irisColor: "#14578A",
      irisHighlight: "#4BC0FF",
      droopLeft: 0.22,
      droopRight: 0.34,
      leftGazeBias: { x: -0.08, y: 0.02 },
      rightGazeBias: { x: 0.10, y: -0.04 }
    },
    mouth: {
      layout: "huge-chompers",
      widthScale: 1.58,
      minOpenRatio: 0.35,
      maxOpenRatio: 0.78,
      crookedness: 0.20,
      toothYellowing: 0.22,
      gumColor: "#D65A76",
      lipColor: "#D45E7A",
      lipBlend: 0.66
    }
  },

  // 12. BUTTON TONGUE: tall boxy rectangle with deep center dip & tall corner ear-bumps (Orange Button Munch reference!)
  {
    id: "button-munch",
    name: "Button Tongue",
    badgeColor: "#F07A22",
    defaultFurOn: true,
    bald: false,
    hair: null,
    warp: {
      skullBulge: 0.12,
      skullAsymmetry: -0.02,
      cheekPuff: 0.16,
      jawWiden: 0.24,
      chinDrop: 0.04,
      noseWiden: 0.12,
      foreheadSquash: 0.08,
      box: {
        boxStrength: 0.92,
        boxWidth: 1.04,
        boxHeight: 1.14,
        crownFlat: 0.34,
        crownDip: 0.24,
        topCornerLift: 0.42,
        earBumps: 0.46,
        jawSquare: 0.46,
        neckBlock: 0.38
      }
    },
    fur: { rgb: [0.95, 0.48, 0.14], strength: 0.86, fiberStrength: 0.28, fiberScale: 155.0 },
    eyes: {
      type: "buttons",
      leftScale: 1.18,
      rightScale: 0.98,
      leftButton: { color: "#8AD438", rimColor: "#5E9C20", threadColor: "#2D3C1E" },
      rightButton: { color: "#B87A42", rimColor: "#7E4E24", threadColor: "#3D2410" },
      droopLeft: 0.0,
      droopRight: 0.0
    },
    mouth: {
      layout: "snaggletooth",
      fugglerTongue: true,
      widthScale: 1.58,
      minOpenRatio: 0.34,
      maxOpenRatio: 0.78,
      crookedness: 0.24,
      toothYellowing: 0.26,
      gumColor: "#B84C5C",
      lipColor: "#C85A56",
      lipBlend: 0.68
    }
  },

  // 13. PINK SPECS: wide horizontal cushion rectangle (Pink Fugg Stars reference)
  {
    id: "pink-specs",
    name: "Pink Specs",
    badgeColor: "#F29BB8",
    defaultFurOn: true,
    bald: false,
    hair: { type: "spiky-tuft", color: "#F06B22", highlight: "#FFA84D", rootColor: "#B03B0C" },
    warp: {
      skullBulge: 0.12,
      skullAsymmetry: 0.02,
      cheekPuff: 0.22,
      jawWiden: 0.22,
      chinDrop: 0.04,
      noseWiden: 0.10,
      foreheadSquash: 0.08,
      box: {
        boxStrength: 0.88,
        boxWidth: 1.24,
        boxHeight: 0.90,
        crownFlat: 0.38,
        crownDip: 0.02,
        topCornerLift: 0.32,
        earBumps: 0.0,
        jawSquare: 0.46,
        neckBlock: 0.36
      }
    },
    fur: { rgb: [0.96, 0.64, 0.76], strength: 0.82, fiberStrength: 0.20, fiberScale: 185.0 },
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

  // 14. BABY GAPPY: chunky plush square with cat-ear corner bumps (Wide Eye Munch reference)
  {
    id: "baby-gappy",
    name: "Baby Gappy",
    badgeColor: "#9B62F2",
    defaultFurOn: true,
    bald: false,
    hair: null,
    warp: {
      skullBulge: 0.14,
      skullAsymmetry: 0.03,
      cheekPuff: 0.22,
      jawWiden: 0.24,
      chinDrop: 0.05,
      noseWiden: 0.14,
      foreheadSquash: 0.08,
      box: {
        boxStrength: 0.90,
        boxWidth: 1.10,
        boxHeight: 1.06,
        crownFlat: 0.32,
        crownDip: 0.14,
        topCornerLift: 0.38,
        earBumps: 0.36,
        jawSquare: 0.48,
        neckBlock: 0.38
      }
    },
    fur: { rgb: [0.58, 0.38, 0.92], strength: 0.85, fiberStrength: 0.26, fiberScale: 160.0 },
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
