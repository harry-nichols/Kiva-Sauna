#!/bin/bash
# Download the Poly Haven CC0 models used for the existing site (1k glTF) and pack them for phones:
# weld, sloppy simplify to a triangle budget, 512 px WebP textures, meshopt compression.
# Usage: bash polyhaven.sh   (needs npm install in this folder first)
set -e
HERE=$(cd "$(dirname "$0")" && pwd); OUT="$HERE/../../models/site"; DL="$HERE/dl"; G="$HERE/node_modules/.bin/gltf-transform"
mkdir -p "$DL" "$OUT"
# asset  triangle budget
while read a tris; do
  mkdir -p "$DL/$a"
  curl -sf "https://api.polyhaven.com/files/$a" -o "$DL/$a/files.json"
  python3 -I -c "
import json;r=json.load(open('$DL/$a/files.json'))['gltf']['1k']['gltf']
print(r['url'],r['url'].split('/')[-1])
for p,v in r.get('include',{}).items(): print(v['url'],p)" | while read u p; do mkdir -p "$DL/$a/$(dirname "$p")"; curl -sf "$u" -o "$DL/$a/$p"; done
  "$G" weld "$DL/$a/${a}_1k.gltf" "$DL/$a.1.glb" >/dev/null
  node "$HERE/sloppy.mjs" "$DL/$a.1.glb" "$DL/$a.2.glb" "$tris"
  "$G" resize "$DL/$a.2.glb" "$DL/$a.3.glb" --width 512 --height 512 >/dev/null
  "$G" webp "$DL/$a.3.glb" "$DL/$a.4.glb" --quality 80 >/dev/null
  "$G" meshopt "$DL/$a.4.glb" "$OUT/$a.glb" >/dev/null
  echo "$a $(du -k "$OUT/$a.glb" | cut -f1) KB"
done <<'L'
boulder_01 4000
rock_07 2500
dead_tree_trunk 2500
shrub_02 3000
L
node "$HERE/tint.mjs" "$OUT/boulder_01.glb" 0.42 0.42 0.45; node "$HERE/tint.mjs" "$OUT/rock_07.glb" 0.4 0.4 0.43
