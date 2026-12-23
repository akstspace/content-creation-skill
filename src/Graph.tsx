import { Graph, layout, type Point } from "@dagrejs/dagre"
import { useId, useMemo, useState } from "react"
import {
  IconBrowser,
  IconServer,
  IconDatabase,
  IconBolt,
  IconFile,
  IconStack2,
  IconCloud,
  IconUser,
  IconLock,
  IconCode,
  IconGitBranch,
  IconClock,
  IconBox,
  IconNetwork,
  IconMinus,
  IconPlus,
  IconArrowRight,
  IconArrowLeft,
  IconArrowBackUp,
} from "@tabler/icons-react"
import { Button } from "@sift-design/ui/button"
import { Progress } from "@sift-design/ui/progress"
import { useIsMobile } from "../packages/ui/src/hooks/use-mobile"
import type { Of } from "./schema"
import { useStatic } from "./shared"

const icons = {
  client: IconBrowser,
  service: IconServer,
  database: IconDatabase,
  cache: IconBolt,
  file: IconFile,
  queue: IconStack2,
  cloud: IconCloud,
  user: IconUser,
  lock: IconLock,
  code: IconCode,
  branch: IconGitBranch,
  clock: IconClock,
  box: IconBox,
  network: IconNetwork,
}
type Diagram = Of<"flow">
function wrap(s: string, width: number) {
  const lines: string[] = []
  let rest = s
  while (rest.length > width) {
    const space = rest.lastIndexOf(" ", width)
    const end = space > width / 2 ? space : width
    lines.push(rest.slice(0, end))
    rest = rest.slice(end).trimStart()
  }
  if (rest) lines.push(rest)
  return lines
}

function draw(b: Diagram, down: boolean) {
  const graph = new Graph({ multigraph: true })
  graph.setGraph({
    rankdir: down ? "TB" : "LR",
    nodesep: 32,
    ranksep: down ? 54 : 48,
    marginx: 12,
    marginy: 12,
  })
  const names = b.nodes.map((n) => n.label)
  const nodes = b.nodes.map((n, i) => {
    const name = wrap(n.label, 16),
      detail = wrap(n.detail ?? "", 21)
    const width = 164,
      height = 34 + 20 * name.length + 17 * detail.length + (n.icon ? 32 : 0)
    graph.setNode(String(i), { width, height })
    return { ...n, name, detail, width, height }
  })
  const edges = b.edges.map(([a, verb, c], i) => {
    const name = String(i),
      v = String(names.indexOf(a)),
      w = String(names.indexOf(c))
    const lines = wrap(verb, 14),
      width = Math.max(...lines.map((l) => l.length)) * 8 + 14,
      height = lines.length * 16 + 6
    graph.setEdge(v, w, { width, height, labelpos: "c" }, name)
    return { v, w, name, lines, width, height }
  })
  layout(graph)
  return {
    width: graph.graph().width!,
    height: graph.graph().height!,
    nodes: nodes.map((n, i) => ({ ...n, x: graph.node(String(i)).x!, y: graph.node(String(i)).y! })),
    edges: edges.map((e) => ({
      ...e,
      ...(graph.edge(e.v, e.w, e.name) as { x: number; y: number; points: Point[] }),
    })),
  }
}

