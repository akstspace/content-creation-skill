# Release review

## Scope and method

One design review and one confirmation after fixes, following the [Sift review guide](https://raw.githubusercontent.com/akstspace/sift-design/main/docs/review.md). Impeccable context, craft, motion, critique and audit guidance informed the review. The source detector reported no findings in the application code.

⚠️ DEGRADED: single-context (sub-agents declined by user)

The design critique and technical inspection were performed by one reviewer. The design check focused on following one lookup, comparing its timing, finding a specific figure and reading a printed copy. The interactive replay keeps the changing edge and its explanation together. Search can take the reader directly to a matching figure in docs mode. The PDF pass checked the contents page, chapter breaks, chart legends, data tables, dark pages and footer numbering.

## Findings and confirmation

| Issue | Consequence | Change and check |
| --- | --- | --- |
| High contrast mode left an action label with insufficient contrast | The next event could be hard to identify | Use system button colors. The forced-colors state passes axe. |
| The diagram enforced a minimum width on narrow pages | A branch could sit beyond the visible area | Fit the initial graph within its region and retain zoom. The mobile fit assertion passes. |
| The print viewport differed from the page width | The final chart label could be lost | Constrain the print width and verify the full category sequence with PDF.js. |
| Sequence diagrams had no lifelines and their arrows floated between actor columns | Readers could not trace which actor sent or received a message | Draw a vertical lifeline under every actor, align each arrow from source centre to target centre, add a source dot, highlight the active lifelines and pin actor labels to the top row. See the [fixed sequence diagram](review/sequence-fixed.png). A geometry test checks the lifelines and both arrow endpoints. |
| Print pages used narrow 14 mm margins, split chapters at arbitrary points and had no contents page or page numbers | Printed guides felt cramped and were harder to navigate | Use 18 mm side margins, 18 mm at the top, 22 mm at the bottom and 20 × 24 px card padding. Add a title and contents page, start every chapter on a new page and add a running footer with `Page X of Y`. Verify the six-page guide, its outline and its content order in PDF.js. |
| Chart controls and calculator sliders printed as inactive UI; dark PDF margins clashed with the page | Printed figures looked broken and the dark copy had a light frame | Print static chart legends and data tables, print the calculator’s starting value and meter, and match the dark paper colour with `Canvas`. Check light and dark page captures. |
| The sample guide had seven sparse blocks and only one two-bar chart | Readers could not see the breadth of visual explanations | Expand the guide to 13 figures: architecture, sequence, bars, line plot, waffle, calculator, before-and-after, code, FAQ, quiz, timeline, state machine and area chart. Add a response-time plot and state diagram to the slide deck. Use fictional data throughout. |
| A mobile graph layout could add a trailing blank sheet | Printed guides wasted a page | Use a consistent print layout with controlled figure breaks. The sample guide fits six pages and the catalog fits 42. |
| The encoder terminated at a video frame limit | Audio could end early | Bound the output by duration. Compare audio and video durations with both offline adapters. |

## Evidence

- The [axe report](review/audit.json) records 91 Chromium states, zero violations, no page overflow and no recorded runtime errors. Checks include both palettes, 1280px and 390px, reduced motion on mobile, a 360px screen, 320px with enlarged text, forced colors, search with no matches, keyboard focus return, table filtering, a quiz, replay, a chart table, queue steps and slide navigation. Each catalog section was visited. Individual controls have different coverage. A dedicated geometry check also confirms sequence lifelines, actor rows and arrow endpoints; the mobile sequence scrolls inside its region without page overflow.
- [Light desktop](review/light-1280.png) and [dark mobile](review/dark-390.png) show the example reader. The exported Vite project built in a fresh directory and passed separate light and dark checks for search, navigation, direct links, Back and axe. See [desktop docs](review/site-light.png) and [mobile docs](review/site-dark.png).
- Timestamped strips cover slide movement at [desktop](review/light-1280-strip.png) and [390px](review/dark-390-strip.png). [Desktop recording](review/light-1280-motion-slide.webp) and [phone recording](review/dark-390-motion-slide.webp) exercise rapid reversal. Review used sampled frames and timestamped strips. Playback speed was not judged on physical devices.
- The [guide PDF](../examples/cache.pdf) uses A4 pages with the [contents page](review/pdf-light-page-1.png), printed charts and tables on [page 3](review/pdf-light-page-3.png) and the matching [dark page](review/pdf-dark-page-3.png). It has six pages, selectable text, 13 figures, PDF outline bookmarks, static chart legends instead of buttons, a printed calculator result and `Page X of Y` footers. Automated checks assert page order, chapter breaks, margins, footer numbers and chart values.
- The [narrated MP4](../examples/cache.mp4) and catalog PDF use fictional data. Checks cover hidden material, final animation frames, landscape and portrait dimensions, stream types, caption timing and consent rejection. Both narration adapters were tested with local tones. The published cache example uses Edge TTS with en-US-AriaNeural. Automated tests stay offline.

## Limits

These checks cover the bundled examples in headless Chromium. Real devices, other browser engines, screen readers, live speech quality and provider billing were outside the test. Large user-supplied diagrams, tables and captions still need review. Chromium controls the PDF outline title text and post-processes footer fonts with a system fallback. The exported site bundles the chart and diagram libraries, so Vite reports a large JavaScript chunk. No changes to shared Sift tokens or kit sources were needed.

## Sift Frames and Studio

The main review followed one edit from a seeded sketch to an exported movie. The confirmation pass checked the offline sketchbook and the native browser editor separately. The same reviewer inspected both. The Impeccable detector returned no findings for the Frames interface and Studio shell. Shared kit and token files stayed unchanged.

| Finding | Fix and verification |
| --- | --- |
| The wide workspace clipped the picture and transport on a phone | At narrow widths the editor opens a single dock group. Panel shortcuts preserve access to the other groups. The [390px preview](review/studio/phone-light.png) and [timeline](review/studio/phone-timeline.png) show the result. All deliberately retains the scrollable desktop workspace. |
| The native timeline, speed control, variables and assets had incomplete names or nested actions | Separate the action targets, label fields, expose sash positions and give focused tabs a Delete shortcut. Compare the visible names with the accessible names in both themes. |
| The audio lane could fail to draw a waveform | Pass the local FFmpeg and FFprobe executables through the native launcher. Check the waveform, playback, seeking and an encoded AAC track. |
| Forced colors and reduced motion needed separate treatment | Use system colors for sketchbook controls and hold the artwork under reduced motion. Verify single-frame stepping changes the clock while the picture stays still. Studio reduces interface motion while preserving the authored film during playback. |

- The [sketchbook audit](review/frames/audit.json) covers 45 Chromium states across five projects. Both palettes, 390px, reduced motion, forced colors, enlarged text, a failed import, editing and frame stepping are included. View [desktop](review/frames/light-1280-start.png) and [phone](review/frames/dark-390-start.png) captures.
- The [Studio audit](review/studio/audit.json) covers 10 Chromium states, including both palettes and reduced motion at 390px. See [light](review/studio/desk-light.png), [dark](review/studio/desk-dark.png) and [phone after saving a title](review/studio/phone-dark.png). The test verifies 11 clips, Play and Pause, a seek to frame 192, a step to 193, a variable edit, Set default, undo, redo and reload. Its native export check verifies a 24-frame H.264 movie and AAC audio.
- Both new reports show zero axe violations, page overflow or recorded runtime errors in the captured states. These are sampled workflows. Full coverage of every upstream panel, assistive technology and physical device remains unverified.
- The full native export of *Resonance* was checked separately at 1920×1080, 480 frames and 20 seconds of picture and AAC. Sampled motion strips show [Resonance](review/frames/resonance-strip.jpg), [Alignment](review/frames/alignment-strip.jpg) and [Sound check](review/frames/type-strip.jpg). The downloadable Resonance preview is 960×540 to keep the repository small.
- The single-clip HyperFrames export passed lint and a six-frame snapshot check. The editable five-scene import had zero lint errors and one file-density warning. It keeps the five scenes on one timeline. Hardware plotting, the separate desktop application and external services were outside this review.
