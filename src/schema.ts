import { z } from "zod"

const text = z.string().trim().min(1),
  n = z.number(),
  words = z.array(text).nonempty()
const row = z.tuple([text, text])
const pairs = z.array(row).nonempty()
const base = {
  title: text,
  caption: text.optional(),
  source: text.optional(),
  at: text.regex(/^(?![\\/])(?!.*(?:^|[\\/])\.\.(?:[\\/]|$))[^:]+:[1-9]\d*$/).optional(),
}
const group = <const T extends readonly [string, ...string[]], P extends z.ZodRawShape>(types: T, props: P) =>
  z.strictObject({ ...base, type: z.enum(types), ...props })
const point = z.tuple([text, n])
const parts = z.array(point).nonempty()
const edge = z.tuple([text, text, text])
const item = z.strictObject({
  label: text,
  detail: text.optional(),
  icon: z
    .enum([
      "client",
      "service",
      "database",
      "cache",
      "file",
      "queue",
      "cloud",
      "user",
      "lock",
      "code",
      "branch",
      "clock",
      "box",
      "network",
    ])
    .optional(),
})
const chart = group(
  ["line", "area", "columns", "stacked", "step", "scatter", "heatmap", "slope", "radar", "small-multiples"],
  { unit: text, series: words.max(8), rows: z.array(z.tuple([text, z.array(n.nullable())])).nonempty() },
)
const graph = group(
  ["flow", "architecture", "state-machine", "decision-tree", "dependencies", "mind-map", "schema"],
  {
    nodes: z.array(item).nonempty(),
    edges: z.array(edge).nonempty(),
    direction: z.enum(["down", "right"]).optional(),
    replay: z
      .array(z.tuple([z.int().positive(), text]))
      .nonempty()
      .optional(),
  },
)
const dataImage = z.string().regex(/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/)
const percent = n.min(0).max(100)
const index = z.int().positive()
const frame = z.strictObject({ note: text, values: z.array(text), active: z.array(index).optional() })
const kinds = [
  group(
    ["array", "queue", "stack", "linked-list", "token-stream", "call-stack", "bit-register", "memory-grid"],
    { frames: z.array(frame).nonempty() },
  ),
  group(["code-walkthrough"], { code: text, steps: z.array(z.tuple([index, text])).nonempty() }),
  group(["derivation", "conversation", "trace"], { steps: pairs }),
  group(["box-plot"], { unit: text, items: z.array(z.tuple([text, n, n, n, n, n])).nonempty() }),
  group(["number-line"], { unit: text, items: parts }),
  group(["candlestick"], { unit: text, items: z.array(z.tuple([text, n, n, n, n])).nonempty() }),
  group(["venn"], { left: text, right: text, onlyLeft: words, onlyRight: words, both: words }),
  group(["balance"], { unit: text, items: z.tuple([point, point]) }),
  group(["sankey"], { unit: text, flows: z.array(z.tuple([text, text, n.positive()])).nonempty() }),
  group(["annotated-image"], {
    alt: text,
    data: dataImage,
    markers: z.array(z.tuple([percent, percent, text])).nonempty(),
  }),
  group(["scorecard"], { criteria: z.array(z.tuple([text, n.positive(), percent])).nonempty() }),
  group(["sensitivity"], { baseline: n, unit: text, factors: z.array(z.tuple([text, n, n])).nonempty() }),
  group(["rank-change"], { items: z.array(z.tuple([text, index, index])).nonempty() }),
  group(["unit-conversion"], {
    unit: text,
    value: n,
    conversions: z.array(z.tuple([text, n.positive(), n])).nonempty(),
  }),
  graph,
  chart,
  group(
    [
      "bars",
      "diverging",
      "lollipop",
      "waterfall",
      "funnel",
      "pareto",
      "histogram",
      "sparkline",
      "dot-plot",
      "donut",
      "waffle",
      "composition",
      "treemap",
      "pictogram",
      "distribution",
    ],
    { unit: text, items: parts },
  ),
  group(["bullet", "dumbbell", "range", "gantt", "waterfall-trace", "confidence"], {
    unit: text,
    items: z.array(z.tuple([text, n, n])).nonempty(),
  }),
  group(["sequence", "swimlane"], { actors: words, messages: z.array(edge).nonempty() }),
  group(
    [
      "pipeline",
      "layers",
      "cycle",
      "ladder",
      "steps",
      "timeline",
      "changelog",
      "checklist",
      "faq",
      "glossary",
      "tabs",
      "flashcards",
      "before-after",
      "pros-cons",
      "evidence",
      "risks",
      "requirements",
      "roadmap",
      "callouts",
      "anatomy",
      "keyboard",
      "properties",
      "log",
      "decision",
      "test-results",
    ],
    { items: pairs },
  ),
  group(["table", "comparison", "matrix", "permissions", "truth-table", "risk-grid"], {
    columns: words,
    rows: z.array(z.array(z.union([text, n, z.boolean(), z.null()]))).nonempty(),
  }),
  group(
    [
      "code",
      "terminal",
      "diff",
      "json",
      "file-tree",
      "stack-trace",
      "request",
      "response",
      "equation",
      "quote",
      "text",
      "note",
      "warning",
      "success",
    ],
    { body: text, highlight: z.array(z.int().positive()).optional() },
  ),
  group(["metric"], {
    value: z.union([text, n]),
    change: text.optional(),
    trend: z.array(n).min(2).optional(),
  }),
  group(["progress", "gauge", "fraction"], { value: n.min(0), total: n.positive(), unit: text }),
  group(["quiz"], { options: words.min(2), answer: z.int().positive(), explanation: text }),
  group(["calculator"], {
    label: text,
    min: n,
    max: n,
    initial: n,
    step: n.positive(),
    multiplier: n,
    offset: n.optional(),
    unit: text,
  }),
  group(["bits", "segments", "memory"], { items: parts }),
  group(["links"], { items: z.array(z.tuple([text, z.url({ protocol: /^https?$/ })])).nonempty() }),
  group(["quadrant"], {
    x: text,
    y: text,
    items: z.array(z.tuple([text, n.min(0).max(100), n.min(0).max(100)])).nonempty(),
  }),
  group(["image"], { alt: text, data: dataImage }),
] as const

