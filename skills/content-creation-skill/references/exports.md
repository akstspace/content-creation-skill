# Export notes

## HTML

The reader includes React, Sift styles, fonts, diagrams and data in one HTML file. Open it directly with JavaScript enabled. Reading requires no web requests. The theme follows the system initially and the reader can switch it. For a repeatable capture use `?theme=dark` or `?theme=light`. Article mode is sequential. Deck and docs modes use chapter hashes. Docs also supports `#chapter-id/2` for the second block.

For a browsable reference, run the following from a writable folder.

```sh
node "$SKILL/scripts/render.mjs" "$SKILL/examples/catalog.json" catalog.html --gallery
```

Gallery mode exposes each block's JSON and a copy control. Use it for authoring examples.

## PDF

Install Playwright in a trusted tools directory or use a full checkout with `npm ci`. The renderer looks for Playwright relative to itself and the working directory. In a separate tools directory, install with `npm install --no-save playwright` and `npx playwright install chromium`. Run the renderer from there with absolute source and destination paths. Keep dependency installs out of unrelated application projects.

Generate an A4 PDF with `node "$SKILL/scripts/render.mjs" guide.json guide.pdf`. Add `--dark` for dark output. The renderer prints all chapters, reveals hidden answers, lists replay steps, includes chart tables and starts new deck chapters on new pages. Long slides can span pages. Keep labels short and split wide matrices. Verify page count, order, text selection, figures, first and last labels and page breaks. Browser Print is also available.

The print layout uses a title and contents page for articles, docs and catalogues, then starts each chapter on a new page. A4 pages keep 18 mm side margins, 18 mm at the top and 22 mm at the bottom for the running footer. Content stays within 174 mm; cards keep 20 × 24 px internal padding. The renderer adds the document title and `Page X of Y` to the footer, embeds the outline and tagged structure, turns interactive chart controls into static legends, prints chart data tables, and prints calculated values from interactive calculators. Dark PDFs use Sift’s dark palette with a matching page background. Decks omit the contents page and begin each slide on a new page.

## Documentation site

```sh
node "$SKILL/scripts/render.mjs" guide.json --site manual
cd manual
npm install
npm run build
```

The directory must be new. It contains editable `content.json`, `src/`, the Sift kit, fonts, licenses, TypeScript and Vite configuration. Keep chapter IDs stable when updating the source. Use `npm run dev` for local editing. The production command typechecks and bundles the site. Serve the contents of `dist/` from a static host when authorized. Relative assets and hash routes work below a path prefix. Keep license notices with the distribution. A deployment is a separate action.

## Quality checks

Use [Sift’s review guide](https://raw.githubusercontent.com/akstspace/sift-design/main/docs/review.md). Inspect light and dark at desktop and 390px, enlarged text, keyboard navigation, focus return, reduced motion, search with no matches and the most complex figure. Run axe in the rendered states and resolve violations. Capture motion when it conveys meaning. With a full checkout, `npm run review` checks the bundled examples. Check the newly generated document separately. Do not describe a new document as tested on the strength of example results.
