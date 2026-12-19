# Reusable heritage assets

## Heritage carved stone pillar (source for the reconstruction kit)

- Source: Indian Temple Pillar by Defoe Shamin, [Sketchfab](https://sketchfab.com/3d-models/indian-temple-pillar-26617ddcf7394310b13cc4ec6e32bca8).
- License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); adapted with decimation, normalized 3.65 m height, merged mesh, and JPEG repacking.
- Editable original: `external-models/indian_temple_pillar.glb` (14,885,600 bytes, 362,037 triangles; source unchanged).
- Optimization: Blender 4.3.2, `blender/optimize_pillar.py` yields a conventional 1,595,536-byte GLB. Then run `gltfpack -i assets/heritage-pillar.glb -o assets/heritage-pillar.meshopt.glb -c -kn -ke` (gltfpack 1.3.0).
- Delivery: `heritage-pillar.meshopt.glb`, 506,360 bytes, 26,313 triangles, one mesh/material, 1024 × 1024 source color texture.
- Loading: requires MeshoptDecoder (included by Three.js). Four compressed buffer views decoded successfully in Node. Source preview rendered with Blender Cycles CPU (400 × 640, 32 samples).
- Limitations: scanned color texture only; no separate authored normal, roughness, metallic or AO texture. A further decimated derivative is now mounted through the reconstruction kit below.

## Heritage reconstruction kit (phase 1)

`reconstruction/heritage-kit.meshopt.glb`: 1,575,112 bytes, nine reusable real mesh modules, 16 embedded images, meshopt geometry compression. Source atlases are at most 1024 px, newly prepared PBR maps 512 px. Materials use physically based shading; no baked scene GI or KTX2 claimed.

