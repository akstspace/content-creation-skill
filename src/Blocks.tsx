import { useId, useState } from "react"
import { Button } from "@sift-design/ui/button"
import { Checkbox } from "@sift-design/ui/checkbox"
import { Slider } from "@sift-design/ui/slider"
import { Alert, AlertDescription } from "@sift-design/ui/alert"
import { Kbd } from "@sift-design/ui/kbd"
import { Progress } from "@sift-design/ui/progress"
import { Input } from "@sift-design/ui/input"
import { Table, TableHeader, TableBody, TableRow, TableCell, TableHead } from "@sift-design/ui/table"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@sift-design/ui/accordion"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@sift-design/ui/tabs"
import {
  IconArrowDown,
  IconArrowUp,
  IconCheck,
  IconChevronRight,
  IconAlertTriangle,
  IconInfoCircle,
  IconArrowRight,
  IconArrowsSort,
  IconRotateClockwise,
  IconX,
} from "@tabler/icons-react"
import { Copy, Spark, num, useStatic } from "./shared"
import { Chart, Parts, Intervals, Quadrant } from "./Charts"
import { Walkthrough } from "./Walkthrough"
import { Details, Spread, Convert, Sankey } from "./Details"
import { DiagramView, Sequence } from "./Graph"
import type { Block, Of } from "./schema"

