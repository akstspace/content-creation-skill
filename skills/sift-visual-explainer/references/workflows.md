# From evidence to figures

These recipes adapt Nico Bailon's [Visual Explainer workflows](https://github.com/nicobailon/visual-explainer/tree/main/plugins/visual-explainer/commands). Shape them to the reader's question.

## Architecture and state

Start with the smallest end-to-end path that answers the question. Trace one real request, ownership change or failure. Label who calls whom, what crosses each boundary, and where state persists. Use a sequence for order, a schema for relationships or a flow for branching. Separate exceptional paths when a single diagram becomes dense. For a state machine, trace the reducer or handlers and include guards, effects, retries and exits. A replay is an illustrative path through the specified edges. Never imply the renderer enumerated every state or ran the application.

## Diff and plan review

Establish the actual comparison base, the working changes and the requirements. Read changed code in context and inspect callers, tests and migration constraints. Lead with the consequential finding, show a before-after path or a short diff, then give the triggering condition, consequence, location, remedy and test. Record what remains unverified. If there is no finding, state scope and remaining uncertainty. Use [review.json](../examples/review.json) as a structural example.

For a plan, map each acceptance criterion to the proposed change, evidence, status and gap. Follow one slice through implementation order, prerequisites, data changes, failure behavior, release and rollback. Distinguish a proposed test from a passing result.

## Compare, fact-check or recap

Use identical axes, time windows and denominators. Explain trade-offs, who benefits and what would change the recommendation. Use a comparison table when precise lookup matters. Use a side-by-side figure for structural differences. For a fact-check, map every disputed claim to the source material and retain conflicts or missing evidence. For a recap, bound the period and distinguish merged work, work in progress, observed results and decisions still pending.

## Teach a concept

Frame the question around an input a reader can follow. Show the minimum mechanism. Then change one variable, reveal a counterexample or step through the boundary case. Use a quiz only when the reader benefits from practice. A good caption can stand on its own when printed. See [cache.json](../examples/cache.json).

## Slides and documentation

For a deck, give each chapter one claim and a figure that fits the projector. Keep the title stable, and let the chapter title advance the argument. Inspect every slide and verify arrow keys and direct navigation. See [deck.json](../examples/deck.json).

For a documentation site, inventory actual user journeys, existing routes, supported versions and unresolved limits. Preserve an existing project's structure when integrating. In a new manual, choose stable lowercase chapter IDs and short, searchable block titles. Put prerequisites and a working first example before optional branches. Include the exact inputs and expected output for commands, a troubleshooting path and a reference for repeated lookup. Validate examples in a safe environment. Give each chapter a clear destination. Verify all internal links, navigation, search, print and reload. See [site.json](../examples/site.json).