export function DiagramView({ b }: { b: Diagram }) {
  const mobile = useIsMobile(),
    fixed = useStatic(),
    arrow = useId()
  const [step, go] = useState(0),
    [zoom, scale] = useState(1)
  const down = b.direction
    ? b.direction === "down"
    : (mobile && fixed !== "print") || ["dependencies", "decision-tree"].includes(b.type)
  const g = useMemo(() => draw(b, down), [b, down])
  const replay = b.replay
  const active = fixed === "print" ? undefined : replay?.[step]
  const index = active ? active[0] - 1 : -1
  const current = b.edges[index]
  return (
    <>
      <div className="map-tools interactive">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Zoom out"
          disabled={zoom <= 0.5}
          onClick={() => scale(zoom - 0.25)}
        >
          <IconMinus />
        </Button>
        <Button variant="ghost" onClick={() => scale(1)}>
          {zoom === 1 ? "Fit" : Math.round(zoom * 100) + "%"}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Zoom in"
          disabled={zoom >= 3}
          onClick={() => scale(zoom + 0.25)}
        >
          <IconPlus />
        </Button>
      </div>
      <div className="overflow map" tabIndex={0} aria-label={b.title} role="region">
        <svg
          role="img"
          aria-label={
            b.nodes.map((n) => [n.label, n.detail].filter(Boolean).join(", ")).join(". ") +
            ". " +
            b.edges.map((e) => e.join(" ")).join(". ")
          }
          viewBox={`0 0 ${g.width} ${g.height}`}
          style={{ width: zoom * 100 + "%", maxWidth: zoom * g.width * 1.12, minWidth: 0 }}
        >
          <defs>
            {["ink", "accent"].map((k) => (
              <marker
                key={k}
                id={arrow + k}
                viewBox="0 0 10 10"
                markerWidth="8"
                markerHeight="8"
                refX="9"
                refY="5"
                orient="auto"
              >
                <path d="M1 1 L9 5 L1 9" stroke={`var(--${k})`} strokeWidth="1.6" fill="none" />
              </marker>
            ))}
          </defs>
          {g.edges.map(({ lines, x, y, width, height, points }, i) => {
            const color = i === index ? "accent" : "ink"
            return (
              <g key={i} className={i === index ? "active-edge" : ""}>
                <polyline
                  points={points.map((p) => p.x + "," + p.y).join(" ")}
                  stroke={`var(--${color})`}
                  strokeLinejoin="round"
                  strokeWidth={i === index ? 2.6 : 1.4}
                  fill="none"
                  markerEnd={`url(#${arrow + color})`}
                  strokeDasharray={active && index !== i ? "5 4" : undefined}
                />
                <rect
                  x={x - width / 2}
                  y={y - height / 2}
                  width={width}
                  height={height}
                  rx="6"
                  fill={i === index ? "var(--accent-soft)" : "var(--surface)"}
                />
                {lines.map((l, j) => (
                  <text key={j} x={x} y={y - height / 2 + 15 + 16 * j} fontSize="12" fontWeight="550">
                    {l}
                  </text>
                ))}
              </g>
            )
          })}
          {g.nodes.map(({ name, detail, icon, x, y, width, height, label }, i) => {
            const Icon = icon && icons[icon],
              selected = current?.[2] === label
            const radius = b.type === "state-machine" ? height / 2 : b.type === "schema" ? 6 : 12
            return (
              <g key={i} transform={`translate(${x} ${y - height / 2})`} data-current={selected}>
                <rect
                  x={-width / 2}
                  width={width}
                  height={height}
                  rx={radius}
                  fill={selected ? "var(--accent-soft)" : "var(--surface)"}
                  stroke={selected ? "var(--accent)" : "var(--control-line)"}
                  strokeWidth={selected ? 2.5 : 1.2}
                />
                {Icon && <Icon x={-12} y={15} size={24} stroke={1.6} color="var(--accent)" />}
                {name.map((v, j) => (
                  <text key={j} y={(Icon ? 62 : 30) + j * 20} fontWeight="600" fontSize="14">
                    {v}
                  </text>
                ))}
                {detail.map((v, j) => (
                  <text
                    key={j}
                    y={(Icon ? 62 : 30) + name.length * 20 + j * 17}
                    className="minor"
                    fontSize="12"
                  >
                    {v}
                  </text>
                ))}
              </g>
            )
          })}
        </svg>
      </div>
      {replay && active && (
        <div className="replay">
          <Progress value={step + 1} max={replay.length} aria-label="Replay position" />
          <div className="flex flex-wrap gap-3 items-center justify-between">
            <div role="status">
              <span className="number">
                {step + 1} / {replay.length}
              </span>{" "}
              <strong>{current.join(" ")}</strong>
              <p>{active[1]}</p>
            </div>
            <div className="flex gap-2 interactive">
              <Button
                variant="outline"
                disabled={!step}
                onClick={() => go(step - 1)}
                aria-label="Previous event"
              >
                <IconArrowLeft />
              </Button>
              <Button data-next-event="" onClick={() => go((step + 1) % replay.length)}>
                {step === replay.length - 1 ? (
                  <>
                    Restart <IconArrowBackUp />
                  </>
                ) : (
                  <>
                    Next event <IconArrowRight />
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
      {fixed === "print" && replay && (
        <ol>
          {replay.map(([i, s], j) => (
            <li key={j}>
              <strong>{b.edges[i - 1].join(" ")}</strong> {s}
            </li>
          ))}
        </ol>
      )}
    </>
  )
}

export function Sequence({ b }: { b: Of<"sequence"> }) {
  const [step, set] = useState(0),
    fixed = useStatic()
  const { actors, messages } = b,
    center = (index: number) => ((index + 0.5) / actors.length) * 100,
    activeStep = fixed === "print" ? null : messages[step]
  return (
    <>
      <div className="overflow" tabIndex={0} role="region" aria-label={b.title}>
        <div
          className="lanes"
          style={{
            ["--actors" as string]: actors.length,
            gridTemplateColumns: `repeat(${actors.length}, minmax(112px,1fr))`,
          }}
        >
          {actors.map((a, i) => (
            <strong key={a} style={{ gridColumn: i + 1, gridRow: 1 }}>
              {a}
            </strong>
          ))}
          {actors.map((a, i) => (
            <span
              key={"life-" + a}
              className="lifeline"
              aria-hidden="true"
              data-active={!!activeStep && (activeStep[0] === a || activeStep[2] === a)}
              style={{ gridColumn: i + 1, gridRow: `1 / span ${messages.length + 1}` }}
            />
          ))}
          {messages.map(([a, v, c], i) => {
            const from = actors.indexOf(a),
              to = actors.indexOf(c),
              same = from === to,
              left = center(Math.min(from, to)),
              right = center(Math.max(from, to))
            return (
              <div
                key={i}
                className={"message " + (b.type === "swimlane" ? "swim" : "")}
                data-active={fixed !== "print" && step === i}
                style={{ gridColumn: "1 / -1", gridRow: i + 2 }}
              >
                <span className="sr-only">
                  {a} to {c}{" "}
                </span>
                <div
                  className={"message-body" + (same ? " same" : "")}
                  style={
                    same
                      ? { marginLeft: left + "%", width: "68px" }
                      : { marginInline: left + "% " + (100 - right) + "%" }
                  }
                >
                  <span className="message-text">{v}</span>
                  <div className="wire" data-reverse={from > to}>
                    {same ? <IconArrowBackUp /> : from > to ? <IconArrowLeft /> : <IconArrowRight />}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
      <div className="interactive controls">
        <Button
          variant="outline"
          aria-label="Previous message"
          disabled={!step}
          onClick={() => set(step - 1)}
        >
          <IconArrowLeft />
        </Button>
        <span role="status">{messages[step].join(" ")}</span>
        <Button data-next-event="" onClick={() => set((step + 1) % messages.length)}>
          {step === messages.length - 1 ? "Restart" : "Next message"}
        </Button>
      </div>
    </>
  )
}