export const types = kinds.flatMap((k) => k.shape.type.options)
export const BlockSchema = z.discriminatedUnion("type", kinds).superRefine((b, ctx) => {
  const require = (ok: boolean, message: string) => {
    if (!ok) ctx.addIssue({ code: "custom", message })
  }
  const unique = (a: string[]) => new Set(a).size === a.length
  if ("nodes" in b || "actors" in b) {
    const labels = "nodes" in b ? b.nodes.map((n) => n.label) : b.actors
    const edges = "nodes" in b ? b.edges : b.messages
    require(unique(labels), "Use unique node or actor names")
    for (const [a, , c] of edges)
      require(labels.includes(a) && labels.includes(c), "Unknown endpoint on " + a + " → " + c)
    if ("nodes" in b)
      b.replay?.forEach(([index], i) => {
        require(index <= edges.length, "Replay edge numbers start at 1 and must exist")
        if (b.type === "state-machine" && i)
          require(edges[b.replay![i - 1][0] - 1]?.[2] ===
            edges[index - 1]?.[0], "A replay must continue from the last state")
      })
  }
  if ("columns" in b)
    require(unique(b.columns) &&
      b.rows.every((r) => r.length === b.columns.length), "Use unique headings and matching row widths")
  if ("series" in b) {
    require(unique(b.series) &&
      unique(b.rows.map((r) => r[0])) &&
      b.rows.every(
        (r) => r[1].length === b.series.length,
      ), "Use unique labels and one value per series, with null for gaps")
    if (b.type === "scatter")
      require(b.rows.every((r) => Number.isFinite(+r[0])), "Scatter uses numeric x labels")
    if (b.type === "slope") require(b.rows.length === 2, "Slope has two observations")
    if (b.type === "radar")
      require(b.rows.length >= 3 &&
        b.rows.every((r) =>
          r[1].every((v) => v !== null && v >= 0),
        ), "Radar needs at least three complete nonnegative axes")
  }
  if ("total" in b) require(b.value <= b.total, "Value exceeds total")
  if ("answer" in b) require(b.answer <= b.options.length, "Answer is a one-based option number")
  if ("initial" in b)
    require(b.min < b.max && b.initial >= b.min && b.initial <= b.max, "Check the slider bounds")
  if ("body" in b) {
    if (b.type === "json") {
      try {
        JSON.parse(b.body)
      } catch {
        require(false, "Body must contain valid JSON")
      }
    }
    require(!b.highlight?.some((i) => i > b.body.split("\n").length), "Highlighted line does not exist")
  }
  if ("frames" in b) {
    for (const f of b.frames) {
      require(!f.active?.some((i) => i > f.values.length), "Active positions are one-based and must exist")
      if (b.type === "bit-register")
        require(f.values.every((v) => v === "1" || v === "0"), "Bits must be 0 or 1")
    }
  }
  switch (b.type) {
    case "code-walkthrough":
      require(b.steps.every(([i]) => i <= b.code.split("\n").length), "Code step references a missing line")
      break
    case "balance":
      require(b.items.every(([, v]) => v >= 0) &&
        b.items.some(([, v]) => v > 0), "Use nonnegative weights with a positive total")
      break
    case "box-plot":
      require(b.items.every(
        ([, a, c, d, e, f]) => a <= c && c <= d && d <= e && e <= f,
      ), "Use min, Q1, median, Q3, max in ascending order")
      break
    case "candlestick":
      require(b.items.every(
        ([, l, o, c, h]) => l <= Math.min(o, c) && Math.max(o, c) <= h,
      ), "Use low, open, close, high in that order")
      break
    case "sensitivity":
      require(b.factors.every(
        ([, l, h]) => l <= b.baseline && b.baseline <= h,
      ), "Bounds must include the baseline")
      break
    case "donut":
    case "waffle":
    case "composition":
    case "treemap":
    case "pictogram":
    case "distribution":
    case "memory":
    case "bits":
    case "segments":
    case "pareto":
    case "histogram":
    case "funnel":
      require(b.items.every((i) => i[1] >= 0) &&
        b.items.some((i) => i[1] > 0), "Use nonnegative parts and a positive total")
      break
    case "gantt":
    case "waterfall-trace":
    case "range":
    case "confidence":
      require(b.items.every((i) => i[2] >= i[1]), "End precedes start")
      break
    case "before-after":
    case "pros-cons":
      require(b.items.length === 2, "Use exactly two sides")
  }
})
const Chapter = z.strictObject({
  title: text,
  id: text.regex(/^(?!(?:root|main|data)$)[a-z][a-z0-9-]*$/).optional(),
  summary: text.optional(),
  blocks: z.array(BlockSchema).nonempty(),
  narration: text.max(320).optional(),
  seconds: n.min(1).max(120).optional(),
})
export const DocumentSchema = z
  .strictObject({
    title: text,
    summary: text.optional(),
    lang: text.optional(),
    mode: z.enum(["article", "deck", "docs"]).optional(),
    chapters: z.array(Chapter).nonempty(),
  })
  .refine(
    (d) => new Set(d.chapters.map((c, i) => c.id ?? "chapter-" + (i + 1))).size === d.chapters.length,
    "Use unique chapter IDs",
  )
export type Doc = z.infer<typeof DocumentSchema>
export type Block = z.infer<typeof BlockSchema>
export type Of<K extends Block["type"]> = Block extends infer B
  ? B extends { type: infer T }
    ? K extends T
      ? B
      : never
    : never
  : never
export const validate = (doc: unknown) => DocumentSchema.parse(doc)
export const schema = () => z.toJSONSchema(DocumentSchema)
