# Royal lamp lighting and material revision

Source checkpoint 73bc169f retained. Private preview only; production GitHub Pages untouched.

## Lighting implementation

- Replaced ten exterior and eight courtyard point-light sets, five generalized atmosphere sources, and glowing additive carpet decals with a single four-slot, inverse-square, no-shadow dynamic light pool. Lamp emitters use actual wick cluster locations, fade on reassignment and independently flicker. Fixed membership in the scene reduces shader variants. Large camera jumps reset selection.
- Cycles baked the processional ground's static direct + diffuse bounce irradiance, an independent indirect-only map and a contact AO atlas. 384×1536 linear PNGs cover world x [-9,9], z [-15,73], aligned to the actual aisle and courtyard. Projected shader samples the floor maps on horizontal material surfaces. Other material classes receive a modest height-attenuated indirect projection.
- The actual scanned pillar has a second, non-overlapping UV atlas for a 512² lamp and AO bake. The original material is restored after baking; the light texture transform matches the compressed glTF's AO UV transform. The same representative bake is reused on mirrored columns; it is not unique per pillar or appropriate for exact directional lighting on every column.
- Bake scene uses exact lamp positions for the main path and actual normalized licensed pillar/lamp meshes, plus proxy stone galleries, pier geometry and platform. The tower retains its earlier Cycles bake. The runtime adjusts the lightmap light intensity to fit the interactive rendering exposure. This is genuine physically traced multi-bounce lighting at key architectural receivers but **not a complete unique UV lightmap of every scene object**.
- Real-time lamp highlights on metallic brass; darker aged gold, crimson fabric sheen, antique teak portal fascia, reduced artificial glow, softer blue-hour ambient and color grade. Rose petal meshes generated in Blender and delivered with vertex pigmentation. The authored sculpture tower and some legacy decorations remain stylized.
- The static reflection cache, doorway preparation, camera damping, drawing-buffer lock, and particle cadence are retained.

## Reproduce
Run reconstruction workflow first to obtain the conventional uncompressed heritage-kit GLB (see asset manifest). Use Blender 4.3, Python Pillow and gltfpack:
```
blender -b -t 6 --python blender/bake_royal_lighting.py
python blender/filter_royal_bakes.py
gltfpack -i assets/royal-lighting/pillar-lit.glb -o assets/royal-lighting/pillar-lit.meshopt.glb -c -kn -ke
blender -b -t 4 --python blender/rose_master.py
gltfpack -i assets/royal-lighting/rose.glb -o assets/royal-lighting/rose.meshopt.glb -c -kn -ke
```
The Blender master and actual Cycles gallery reference are provided. The reference does not depict all the browser's authored objects.

Initial lighting iteration (before the final rose, teak and lighting gain revision): 20 rendered poses, no console errors, 64 prepared shader programs against 126 before; doorway p95 6.2 ms synchronous submission time, mean 4.14 ms, 134.73 mean GL draws and 1,632,630 triangles. The raw initial run is included. Actual device FPS and GPU timer data are not available on software SwiftShader.