function Grid({ b }: { b: Of<"table"> }) {
  const [search, set] = useState(""),
    [order, sort] = useState(0)
  const fixed = useStatic(),
    col = Math.abs(order) - 1
  const rows = b.rows
    .map((cells, i) => ({ cells, i }))
    .filter(({ cells }) => fixed || cells.join(" ").toLowerCase().includes(search.toLowerCase()))
  if (order && !fixed)
    rows.sort((a, c) => {
      const x = a.cells[col],
        y = c.cells[col]
      return (
        Math.sign(order) *
        (typeof x === "number" && typeof y === "number"
          ? x - y
          : String(x).localeCompare(String(y), undefined, { numeric: true }))
      )
    })
  const controls = !fixed && b.type === "table"
  return (
    <>
      {controls && (
        <div className="controls">
          <label>
            Filter rows
            <Input type="search" value={search} onChange={(e) => set(e.target.value)} />
          </label>
          <span role="status">
            {rows.length} of {b.rows.length} rows
          </span>
          {search && (
            <Button variant="ghost" onClick={() => set("")}>
              Clear filter
            </Button>
          )}
        </div>
      )}
      <Table className={b.type} aria-label={b.title}>
        <TableHeader>
          <TableRow>
            {b.columns.map((name, i) => (
              <TableHead
                key={i}
                scope="col"
                aria-sort={controls && col === i ? (order > 0 ? "ascending" : "descending") : undefined}
              >
                {controls ? (
                  <Button variant="ghost" onClick={() => sort(order === i + 1 ? -order : i + 1)}>
                    {name}
                    {col === i ? order > 0 ? <IconArrowUp /> : <IconArrowDown /> : <IconArrowsSort />}
                  </Button>
                ) : (
                  name
                )}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(({ cells, i }) => (
            <TableRow key={i}>
              {cells.map((c, j) => {
                const content =
                  c === null ? (
                    "Missing"
                  ) : typeof c === "boolean" ? (
                    <span className={c ? "yes" : "no"}>
                      {c ? <IconCheck /> : <IconX />}
                      {b.type === "permissions"
                        ? c
                          ? "Allow"
                          : "Deny"
                        : b.type === "truth-table"
                          ? String(c)
                          : c
                            ? "Yes"
                            : "No"}
                    </span>
                  ) : (
                    c
                  )
                return j === 0 ? (
                  <th key={j} scope="row">
                    {content}
                  </th>
                ) : (
                  <TableCell key={j} numeric={typeof c === "number"}>
                    {content}
                  </TableCell>
                )
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {!rows.length && <p>No rows match. Try a shorter term.</p>}
    </>
  )
}

function Collection({ b }: { b: Of<"steps"> }) {
  const fixed = useStatic(),
    [done, update] = useState<number[]>([]),
    [flipped, flip] = useState<number[]>([])
  const { items, type } = b
  const toggle = (arr: number[], i: number) => (arr.includes(i) ? arr.filter((j) => j !== i) : [...arr, i])
  if (type === "faq" && !fixed)
    return (
      <Accordion type="multiple">
        {items.map(([label, value], i) => (
          <AccordionItem value={String(i)} key={i}>
            <AccordionTrigger>{label}</AccordionTrigger>
            <AccordionContent>{value}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    )
  if (type === "tabs" && !fixed)
    return (
      <Tabs defaultValue="0">
        <div className="overflow">
          <TabsList aria-label={b.title}>
            {items.map(([label], i) => (
              <TabsTrigger key={i} value={String(i)}>
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        {items.map(([, value], i) => (
          <TabsContent key={i} value={String(i)}>
            {value}
          </TabsContent>
        ))}
      </Tabs>
    )
  if (type === "checklist" && !fixed)
    return (
      <>
        <Progress aria-label="Items checked" value={done.length} max={items.length} />
        <div role="status">
          {done.length} of {items.length} checked
        </div>
        {items.map(([label, value], i) => (
          <label className="check" key={i}>
            <Checkbox checked={done.includes(i)} onCheckedChange={() => update(toggle(done, i))} />
            <span>
              <strong>{label}</strong>
              <br />
              {value}
            </span>
          </label>
        ))}
      </>
    )
  if (type === "flashcards" && !fixed)
    return (
      <div className="flash">
        {items.map(([label, value], i) => (
          <div key={i}>
            <strong>{label}</strong>
            <Button
              variant="outline"
              aria-expanded={flipped.includes(i)}
              onClick={() => flip(toggle(flipped, i))}
            >
              {flipped.includes(i) ? "Hide answer" : "Reveal answer"}
            </Button>
            {flipped.includes(i) && <p>{value}</p>}
          </div>
        ))}
      </div>
    )
  return (
    <dl className={"collection " + type}>
      {items.map(([label, value], i) => (
        <div key={i} style={type === "ladder" ? { marginInlineStart: Math.min(i, 6) * 16 } : undefined}>
          <dt>
            {["steps", "cycle", "anatomy", "ladder"].includes(type) && <span className="key">{i + 1}</span>}
            {type === "keyboard" ? <Kbd>{label}</Kbd> : label}
            {type === "pipeline" && i < items.length - 1 && <IconArrowRight aria-hidden />}
            {type === "cycle" && i === items.length - 1 && <IconRotateClockwise aria-label="Repeat" />}
            {type === "risks" && <IconAlertTriangle aria-hidden />}
            {type === "test-results" && <IconChevronRight aria-hidden />}
          </dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function Reading({ b }: { b: Of<"code"> }) {
  const { type, body } = b
  if (type === "quote") return <blockquote>{body}</blockquote>
  if (type === "text") return <p className="prose">{body}</p>
  if (type === "equation") return <div className="formula">{body}</div>
  if (["warning", "success", "note"].includes(type))
    return (
      <Alert role="note" variant={type === "warning" ? "warning" : type === "success" ? "good" : "default"}>
        {type === "warning" ? <IconAlertTriangle /> : type === "success" ? <IconCheck /> : <IconInfoCircle />}
        <AlertDescription>{body}</AlertDescription>
      </Alert>
    )
  const code = type === "json" ? JSON.stringify(JSON.parse(body), null, 2) : body
  return (
    <div className={"listing " + type}>
      <div className="controls">
        <span>{type === "json" ? "JSON" : type.replace("-", " ")}</span>
        <Copy text={code} />
      </div>
      <pre tabIndex={0} aria-label={b.title} role="region">
        <code>
          {code.split("\n").map((line, i) => (
            <span
              key={i}
              className={
                type === "diff" && /^[+-]/.test(line)
                  ? line[0] === "+"
                    ? "add"
                    : "delete"
                  : b.highlight?.includes(i + 1)
                    ? "marked"
                    : ""
              }
            >
              {["code", "json", "diff"].includes(type) && <i aria-hidden>{i + 1}</i>}
              {line}
              {"\n"}
            </span>
          ))}
        </code>
      </pre>
    </div>
  )
}

function Quiz({ b }: { b: Of<"quiz"> }) {
  const [answer, set] = useState(0),
    fixed = useStatic()
  return (
    <div className="quiz">
      {b.options.map((o, i) =>
        fixed ? (
          <p key={o}>
            {i + 1}. {o}
          </p>
        ) : (
          <Button variant="outline" key={i} aria-pressed={i + 1 === answer} onClick={() => set(i + 1)}>
            {o}
          </Button>
        ),
      )}
      <p role="status">
        {fixed
          ? "Answer " + b.answer + ". " + b.explanation
          : answer
            ? answer === b.answer
              ? "Correct. " + b.explanation
              : "Try another option."
            : ""}
      </p>
    </div>
  )
}

function Calculator({ b }: { b: Of<"calculator"> }) {
  const [v, set] = useState(b.initial),
    fixed = useStatic(),
    id = useId(),
    result = num(v * b.multiplier + (b.offset ?? 0)),
    span = b.max - b.min || 1
  if (fixed) {
    const initial = num(b.initial * b.multiplier + (b.offset ?? 0)),
      initialShare = Math.min(100, Math.max(0, ((b.initial - b.min) / span) * 100)),
      formula =
        b.initial +
        " × " +
        b.multiplier +
        (b.offset ? (b.offset > 0 ? " + " : " − ") + Math.abs(b.offset) : "")
    return (
      <div className="calculator calculator-static">
        <div className="calc-pair">
          <div>
            <span>{b.label}</span>
            <strong className="number">{num(b.initial)}</strong>
          </div>
          <div>
            <span>Result</span>
            <strong className="number">
              {initial} {b.unit}
            </strong>
          </div>
        </div>
        <div className="calc-meter" aria-hidden="true">
          <span style={{ width: initialShare + "%" }} />
        </div>
        <div className="controls">
          <small className="number">
            {b.min} – {b.max} · {formula} = {initial} {b.unit}
          </small>
        </div>
      </div>
    )
  }
  return (
    <div className="calculator">
      <div className="controls">
        <span id={id}>
          {b.label} <strong className="number">{v}</strong>
        </span>
        <output className="number">
          {result} {b.unit}
        </output>
      </div>
      <Slider
        aria-labelledby={id}
        value={[v]}
        onValueChange={([next]) => set(next)}
        min={b.min}
        max={b.max}
        step={b.step}
      />
      <div className="controls">
        <small>
          {b.min} – {b.max} · {v} × {b.multiplier}
          {b.offset ? " + " + b.offset : ""}
        </small>
        <Button className="interactive" variant="ghost" onClick={() => set(b.initial)}>
          Reset
        </Button>
      </div>
    </div>
  )
}

export function Content({ b }: { b: Block }) {
  if ("frames" in b || "steps" in b) return <Walkthrough b={b} />
  if ("series" in b) return <Chart b={b} />
  if ("columns" in b) return <Grid b={b} />
  if ("body" in b) return <Reading b={b} />
  if ("nodes" in b) return <DiagramView b={b} />
  if ("messages" in b) return <Sequence b={b} />
  if ("total" in b) {
    const fraction = b.value / b.total
    return (
      <div className={"measure " + b.type}>
        {b.type === "gauge" ? (
          <svg viewBox="0 0 200 110" aria-hidden>
            <path
              d="M10 100 A90 90 0 0 1 190 100"
              pathLength={1}
              fill="none"
              stroke="var(--subtle)"
              strokeWidth="16"
            />
            <path
              d="M10 100 A90 90 0 0 1 190 100"
              pathLength={1}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="16"
              strokeDasharray={fraction + " 1"}
            />
          </svg>
        ) : (
          <Progress aria-label={b.title} value={b.value} max={b.total} />
        )}
        <strong>
          {num(b.value)} / {num(b.total)} {b.unit} · {num(fraction * 100)}%
        </strong>
      </div>
    )
  }
  switch (b.type) {
    case "sankey":
      return <Sankey b={b} />
    case "unit-conversion":
      return <Convert b={b} />
    case "box-plot":
    case "candlestick":
    case "number-line":
      return <Spread b={b} />
    case "annotated-image":
    case "balance":
    case "venn":
    case "scorecard":
    case "sensitivity":
    case "rank-change":
      return <Details b={b} />
    case "metric":
      return (
        <div className="metric">
          <strong>{b.value}</strong>
          {b.change && <span>{b.change}</span>}
          {b.trend && <Spark values={b.trend} />}
        </div>
      )
    case "links":
      return (
        <ul>
          {b.items.map(([label, href], i) => (
            <li key={i}>
              <a href={href} rel="noreferrer">
                {label}
              </a>
            </li>
          ))}
        </ul>
      )
    case "image":
      return <img src={b.data} alt={b.alt} />
    case "calculator":
      return <Calculator b={b} />
    case "quiz":
      return <Quiz b={b} />
    case "quadrant":
      return <Quadrant b={b} />
    case "bullet":
    case "dumbbell":
    case "range":
    case "gantt":
    case "waterfall-trace":
    case "confidence":
      return <Intervals b={b} />
    case "bits":
    case "segments":
    case "memory":
    case "bars":
    case "diverging":
    case "lollipop":
    case "waterfall":
    case "funnel":
    case "pareto":
    case "histogram":
    case "sparkline":
    case "dot-plot":
    case "donut":
    case "waffle":
    case "composition":
    case "treemap":
    case "pictogram":
    case "distribution":
      return <Parts b={b} />
    default:
      return <Collection b={b} />
  }
}
