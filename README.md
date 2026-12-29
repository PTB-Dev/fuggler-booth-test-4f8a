# Monster Booth (Fuggler-Style 3D Photorealistic AR Face Filter)

A free, mobile-first web AR face filter built for an iPhone + ring light kids' birthday party photo booth.

## 5 Switchable Variants
1. **Lime Slime**: Lime green plush fur, wide cheeks, mismatched 3D glossy brown glass doll eyes, wide pink-gum grimace.
2. **Button Munch**: Orange plush fur, tall boxy head warp, mismatched 3D beveled green & brown stitched sewing buttons as eyes, crooked human teeth.
3. **Pink Specs**: Soft pink fur, round chubby cheeks, 3D matte-black round glasses over sleepy 3D eyes, fluffy orange hair tuft on top.
4. **Baby Gappy**: Purple plush fur, round baby-monster warp, sleepy 3D blue glass eyes, gappy baby teeth in thick pink gums.
5. **Classic Munch**: Natural brown plush fur, wide lumpy Munch warp, piercing blue 3D glass doll eyes, crooked slightly yellowed human teeth.

## Tech Highlights
- **MediaPipe Face Landmarker** (478 landmarks + blendshapes, up to 2 faces at once).
- **WebGL Mesh Warp + Multi-Directional Plush Fur Shader**: Keeps real skin luminance, shading, and facial features intact while recoloring face/ears/neck with feathered flyaway edges (hair, clothes, and background stay natural).
- **Three.js 3D PBR Overlays**: Lit 3D spheres with a procedural studio ring-light environment map (PMREMGenerator), 3D curved eyelids matching the recolored fur, 3D beveled buttons, 3D round glasses, and 3D sculpted human teeth & wet pink gums (no black outlines).
- **Dynamic Scene Lighting & Grain Matching**: Samples live camera brightness and color temperature to light the 3D meshes, composited with subtle lens softness and camera grain.
