# Monster Booth (Fuggler-Style AR Face Filter)

A free, mobile-first web AR face filter built for an iPhone + ring light kids' birthday party photo booth.

## Features
- **Recognizable kids, monster proportions**: WebGL Gaussian/RBF face & head mesh warp puffs cheeks, widens the jaw, and adds subtle plush skull lumpiness while keeping the person's real face recognizable.
- **Fuggler-style glossy eyes & realistic flat human teeth**: Mismatched bulging doll eyes with skin-tone-matched droopy eyelids (live blink & gaze tracking) plus a wide mouth packed with slightly uneven flat human-looking teeth (live jaw-open tracking).
- **Supports up to 2 faces at once** so friends can pose together.
- **iPhone Safari ready**: Front/back camera flip, Filter On / Original toggle, big shutter button, PNG capture, Web Share API ("Save Image" to Camera Roll) + Download PNG fallback.

## How to Add New Variants (2 through 10)
Open `variants.js` and append a new object to the `VARIANTS` array. Each variant controls:
- `warp`: `skullBulge`, `skullAsymmetry`, `cheekPuff`, `jawWiden`, `chinDrop`, `noseWiden`, `foreheadSquash`
- `eyes`: `leftScale`, `rightScale`, `irisColor`, `irisRingColor`, `scleraTint`, `pupilScale`, `leftGazeBias`, `rightGazeBias`, `droopLeft`, `droopRight`, `socketShadow`
- `mouth`: `widthScale`, `minOpenRatio`, `maxOpenRatio`, `upperTeethCount`, `lowerTeethCount`, `toothCrookedness`, `toothBaseColor`, `toothRootColor`, `gumColor`, `cavityColor`, `lipBorderColor`, `lowerTeethRevealAt`

As soon as `VARIANTS` has more than 1 entry, the swipeable variant picker bar automatically appears above the shutter button.
