# Frame composition format

A frame is addressed by a zero-based integer. A scene with 72 frames at 24 fps occupies exactly three seconds. Its last displayed local frame is 71. A key on frame 72 defines the end of the interpolation. The next scene starts there. Use `--check` to print those boundaries.

This complete project moves a marker along a measured line. A one-second hold after arrival gives the eye time to settle.

```json
{
  "title": "Arrival", "seed": 12, "format": "wide", "fps": 24, "score": "silent",
  "scenes": [{
    "id": "travel", "name": "Travel", "kind": "canvas", "frames": 72,
    "theme": "light", "palette": "lagoon",
    "layers": [
      {"shape":"line","color":"muted","stroke":4,"points":[[-600,0],[600,0]],"poses":[[0,960,540]]},
      {"shape":"ring","color":"accent","size":128,"stroke":6,"poses":[[0,1560,540]]},
      {"shape":"disc","color":"accent","size":80,"ease":"smooth","poses":[[0,360,540],[48,1560,540]]},
      {"shape":"text","color":"ink","size":56,"text":"Arrived","poses":[[48,1560,720]]}
    ]
  }]
}
```

## Project

All six fields are required. Write plain JSON. Unknown keys fail validation.

| Field | Values |
| --- | --- |
| title | 1–48 printable characters |
| format | wide 1920×1080, portrait 1080×1920, square 1440×1440 |
| fps | 24, 25, 30 or 60 |
| seed | integer 0–999999, inherited by each scene unless overridden |
| score | silent or bells, a synthesized instrumental track |
| scenes | 1–48 ordered scenes totaling at most five minutes |

## Scene

Supply a unique lowercase `id` starting with a letter and containing letters, digits or hyphens, up to 36 characters. Give it a `name` of up to 32 characters, a `kind`, `frames` for 1–60 seconds, `theme` light or dark and `palette` lagoon, pollen, clay, violet or ink. Palette names select combinations of Sift tokens.

| Kind | Subject |
| --- | --- |
| iris, bloom | Turning nested curves, a flower of folded contours |
| braid, chord | Interlocked loops, a pair of coupled oscillations |
| drift, current | Short traces through a field, stacked wave fronts |
| seedhead, weave | Phyllotaxis, tiled arcs |
| cascade, echo, split | Traveling letters, contour trails, offset rows |
| canvas | A blank field for custom layers |

For drawings, optional `layout` is full or plate. Plate pairs a title of up to 18 characters with the drawing. Optional `density` is 32–160, default 100. Type uses `name` as the copy, up to 12 characters. Type and canvas allow only full layout and omit density. All kinds allow these settings.

- `turns` sets 1–4 cycles with at least a second per cycle. Default 1. Layer animation uses its own keys.
- `transition` is cut, wipe, iris or dissolve. Open with a cut. The incoming shot includes transition time. Reduced motion cuts directly and holds procedural geometry at phase zero and layers at the midpoint. Ensure important labels are visible there.
- `caption` accepts up to 38 characters in portrait and 62 otherwise, about three words per second. Reserve the bottom 15% for this line.
- `layers` adds up to 64 marks in paint order. Canvas requires at least one.

## Layer

Provide `shape`, `color`, `poses` and the fields for that shape. Use logical colors ground, surface, ink, muted, accent, sea, coral, chartreuse, slate or oatmeal, or palette positions as strings "1" through "5". Check contrast against the actual background.

| Shape | Required fields |
| --- | --- |
| disc | size in pixels, the diameter |
| ring | size in pixels, the diameter, and stroke |
| bar | size in pixels, the width, and height |
| line | stroke and points as 2–256 local [x,y] pairs. Omit size |
| text | text of up to 80 characters and size in pixels |

Each pose is `[frame,x,y,scale,angle,opacity]`. Only the first three numbers are required. The defaults are 1, 0 degrees and 1. Use absolute scene coordinates measured from the upper left. Shapes are centered, lines use the local origin, text uses the centered baseline. Provide up to 256 poses in increasing order. The layer appears at its first key and disappears at optional exclusive `until` or scene end. Choose `ease` linear, smooth or hold. For loops, match the end pose to the start and add a full revolution to the angle.

## Files

Use fresh names. HTML embeds local fonts and the editable project. Repeat `--include other.json` for a switchable library. Save edited JSON before closing. PNG and SVG take `--frame N` and default to 0. A PNG with `--sheet` shows three samples per scene for up to 24 scenes. SVG with `--pen` contains only the drawing paths. WAV requires bells. MP4 uses H.264, AAC for bells and a matching SRT when captioned. Draft halves each dimension. For a custom FFmpeg executable set `SIFT_FFMPEG`.
