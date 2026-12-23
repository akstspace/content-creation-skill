# Release review

## Scope and method

One design review and one confirmation after fixes, following the [Sift review guide](https://raw.githubusercontent.com/akstspace/sift-design/main/docs/review.md). Impeccable context, craft, motion, critique and audit guidance informed the review. The source detector reported no findings in the application code.

⚠️ DEGRADED: single-context (sub-agents declined by user)

The design critique and technical inspection were performed by one reviewer. The design check focused on following one lookup, comparing its timing, finding a specific figure and reading a printed copy. The interactive replay keeps the changing edge and its explanation together. Search can take the reader directly to a matching figure in docs mode.

## Findings and confirmation

| Issue | Consequence | Change and check |
| --- | --- | --- |
| High contrast mode left an action label with insufficient contrast | The next event could be hard to identify | Use system button colors. The forced-colors state passes axe. |
| The diagram enforced a minimum width on narrow pages | A branch could sit beyond the visible area | Fit the initial graph within its region and retain zoom. The mobile fit assertion passes. |
| The print viewport differed from the page width | The final chart label could be lost | Constrain the print width and verify the full category sequence with PDF.js. |
| A mobile graph layout could add a trailing blank sheet | Printed guides wasted a page | Use a consistent print layout. The sample guide fits two pages. |
| The encoder terminated at a video frame limit | Audio could end early | Bound the output by duration. Compare audio and video durations with both offline adapters. |

## Evidence

- The [axe report](review/audit.json) records 91 Chromium states, zero violations, no page overflow and no recorded runtime errors. Checks include both palettes, 1280px and 390px, reduced motion on mobile, a 360px screen, 320px with enlarged text, forced colors, search with no matches, keyboard focus return, table filtering, a quiz, replay, a chart table, queue steps and slide navigation. Each catalog section was visited. Individual controls have different coverage.
- [Light desktop](review/light-1280.png) and [dark mobile](review/dark-390.png) show the example reader. The exported Vite project built in a fresh directory and passed separate light and dark checks for search, navigation, direct links, Back and axe. See [desktop docs](review/site-light.png) and [mobile docs](review/site-dark.png).
- Timestamped strips cover slide movement at [desktop](review/light-1280-strip.png) and [390px](review/dark-390-strip.png). [Desktop recording](review/light-1280-motion-slide.webp) and [phone recording](review/dark-390-motion-slide.webp) exercise rapid reversal. Review used sampled frames and timestamped strips. Playback speed was not judged on physical devices.
- The [guide PDF](../examples/cache.pdf) and [silent MP4](../examples/cache.mp4) use fictional data. Checks cover selectable PDF text, chart endpoints, hidden material, final animation frames, landscape and portrait dimensions, stream types, caption timing and consent rejection. Both narration adapters were tested with local tones. No live provider calls were made.

## Limits

These checks cover the bundled examples in headless Chromium. Real devices, other browser engines, screen readers, live speech quality and provider billing were outside the test. Large user-supplied diagrams, tables and captions still need review. The exported site bundles the chart and diagram libraries, so Vite reports a large JavaScript chunk. No changes to shared Sift tokens or kit sources were needed.
