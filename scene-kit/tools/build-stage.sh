#!/bin/sh
# Builds the stage and the parts the kit uses outside of it from `world/`. Run it after any change there.
set -e
cd "$(dirname "$0")/../world"
if [ ! -d node_modules ]; then
  echo 'Install build dependencies first: npm ci --prefix scene-kit/world --ignore-scripts (from repository root)' >&2
  exit 1
fi
node_modules/.bin/tsc --noEmit
node_modules/.bin/vitest run --reporter=dot
node_modules/.bin/vite build --outDir ../stage --emptyOutDir --logLevel warn
../tools/bundle.sh
