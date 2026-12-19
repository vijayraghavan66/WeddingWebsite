#!/bin/sh
# Re-encode the major textured GLBs to KTX2/Basis while keeping Meshopt geometry.
# ETC1S: albedo, ORM/roughness and AO (sRGB/linear preserved by gltf-transform).
# UASTC (level 2, RDO 1.5, Zstd 18): tangent-space normal maps.
# Requires KTX-Software 4.4.x `toktx`/`ktx`; the local extraction under work/ktx-root is used when present.
set -eu
cd "$(dirname "$0")/.."
if [ -d work/ktx-root/usr/local/bin ]; then
  PATH="$PWD/work/ktx-root/usr/local/bin:$PATH"; export PATH
  DYLD_LIBRARY_PATH="$PWD/work/ktx-root/usr/local/lib"; export DYLD_LIBRARY_PATH
fi
G="npx --no-install gltf-transform"
tmp=$(mktemp -d)
for src in \
  assets/royal-stone/mandapam.meshopt.glb \
  assets/reconstruction/heritage-kit.meshopt.glb \
  assets/visual-master/sculptural-kit.meshopt.glb \
  assets/royal-lighting/pillar-lit.meshopt.glb \
  assets/royal-stage/relief-variants.meshopt.glb; do
  out="${src%.meshopt.glb}.ktx2.glb"
  node blender/webp_to_png.mjs "$src" "$tmp/w.glb"
  $G png "$tmp/w.glb" "$tmp/0.glb"
  $G uastc "$tmp/0.glb" "$tmp/1.glb" --slots normalTexture --level 2 --rdo --rdo-lambda 1.5 --zstd 18
  $G etc1s "$tmp/1.glb" "$tmp/2.glb" --slots baseColorTexture --quality 192
  $G etc1s "$tmp/2.glb" "$tmp/3.glb" --slots metallicRoughnessTexture --quality 160
  $G etc1s "$tmp/3.glb" "$tmp/4.glb" --slots occlusionTexture --quality 160
  $G meshopt "$tmp/4.glb" "$out"
  printf '%s %s -> %s bytes\n' "$src" "$(stat -f%z "$src")" "$(stat -f%z "$out")"
done
rm -rf "$tmp"
