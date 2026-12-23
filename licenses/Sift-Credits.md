# Credits

Sift Design is built on other people's work. Thank you to everyone below.

## Third-party libraries

### Components and interface

| Library | Used for | License |
|---|---|---|
| [shadcn/ui](https://ui.shadcn.com) | The component kit in `packages/ui` is adapted from shadcn/ui (CLI 4.23.0, new-york style; trace, code block and questionnaire from CLI 4.24.1, radix-vega style), and the blocks follow its blocks idea. The `shimmer` text utility comes from its `shadcn/tailwind.css`. The untouched sources are kept in `packages/ui/upstream/shadcn-4.23.0-new-york/` and `packages/ui/upstream/shadcn-4.24.1-radix-vega/`. | MIT |
| [@shadcn/react](https://ui.shadcn.com/docs/react) | The headless message scroller and questionnaire under the kit versions | MIT |
| [cn](https://github.com/shadcn-ui/cn) | Class-name merging used by every kit component | MIT |
| [Radix UI](https://www.radix-ui.com) | Accessible primitives under most kit components | MIT |
| [Base UI](https://base-ui.com) | The primitive under the combobox | MIT |
| [ui-sdk](https://ui-sdk.dev) | The parts under the meter, segmented control and timeline (`@ui-sdk/react` and `@ui-sdk/core` 0.1.0-beta.24, by Vercel Labs). The ui-sdk skill for coding agents in `.claude/skills/ui-sdk/` comes from the same project. Used under the [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). | Apache-2.0 |
| [Motion](https://motion.dev) | Springs, layout animation and gestures | MIT |
| [Tailwind CSS](https://tailwindcss.com) | Styling | MIT |
| [Tabler Icons](https://tabler.io/icons) | Icons | MIT |
| [Sonner](https://sonner.emilkowal.ski) | Toasts | MIT |
| [Vaul](https://vaul.emilkowal.ski) | Drawer | MIT |
| [cmdk](https://cmdk.paco.me) | Command menu | MIT |
| [Embla Carousel](https://www.embla-carousel.com) | Carousel | MIT |
| [React DayPicker](https://daypicker.dev) | Calendar | MIT |
| [input-otp](https://input-otp.rodz.dev) | One-time code input | MIT |
| [React Resizable Panels](https://github.com/bvaughn/react-resizable-panels) | Resizable panels | MIT |
| [Recharts](https://recharts.org) | Charts | MIT |
| [dnd kit](https://dndkit.com) | Drag and drop in the workbench block | MIT |
| [React Hook Form](https://react-hook-form.com) and [Zod](https://zod.dev) | Forms and validation | MIT |
| [date-fns](https://date-fns.org) | Date formatting | MIT |
| [React](https://react.dev) and [Vite](https://vite.dev) | The apps and their builds | MIT |

### AI components

The AI components in `packages/ui/src/ai` follow the [shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements) patterns (shadcn/ui 4.24.1, MIT). Twenty-six of them are rebuilt on those patterns, as the shadcn/ui migration guide describes. All of them keep the component names and props of [AI SDK Elements](https://elements.ai-sdk.dev) 1.9.1 by Vercel, which they were first adapted from under the Apache License 2.0. The components that shadcn/ui did not rebuild still follow AI SDK Elements. The styling, motion, demos and reference documentation are new, and each component lists its changes from upstream on the [AI elements](https://github.com/akstspace/sift-design/blob/c069e147fd010e7c4c3dc5e0386ddee56b779259/packages/ui/docs/ai.md) page. The saved pattern pages and examples are in `packages/ui/upstream/shadcn-ai-elements-4.24.1/`. The untouched AI SDK Elements sources and their license are in `packages/ui/upstream/ai-elements-1.9.1/`.

| Library | Used for | License |
|---|---|---|
| [shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements) | The patterns that 26 AI components are rebuilt on: chat, messages, prompt input, reasoning, tools, sources, plans, code and developer output | MIT |
| [AI SDK Elements](https://elements.ai-sdk.dev) | The first source of the 49 AI components, and the source of the workflow canvas, voice and other components that shadcn/ui did not rebuild | Apache-2.0 |
| [AI SDK](https://ai-sdk.dev) | Message, tool and usage types shared by the AI components | Apache-2.0 |
| [Streamdown](https://streamdown.ai) | Rendering streamed Markdown in messages and reasoning | Apache-2.0 |
| [React Flow](https://reactflow.dev) | The workflow canvas, nodes and edges | MIT |
| [Media Chrome](https://www.media-chrome.org) | Audio player controls | MIT |
| [react-jsx-parser](https://github.com/TroyAlford/react-jsx-parser) | Rendering generated JSX in the JSX preview | MIT |
| [nanoid](https://github.com/ai/nanoid) | Attachment IDs in the prompt input | MIT |
| [Shiki](https://shiki.style) | Highlighting the kit code block, tool output and fenced code in messages | MIT |

### Website

| Library | Used for | License |
|---|---|---|
| [react-markdown](https://github.com/remarkjs/react-markdown) and [remark-gfm](https://github.com/remarkjs/remark-gfm) | Rendering the guides | MIT |
| [Shiki](https://shiki.style) | Highlighting block source | MIT |

### Fonts

| Font | License |
|---|---|
| [Albert Sans](https://github.com/usted/Albert-Sans) | SIL Open Font License 1.1 |
| [IBM Plex Sans and IBM Plex Mono](https://github.com/IBM/plex) | SIL Open Font License 1.1 |

### Capture and checks

| Tool | Used for | License |
|---|---|---|
| [Playwright](https://playwright.dev) | Screenshots, filmstrips and recordings | Apache 2.0 |
| [axe-core](https://github.com/dequelabs/axe-core) | Accessibility checks | MPL 2.0 |
| [FFmpeg](https://ffmpeg.org) and [libwebp](https://developers.google.com/speed/webp) | Encoding motion clips | LGPL 2.1+ and BSD |

## Skills used

| Skill | Used for |
|---|---|
| [Impeccable](https://impeccable.style/) by Paul Bakaus ([source](https://github.com/pbakaus/impeccable)) | Design context, the anti-pattern detector, and the critique and audit passes every block and the website went through. Install it with `npx impeccable install`; [review](https://github.com/akstspace/sift-design/blob/c069e147fd010e7c4c3dc5e0386ddee56b779259/docs/review.md) describes the loop. |
