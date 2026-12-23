import { useState } from "react"
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartTable } from "@sift-design/ui/chart"
import { Button } from "@sift-design/ui/button"
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  Scatter,
  XAxis,
  YAxis,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
} from "recharts"
import type { Of } from "./schema"
import { color, num, Spark, useStatic } from "./shared"

const percent = (v: number) => 100 * v + "%"
const dash = ["", "6 3", "2 3", "8 3 2 3", "10 6", "2 6", "12 2 4 2", "4 2 2 2"]
export function Chart({ b }: { b: Of<"line"> }) {
  const fixed = useStatic(),
    [hidden, set] = useState<number[]>([])
  const keys = b.series.map((_, i) => "s" + i)
  const config = Object.fromEntries(keys.map((k, i) => [k, { label: b.series[i], color: color(i) }]))
  const data = b.rows.map(([name, values]) => ({
    name,
    x: +name,
    ...Object.fromEntries(keys.map((k, i) => [k, values[i]])),
  }))
  const shown = keys.filter((k, i) => fixed || !hidden.includes(i))
  const values = b.rows.flatMap((r) => r[1].filter((v) => v !== null)),
    max = Math.max(...values, 0),
    min = Math.min(...values, 0)
  const scatter = b.type === "scatter"
  const plots = b.type === "small-multiples" ? shown.map((k) => [k]) : [shown]
  const table = (
    <ChartTable
      toggle={!fixed}
      caption={b.title + " · " + b.unit}
      labelKey="name"
      labelHeader={scatter ? "X" : "Label"}
      keys={shown}
      config={config}
      data={data}
      formatLabel={(v) => String(v)}
      formatValue={(v) => (v === null ? "Missing" : num(Number(v)))}
    />
  )
  return (
    <div className="chart">
      {fixed ? (
        <div className="chart-meta">
          <span>{b.unit}</span>
          {keys.length > 1 && (
            <ul className="chart-keys">
              {shown.map((k) => {
                const i = keys.indexOf(k)
                return (
                  <li key={k}>
                    <svg width="22" height="12" aria-hidden="true">
                      <path d="M0 6 H22" stroke={color(i)} strokeWidth="4" strokeDasharray={dash[i]} />
                    </svg>
                    {config[k].label}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      ) : (
        <div className="controls">
          <span>{b.unit}</span>
          {keys.length > 1 &&
            keys.map((k, i) => (
              <Button
                key={k}
                variant="ghost"
                aria-pressed={shown.includes(k)}
                disabled={shown.length === 1 && shown.includes(k)}
                onClick={() => set(hidden.includes(i) ? hidden.filter((n) => n !== i) : [...hidden, i])}
              >
                <svg width="22" height="12" aria-hidden="true">
                  <path d="M0 6 H22" stroke={color(i)} strokeWidth="4" strokeDasharray={dash[i]} />
                </svg>
                {b.series[i]}
              </Button>
            ))}
        </div>
      )}
      {b.type === "heatmap" ? (
        <div className="overflow" role="region" aria-label={b.title} tabIndex={0}>
          <table className="heat">
            <thead>
              <tr>
                <th>Label</th>
                {shown.map((k) => (
                  <th key={k}>{config[k].label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map(([name, row]) => (
                <tr key={name}>
                  <th>{name}</th>
                  {shown.map((k) => {
                    const v = row[keys.indexOf(k)]
                    return (
                      <td
                        key={k}
                        style={{
                          background:
                            v === null
                              ? "transparent"
                              : `color-mix(in srgb, var(--accent) ${((v - min) / (max - min || 1)) * 24}%,var(--surface))`,
                        }}
                      >
                        {v === null ? "Missing" : num(v)}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        plots.map((plot) => (
          <div key={plot.length === 1 ? plot[0] : "all"}>
            {b.type === "small-multiples" && <strong>{config[plot[0]].label}</strong>}
            <ChartContainer
              config={config}
              className="aspect-auto h-[240px] w-full"
              aria-label={b.title + " · " + b.unit}
            >
              {b.type === "radar" ? (
                <RadarChart data={data} outerRadius="68%">
                  <PolarGrid />
                  <PolarAngleAxis dataKey="name" />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  {plot.map((k) => (
                    <Radar
                      key={k}
                      dataKey={k}
                      stroke={config[k].color}
                      strokeWidth={2.5}
                      strokeDasharray={dash[keys.indexOf(k)]}
                      fill={config[k].color}
                      fillOpacity={0.12}
                    />
                  ))}
                </RadarChart>
              ) : (
                <ComposedChart
                  data={data}
                  stackOffset="sign"
                  margin={{ top: 12, right: 24, bottom: 4, left: 0 }}
                >
                  <CartesianGrid vertical={false} />
                  <XAxis
                    dataKey={scatter ? "x" : "name"}
                    type={scatter ? "number" : "category"}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={14}
                  />
                  <YAxis
                    width={52}
                    domain={
                      b.type === "small-multiples"
                        ? [min, max || 1]
                        : ["columns", "stacked", "area"].includes(b.type)
                          ? [0, "auto"]
                          : ["auto", "auto"]
                    }
                    tickLine={false}
                    axisLine={false}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  {plot.map((k) => {
                    const i = keys.indexOf(k),
                      props = {
                        dataKey: k,
                        stroke: config[k].color,
                        strokeDasharray: dash[i],
                        strokeWidth: 2.5,
                      }
                    switch (b.type) {
                      case "columns":
                      case "stacked":
                        return (
                          <Bar
                            key={k}
                            dataKey={k}
                            fill={color(i)}
                            stroke="var(--ink)"
                            strokeWidth={0.7}
                            stackId={b.type === "stacked" ? "total" : undefined}
                            radius={2}
                          />
                        )
                      case "area":
                        return <Area key={k} {...props} fill={color(i)} fillOpacity={0.14} type="linear" />
                      case "scatter":
                        return (
                          <Scatter
                            key={k}
                            dataKey={k}
                            fill={color(i)}
                            stroke="var(--ink)"
                            shape={i % 2 ? "diamond" : "circle"}
                          />
                        )
                      default:
                        return (
                          <Line
                            key={k}
                            {...props}
                            type={b.type === "step" ? "stepAfter" : "linear"}
                            dot={{ r: 3, fill: "var(--surface)" }}
                          />
                        )
                    }
                  })}
                </ComposedChart>
              )}
            </ChartContainer>
          </div>
        ))
      )}
      {b.type !== "heatmap" && fixed !== "video" && table}
    </div>
  )
}

export function Parts({ b }: { b: Of<"bars"> | Of<"bits"> }) {
  const { items, type } = b
  const sum = items.reduce((s, i) => s + i[1], 0)
  const units = "unit" in b ? b.unit : type === "bits" ? "bits" : type === "memory" ? "bytes" : "units"
  const shares = [
    "waffle",
    "donut",
    "composition",
    "treemap",
    "distribution",
    "pictogram",
    "bits",
    "segments",
    "memory",
  ].includes(type)
  let amount = 0
  const segments = items.map(([name, v], i) => {
    const start = amount
    amount += v
    return { name, v, i, start, end: amount }
  })
  const legend = (
    <ol className="legend">
      {segments.map(({ name, v, i, start }) => (
        <li key={i}>
          <span className="key" style={{ borderColor: color(i) }}>
            {i + 1}
          </span>{" "}
          {name}
          <span className="number">
            {num(v)} {units}
            {shares ? " · " + num(Math.round((1000 * v) / sum) / 10) + "%" : ""}
            {type === "memory" ? " · @" + start : ""}
          </span>
        </li>
      ))}
    </ol>
  )
  if (type === "sparkline")
    return (
      <>
        <Spark values={items.map((i) => i[1])} />
        {legend}
      </>
    )
  if (shares)
    return (
      <div className={"parts " + type}>
        <div aria-hidden="true" className="part-shapes">
          {type === "donut" ? (
            <svg viewBox="0 0 180 180">
              <g transform="rotate(-90 90 90)">
                {segments.map(({ start, v, i }) => (
                  <circle
                    key={i}
                    cx="90"
                    cy="90"
                    r="66"
                    fill="none"
                    strokeWidth="32"
                    stroke={color(i)}
                    pathLength={sum}
                    strokeDasharray={v + " " + sum}
                    strokeDashoffset={-start}
                  />
                ))}
              </g>
              <text x="90" y="89" fontWeight="600" fontSize="18">
                {num(sum)}
              </text>
              <text x="90" y="107" fontSize="12">
                {units}
              </text>
            </svg>
          ) : type === "waffle" || type === "pictogram" ? (
            Array.from({ length: 100 }, (_, i) => (
              <span
                key={i}
                style={{ background: color(segments.find((s) => s.end / sum > (i + 0.5) / 100)!.i) }}
              />
            ))
          ) : type === "treemap" ? (
            <TreeTiles segments={segments} />
          ) : (
            segments.map(({ v, i }, index) => (
              <span
                key={i}
                style={{
                  width: percent(v / sum),
                  background: type === "distribution" ? "var(--accent-soft)" : color(index),
                }}
              >
                {v / sum >= 0.09 && <b>{i + 1}</b>}
              </span>
            ))
          )}
        </div>
        {legend}
        {["waffle", "pictogram"].includes(type) && <small>Each mark represents about 1% of the total.</small>}
      </div>
    )

  const bars = type === "pareto" ? [...segments].sort((a, c) => c.v - a.v) : segments
  const min = Math.min(0, ...bars.map((s) => (type === "waterfall" ? s.end : s.v))),
    max = Math.max(0, ...bars.map((s) => (type === "waterfall" ? s.end : s.v)))
  const span = max - min || 1
  const x = (v: number) => (v - min) / span
  let cumulative = 0
  if (type === "histogram")
    return (
      <>
        <div className="bins">
          {bars.map(({ v, name }, i) => (
            <div key={i}>
              <b>{num(v)}</b>
              <span style={{ height: percent(x(v) * 0.8) }} />
              <small>{name}</small>
            </div>
          ))}
        </div>
        <small>{units}</small>
      </>
    )
  return (
    <div className={"bars " + type}>
      {bars.map(({ name, start, end, v, i }) => {
        cumulative += v
        const a = type === "waterfall" ? x(start) : x(0),
          z = x(type === "waterfall" ? end : v)
        return (
          <div key={i} className="bar-row">
            <span>{name}</span>
            <div className="track" aria-hidden="true">
              <i style={{ left: percent(x(0)) }} />
              {type !== "dot-plot" && (
                <span
                  className="fill"
                  data-negative={v < 0}
                  style={{
                    left: percent(type === "funnel" ? (1 - z) / 2 : Math.min(a, z)),
                    width: percent(Math.abs(z - a)),
                  }}
                />
              )}
              {["lollipop", "dot-plot"].includes(type) && <b style={{ left: percent(z) }} />}
              {type === "pareto" && <b style={{ left: percent(cumulative / sum) }} />}
            </div>
            <span className="number">
              {num(v)} {units}
              {type === "pareto" && " · " + Math.round((cumulative / sum) * 100) + "%"}
            </span>
          </div>
        )
      })}
      {type === "pareto" && <small>Dots show the cumulative share.</small>}
      {type === "waterfall" && (
        <strong>
          Total · {num(sum)} {units}
        </strong>
      )}
    </div>
  )
}

type Tile = { v: number; i: number }
function TreeTiles({ segments, vertical = false }: { segments: Tile[]; vertical?: boolean }) {
  const split = Math.ceil(segments.length / 2),
    sum = segments.reduce((s, t) => s + t.v, 0)
  if (!sum) return null
  if (segments.length === 1)
    return (
      <span style={{ background: color(segments[0].i), flex: 1 }}>
        <b>{segments[0].i + 1}</b>
      </span>
    )
  return (
    <div style={{ display: "flex", flex: 1, flexDirection: vertical ? "column" : "row" }}>
      {[segments.slice(0, split), segments.slice(split)].map((part, i) => (
        <div
          key={i}
          style={{
            display: "flex",
            flex: part.reduce((s, t) => s + t.v, 0) / sum,
            minWidth: 0,
            minHeight: 0,
          }}
        >
          <TreeTiles segments={part} vertical={!vertical} />
        </div>
      ))}
    </div>
  )
}

export function Intervals({ b }: { b: Of<"range"> }) {
  const low = Math.min(0, ...b.items.flatMap((i) => [i[1], i[2]])),
    high = Math.max(0, ...b.items.flatMap((i) => [i[1], i[2]]))
  const x = (v: number) => percent((v - low) / (high - low || 1))
  return (
    <div className={"bars " + b.type}>
      {b.items.map(([label, a, c], i) => (
        <div className="bar-row" key={i}>
          <span>{label}</span>
          <div className="track" aria-hidden="true">
            <span
              className="fill"
              style={{
                left: x(b.type === "bullet" ? Math.min(0, a) : Math.min(a, c)),
                width: percent(Math.abs(b.type === "bullet" ? a : a - c) / (high - low || 1)),
              }}
            />
            {b.type === "bullet" ? (
              <i style={{ left: x(c) }} />
            ) : b.type === "dumbbell" ? (
              <>
                <b style={{ left: x(a) }} />
                <b style={{ left: x(c) }} />
              </>
            ) : b.type === "confidence" ? (
              <>
                <i style={{ left: x(a) }} />
                <i style={{ left: x(c) }} />
              </>
            ) : null}
          </div>
          <span className="number">
            {num(a)} {b.type === "bullet" ? "vs" : "→"} {num(c)} {b.unit}
          </span>
        </div>
      ))}
      <small>
        Scale from {num(low)} to {num(high)} {b.unit}
      </small>
    </div>
  )
}

export function Quadrant({ b }: { b: Of<"quadrant"> }) {
  return (
    <>
      <div className="quad">
        <div className="axis-y">{b.y}</div>
        <div className="plane">
          {b.items.map(([, x, y], i) => (
            <span className="key" key={i} style={{ left: x + "%", bottom: y + "%" }}>
              {i + 1}
            </span>
          ))}
        </div>
        <div className="axis-x">{b.x}</div>
      </div>
      <ol>
        {b.items.map(([label, x, y], i) => (
          <li key={i}>
            {label} · {b.x} {x}, {b.y} {y}
          </li>
        ))}
      </ol>
    </>
  )
}