| Module | Triangles | Source / adaptation |
|---|---:|---|
| Pillar | 5,200 | Defoe Shamin CC BY 4.0 scan; decimated, normalized |
| Lamp | 2,600 | Temple oil lamp, Srinuart; existing licensed source (see external-models/CREDITS.md); reduced geometry |
| TowerCrown | 1,945 | [Mint Meenakshi Temple](https://mint.gg/free-3d-models/meenakshi-temple-madurai), CC0; generated interpretation, cropped textured mesh, not photogrammetry |
| DoorWood | 3,732 | Original beveled teak panel joinery, rails and stiles |
| DoorBrass | 10,500 | Original ornamental relief, rivets and medallions; decimated |
| Jasmine | 80 | Original five folded petals |
| Lotus | 432 | Original layered petals |
| GalleryStone | 108 | Original bevelled stone module |
| Paving | 108 | Original bevelled floor module |

Material sources: [Poly Haven rough wood](https://polyhaven.com/a/rough_wood) (Rob Tuytel), [granite wall](https://polyhaven.com/a/granite_wall) (Dimitrios Savva), [monastery stone floor](https://polyhaven.com/a/monastery_stone_floor) (Amal Kumar), [CC0](https://polyhaven.com/license). Diffuse, roughness, normal maps used; AO downloaded but not baked into scene lighting. Wood graded to an antique-teak-like appearance, not an identified teak scan.

### Reproduce
1. Install Blender 4.3+, Python Pillow and gltfpack.
2. `python blender/fetch_reconstruction_sources.py /tmp/heritage-source` (SHA-256 pinned source files).
3. `blender -b -t 3 --python blender/optimize_pillar.py`
4. `blender -b -t 3 --python blender/reconstruct.py -- /tmp/heritage-source`
5. `python blender/repack_kit.py assets/reconstruction/heritage-kit.glb /tmp/heritage-kit-repacked.glb`
6. `gltfpack -i /tmp/heritage-kit-repacked.glb -o assets/reconstruction/heritage-kit.meshopt.glb -c -kn -ke`

Step 4 produces editable `entrance-workshop.blend` and real Cycles reference renders (JPEG copies beside the optimized asset). The reference stage is an asset workshop and not a render of the entire browser environment. Existing pavilion, water shader and content remain in the interactive journey. The kit substitutes heritage details but is not a complete photogrammetric reconstruction.

## Optimized mandapam delivery
`ceremony-pavilion.meshopt.glb`: 4,443,164 bytes versus 13,610,032-byte original. The nine remaining source scene root meshes preserve the prior pavilion's authored design and textures. Three displaced scan batches (previously detached at runtime) are removed before compression; their newly positioned heritage replacements are loaded through the kit.
Reproduce: `python blender/prune_pavilion.py assets/ceremony-pavilion.glb /tmp/pruned-pavilion.glb`, then `gltfpack -i /tmp/pruned-pavilion.glb -o assets/ceremony-pavilion.meshopt.glb -c -kn -ke`. Original uncompressed GLB and Blender project remain untouched. Legacy texture-coordinate metadata is normalized to UV0 before packing.

## Visual master reconstruction

The previous crown and flowers are superseded in the interactive scene (the previous kit remains for doors, lamps, pillars and grounds).

| Runtime asset | Triangles | Source |
|---|---:|---|
| TowerCrown | 82,886 | Original seven-tier carved stone tower; photographed CC0 granite maps |
| TowerFar | 17,568 | Decimated tower master |
| Sculpture | 13,513 | Defoe Shamin CC BY 4.0 Indian Temple Pillar capital, 359,061-face source, cropped and baked |
| SculptureFar | 13,012 | Same baked capital, modest simplification only (not the intended 3k) |
| Jasmine | 210 | Original tapered petal mesh |
| Lotus | 5,040 | Original layered petal geometry with vertex pigmentation |
| LotusLeaf | 341 | Original waxy leaf geometry |

The sculptural kit is 3.2 MB, Meshopt-compressed. Sculptural albedo and tangent normal maps are 1024², plus tower AO on a separate 1024² UV atlas. The 1024² Cycles indirect-only diffuse bake is applied to the hero tower using the AO atlas transform. Other scenes use environmental illumination and real-time lighting, not full-scene baked GI. Botanical GLB is about 39 KB with vertex colors.

Regenerate from the committed scan and material kit:
```sh
python blender/extract_visual_sources.py /tmp/heritage-source
blender -b -t 4 --python blender/visual_masters.py -- /tmp/heritage-source
blender -b -t 4 --python blender/bake_tower_indirect.py
blender -b -t 4 --python blender/botanical_masters.py
gltfpack -i assets/visual-master/sculptural-kit.glb -o assets/visual-master/sculptural-kit.meshopt.glb -c -kn -ke
gltfpack -i assets/visual-master/botanical-kit.glb -o assets/visual-master/botanical-kit.meshopt.glb -c -kn -ke
```
The scripts generate editable high-detail .blend masters and the actual Cycles reference PNGs. The browsable JPEGs are reference renders, not the runtime scene. The tower is an original Dravidian-inspired interpretation, not a full photogrammetric temple scan.

## Royal lighting revision
- Original Cycles proxy scene for full aisle and courtyard ground, static lamp irradiance/contact AO and diffuse bounce maps (384×1536); original Cycles lighting atlas of the licensed pillar (512×512 UE-compatible glTF AO UV1 plus separate irradiance texture). Uses the existing CC BY 4.0 pillar/lamp source, original proxy stone and runner, no new third-party assets. Meshopt pillar replacement retains original 5,200-triangle scan derivative.
- Fresh rose petals: original Blender-authored layered mesh with vertex color, separate dense editable master; 3,600 runtime triangles. Meshopt compressed. No commercial models or paid services.
- Actual Cycles gallery and rose reference JPEGs, master Blender files, and scripts in `assets/royal-lighting` and `blender`. See `docs/royal-lighting/README.md` for bake coverage and limitations.

## Royal wedding visual rebuild
- `assets/royal-stage/mandapam-master.blend`: original authored stage with profiled granite plinth, antique teak cornice, turned columns, layered flowing silk and hand-carved seating. Actual Cycles render in `mandapam-cycles.jpg`; the interactive stage adds scanned brass lamps, original rose/jasmine geometries and scan reliefs. Existing stone/wood photographic textures retained. Runtime `mandapam.meshopt.glb`: 86,524 triangles, 834,892 bytes, four merged material meshes, up to 1024px texture maps; no paid assets.
- `relief-variants.meshopt.glb`: four distinct cropped ornamental relief faces of Defoe Shamin's CC BY 4.0 Indian Temple Pillar, photographed UVs retained, roughly 6,500 triangles each. Meshopt 2,448,720 bytes. Unlike the previous repeated single capital, the hero tower distributes all four distinct faces across its niches. These are parts of one licensed pillar scan, not archaeological scans of four different temple statues.
- Reproduce: `blender -b -t 6 --python blender/royal_mandapam.py`; `python blender/repack_kit.py assets/royal-stage/mandapam.glb /tmp/mandapam-textures.glb`; `gltfpack -i /tmp/mandapam-textures.glb -o assets/royal-stage/mandapam.meshopt.glb -c -ke`; then `blender -b -t 4 --python blender/sculptural_variants.py`, `python blender/repack_kit.py assets/royal-stage/relief-variants.glb /tmp/relief-variants.glb`, `gltfpack -i /tmp/relief-variants.glb -o assets/royal-stage/relief-variants.meshopt.glb -c -kn -ke`.

### Cinematic stone-hall revision
- `cinematic-hall/mandapam.meshopt.glb`: original Blender stone pavilion, rear silk drapery, carved timber furniture and sculpted banana plants; existing project stone/teak textures. Authored in `blender/cinematic_mandapam.py`. Runtime columns reuse the licensed pillar scan documented above. Meshopt geometry; embedded color textures resized to 1024 px; approximately 812 kB. Rebuild from the editable Python source, run `repack_kit.py`, then `gltfpack -cc -kn`. Cycles inspection script: `blender/render_cinematic_mandapam.py`.
- Exterior palms: original triangle-mesh, individually tapered leaflets, shared instanced trunk/leaf buffers in `temple.ts`; no external asset or licensing requirement.

### Royal stone hall / physical continuity correction
- `royal-stone/mandapam.meshopt.glb`: original carved timber screen, arched maroon silk, ceremonial divan, stone plinth/roof, brass offering vessels and tropical banana plants; existing licensed stone, teak and textile source textures (see above). 76,332 triangles, 9 material primitives, 1,093,636 bytes, embedded textures capped at 1024 px. No third-party additions. Editable master and actual Cycles render are generated by `blender/royal_stone_mandapam.py`.
- `royal-stone/floor-{lamp-irradiance,indirect,contact-ao}.png`: original 384×1536 Cycles diffuse irradiance, bounce and AO atlases, 402,124 / 385,194 / 348,846 bytes. Lamp geometry and pillar sources retain existing licenses. Bake uses proxy architectural receivers, not a complete exact-scene GI solution.
- Reproduce stage: `blender -b -t 6 --python blender/royal_stone_mandapam.py`; `python blender/repack_kit.py assets/royal-stone/mandapam.glb /tmp/royal-stone-compact.glb`; `gltfpack -i /tmp/royal-stone-compact.glb -o assets/royal-stone/mandapam.meshopt.glb -c -km -mm`. The nine primitives are intentionally batched by material; do not preserve named mesh nodes for this static asset.
- Reproduce floor lighting: `blender -b -t 6 --python blender/bake_royal_stone.py` after generating the uncompressed reconstruction heritage kit. No floating side fire emitters.
