# Choosing a component

Every block has a required `type` and `title`. Use `caption` for the takeaway, `source` for attribution and `at` for a verified repo-relative file and line such as `src/cache.ts:42`. Labels and bodies are plain text. The renderer treats JSON as data. Use the component catalog for exact examples and [schema.json](schema.json) for field types. Semantic checks such as row widths run during validation.

## Draw a mechanism

- **flow, architecture, dependencies, decision-tree, schema, mind-map, state-machine** use nodes with a unique label, optional icon and short detail. Each edge is a triple of origin, verb and destination. Select the arrangement with `direction` set to `down` or `right` or let the figure reflow. Keep labels short. Split dense systems by boundary. Put primary and foreign keys in schema details. A replay is a list of one-based edge numbers paired with what changed. State machines require a continuous path. Cite the real transition in code. The renderer checks continuity, it cannot prove reachability in a program.
- **sequence, swimlane** take actor names and ordered message triples. Use swimlanes to distinguish ownership.
- **pipeline, layers, cycle, steps, ladder, roadmap** use pairs of a short stage and an explanation. Reserve cycle for actual repetition. Use **timeline, changelog, log** for dated observations. Include timezone and ordering.
- **anatomy, properties, callouts, keyboard** label small parts, attributes, details and shortcuts. **bits, segments, memory** represent proportional widths. Use the same unit across a figure.

## Compare quantities

- **line, step, area, columns, stacked, scatter, radar, heatmap, slope, small-multiples** take a unit, series names and rows of a label plus a number array. Use null for missing observations. Line and area use evenly spaced categories. Use numeric labels for scatter. Radar needs complete nonnegative values on at least three axes. Slope has two endpoints. A stacked column needs mutually exclusive parts. Avoid mixing incompatible scales. Use direct labels and a common baseline.
- **bars, diverging, lollipop, dot-plot, sparkline, waterfall, funnel, pareto, histogram** take label and number pairs with a unit. Waterfall takes signed changes. Histogram expects equal-width, pre-counted bins. Funnel stages are in process order. Pareto sorts by size.
- **donut, waffle, composition, treemap, pictogram, distribution** take nonnegative parts with a positive total. Limit categories to eight and combine only meaningful groups. Waffle and pictogram round to 100 marks. The adjacent list carries exact figures.
- **bullet, dumbbell, range, gantt, waterfall-trace, confidence** take label and two numbers with a unit. Use observed and target for bullet, paired measurements for dumbbell, start and end for spans. State the confidence level and method when known. **quadrant** takes two axis names and points in the 0–100 range.
- **metric** accepts a value, optional change text and a series of trend values. **progress, gauge, fraction** take a value, positive total and unit. Give a real denominator. **calculator** models a slider times a multiplier plus an optional offset. Label assumptions and avoid unsupported extrapolation.

## Review, teach and document

- **table, comparison, permissions, matrix, truth-table, risk-grid** use column labels and rectangular rows. Cells can be strings, numbers, booleans or null. Use table for sorting and filtering. Use permissions for boolean allow or deny cells.
- **before-after, pros-cons** need exactly two labeled sides. Use **requirements, decision, evidence, risks, test-results** to separate conclusions from observations. **checklist** is for temporary reader checks. State resets on reload.
- **glossary, faq, tabs, flashcards** use label and explanation pairs. **quiz** has options, a one-based answer number and an explanation. Print shows all answers. Avoid private or graded material.
- **code, terminal, file-tree, diff, json, request, response, stack-trace** take a text body and optional one-based highlight lines. JSON is pretty printed. Supply a unified diff with plus and minus lines. Never include real secrets.
- **quote, text, equation, note, warning, success** take a plain body. Use **links** for pairs of descriptive text and HTTP(S) URLs. **image** requires meaningful alt text and a PNG, JPEG or WebP data URI. Strip metadata before including approved images.

## Step through a change

- **array, queue, stack, linked-list, token-stream, call-stack, bit-register, memory-grid** take snapshots in `frames`. Each has a `note`, string `values` and optional `active` positions counted from 1. The array displays zero-based indices. Queue front is first, stack top is last, register bit zero is last. Use an empty array for an empty collection. State exactly which operation took place. Printing preserves every snapshot.
- **code-walkthrough** takes a plain `code` string and pairs of a one-based line number with an explanation in `steps`. **trace, conversation, derivation** use pairs of labels and explanations in `steps` to reveal an ordered history. Use an actual run or clearly identify a simulation.
- **box-plot** takes min, first quartile, median, third quartile and max after each label. **candlestick** takes low, open, close and high. **number-line** positions labeled values on a common scale. **balance** compares two nonnegative weights. **sankey** is a two-stage flow with positive quantities between named origins and destinations. **venn** lists members unique to either side or shared. Its areas are schematic.
- **annotated-image** accepts the same local data and alternative text as image. Each marker is an x percentage, y percentage and description. Percentages start at the top left.
- **sensitivity** uses low and high scenarios around a baseline. **scorecard** computes a weighted mean of scores from 0 to 100. Name and justify the weights. **rank-change** compares previous and current positions. **unit-conversion** multiplies by each scale and adds the corresponding offset.
