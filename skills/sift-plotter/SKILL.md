---
name: sift-plotter
description: Design monochrome line art for a pen plotter, A4 paper, single-ink vector printing or engraving proofs. Generate an editable seeded drawing and a physical-size path-only SVG with margins.
license: MIT
---

# Sift Plotter

If both a physical pen drawing and digital vector art (`sift-code-art`) fit, ask how the user will use the drawing and wait unless they already chose or delegated.

Design around a single nib. Use line direction, density and crossing frequency to create tone. Leave a recognizable open area near the center or the perimeter. Ask for paper size or nib width only when it affects the requested result. The built-in drawing is centered on portrait A4 with a nominal 0.30 mm stroke.

Set `PEN` to this folder. Use Node and the adjacent sift-frames skill. Read [Bend and return](print.json). Its three scenes explore tiled arcs, interlocking loops and a contour rose. Use one of the eight drawing kinds for a pen export. The exporter takes only procedural paths, omitting backgrounds, lettering, overlay layers, captions, animation and transitions.

```sh
F="$PEN/../sift-frames/scripts/frames.mjs"
cp -n "$PEN/print.json" drawing.json
node "$F" drawing.json --check
node "$F" drawing.json select.html
node "$F" drawing.json compass.svg --pen --frame 284
```

## Proof before drawing

1. Find a phase where lines separate. Scrub in the player and record the integer frame. Examine a monochrome SVG at 100% physical scale. Reduce density first where repeated passes would soak the paper.
2. Check `width="210mm"`, `height="297mm"` and `viewBox="0 0 210 297"`. The origin is translated to (105, 148.5) with scale 0.18. A 1000-unit drawing spans 180 mm, leaving 15 mm at either side before stroke expansion. Measure the transformed bounds of the chosen paths. Respect the machine's actual printable area.
3. Inspect the SVG for black stroke, no fills, no bitmap or external references, no text outlines required and no stray marks. Look for repeated segments, excessive pen lifts and travel between unrelated strokes. Preserve intended crossings. Keep a copy of the unoptimized original.
4. Deliver SVG, source JSON, seed, frame, paper size and intended stroke. For a different page, update the millimeter dimensions, viewBox, center, scale and inverse stroke width together. Recheck the proof. A file check cannot establish actual ink spread. Label it as a digital proof until tested on paper.

Leave hardware control to an explicitly authorized operation. The skill produces vector artwork only.
