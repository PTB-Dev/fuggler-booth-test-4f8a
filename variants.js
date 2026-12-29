/**
 * Fuggler-Style Monster Booth - Filter Variant Configs
 *
 * Adding a new variant (2 through 10) is as simple as adding a new object
 * to the VARIANTS array below. Each variant controls:
 *  - warp: WebGL face & head mesh deformation (skull, cheeks, jaw, chin, nose)
 *  - eyes: Mismatched glossy doll/monster eyes, gaze, droop, colors
 *  - mouth: Wide mouth with realistic human-like flat teeth, crookedness, gum & tint
 *
 * When VARIANTS has more than 1 entry, the variant picker bar automatically appears.
 */

export const VARIANTS = [
  {
    id: "classic-goofball",
    name: "Classic Monster",
    tagline: "Lumpy head, mismatched glossy eyes & goofy human teeth",
    badgeColor: "#FF6B35",
    warp: {
      // Lumpy wider skull & temples
      skullBulge: 0.30,
      skullAsymmetry: 0.10,
      // Puffed plush cheeks
      cheekPuff: 0.32,
      // Wider, chunkier monster jaw
      jawWiden: 0.28,
      // Slight chin drop for wider grin room
      chinDrop: 0.10,
      // Subtle comedic nose widen (keeps kid recognizable!)
      noseWiden: 0.16,
      // Gentle vertical squash so head feels plushy
      foreheadSquash: 0.08
    },
    eyes: {
      style: "glossy-mismatched",
      leftScale: 1.24,       // Bigger bulging left eye
      rightScale: 0.98,      // Slightly smaller right eye (classic Fuggler mismatch)
      irisColor: "#5A3820",  // Warm plastic doll brown-amber
      irisRingColor: "#241208",
      scleraTint: "#F7F2E4", // Warm ivory plastic
      pupilScale: 0.50,
      // Subtle goofy wall-eyed / asymmetric gaze offset
      leftGazeBias: { x: -0.08, y: 0.04 },
      rightGazeBias: { x: 0.10, y: -0.02 },
      droopLeft: 0.26,       // Heavy sleepy/goofy plush upper eyelid
      droopRight: 0.38,      // Extra droopy right lid
      socketShadow: "rgba(38, 20, 32, 0.36)"
    },
    mouth: {
      widthScale: 1.32,      // Wide Fuggler grin
      minOpenRatio: 0.30,    // Always peeks a goofy row of flat teeth even when closed
      maxOpenRatio: 0.74,    // Opens wide when kid opens mouth
      upperTeethCount: 8,
      lowerTeethCount: 8,
      toothCrookedness: 0.20,// Realistic uneven heights/tilts/gaps
      toothBaseColor: "#FAF5E8",
      toothRootColor: "#E4D4B0",
      gumColor: "#9E4B58",
      cavityColor: "#1D080D",
      lipBorderColor: "rgba(58, 24, 30, 0.52)",
      lowerTeethRevealAt: 0.14
    }
  }
];

/*
 * EXAMPLE: How to add Variant #2 later — just add another object to VARIANTS:
 *
 * {
 *   id: "wide-eyed-gremlin",
 *   name: "Wide-Eyed Gremlin",
 *   tagline: "Huge button eyes & extra-wide grin",
 *   badgeColor: "#7C3AED",
 *   warp: { skullBulge: 0.34, skullAsymmetry: -0.10, cheekPuff: 0.22, jawWiden: 0.30, chinDrop: 0.12, noseWiden: 0.18, foreheadSquash: 0.09 },
 *   eyes: { style: "glossy-mismatched", leftScale: 1.34, rightScale: 1.26, irisColor: "#2D6A4F", irisRingColor: "#132A1E", scleraTint: "#FBF8F0", pupilScale: 0.56, leftGazeBias: { x: 0.08, y: 0 }, rightGazeBias: { x: -0.08, y: 0 }, droopLeft: 0.14, droopRight: 0.20, socketShadow: "rgba(30,20,40,0.38)" },
 *   mouth: { widthScale: 1.38, minOpenRatio: 0.34, maxOpenRatio: 0.78, upperTeethCount: 9, lowerTeethCount: 9, toothCrookedness: 0.24, toothBaseColor: "#FFFDF5", toothRootColor: "#E2D4B0", gumColor: "#A64D5A", cavityColor: "#1A070C", lipBorderColor: "rgba(55,20,30,0.55)", lowerTeethRevealAt: 0.12 }
 * }
 */
