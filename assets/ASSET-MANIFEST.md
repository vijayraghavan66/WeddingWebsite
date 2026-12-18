# Reusable heritage assets

## Heritage carved stone pillar (candidate, not mounted in scene)

- Source: Indian Temple Pillar by Defoe Shamin, [Sketchfab](https://sketchfab.com/3d-models/indian-temple-pillar-26617ddcf7394310b13cc4ec6e32bca8).
- License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); adapted with decimation, normalized 3.65 m height, merged mesh, and JPEG repacking.
- Editable original: `external-models/indian_temple_pillar.glb` (14,885,600 bytes, 362,037 triangles; source unchanged).
- Optimization: Blender 4.3.2, `blender/optimize_pillar.py` yields a conventional 1,595,536-byte GLB. Then run `gltfpack -i assets/heritage-pillar.glb -o assets/heritage-pillar.meshopt.glb -c -kn -ke` (gltfpack 1.3.0).
- Delivery: `heritage-pillar.meshopt.glb`, 506,360 bytes, 26,313 triangles, one mesh/material, 1024 × 1024 source color texture.
- Loading: requires MeshoptDecoder (included by Three.js). Four compressed buffer views decoded successfully in Node. Source preview rendered with Blender Cycles CPU (400 × 640, 32 samples).
- Limitations: scanned color texture only; no separate authored normal, roughness, metallic or AO texture. Candidate is not yet mounted in the wedding scene; integrating it before the doorway benchmark would confound geometry measurements.
