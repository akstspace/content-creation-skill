#!/bin/sh
# Bundles the parts of `world/` that the kit needs outside of the stage: who lives where, and how bodies are built.
set -e
HERE="$(cd "$(dirname "$0")/.." && pwd)"; SRC="$HERE/world/src"; T="$(mktemp -d)"
printf "export { castOf, warmth, may } from '%s/people/cast'\nexport { isoAt } from '%s/world/looks/where'\nexport { HEADS, CLOTHES, compose } from '%s/people/wardrobe'\n" "$SRC" "$SRC" "$SRC" > "$T/who.ts"
printf "export { Rig } from '%s/people/pose'\nexport { fit, PROPS, HATS } from '%s/people/props'\nexport { BONES } from '%s/people/shape'\n" "$SRC" "$SRC" "$SRC" > "$T/body.ts"
cat > "$T/c.mjs" <<C
export default [{ input: '$T/who.ts', output: { file: '$T/who.mjs', format: 'esm', minify: true } }, { input: '$T/body.ts', external: ['three'], output: { file: '$T/body.mjs', format: 'esm', minify: true, paths: { three: '/three/build/three.module.js' } } }]
C
(cd "$HERE/world" && node_modules/.bin/rolldown -c "$T/c.mjs" >/dev/null)
# The cast is imported by Node as well as by the browser. Fail before replacing
# either bundle if a new dependency has pulled in browser-only resources.
node -e 'import(process.argv[1]).catch(e => { console.error(e.message); process.exitCode = 1 })' "$T/who.mjs"
{ echo "// Who may be met where, which country a point is in, and how bodies are put together. Made by tools/bundle.sh; do not edit."; cat "$T/who.mjs"; } > "$HERE/kit/library/who.mjs"
{ echo "// Skeletons and what people wear on them. Made by tools/bundle.sh; do not edit."; sed 's/import\.meta\.glob([^)]*)/({})/g' "$T/body.mjs"; } > "$HERE/kit/library/body.mjs"
cp "$SRC/world/landmarks.json" "$HERE/kit/library/landmarks.json"
