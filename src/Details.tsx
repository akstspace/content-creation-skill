import { useState } from "react"
import { IconArrowRight, IconArrowUp, IconArrowDown } from "@tabler/icons-react"
import { Input } from "@sift-design/ui/input"
import type { Of } from "./schema"
import { num, color, useStatic } from "./shared"

export function Spread({ b }: { b: Of<"box-plot" | "candlestick" | "number-line"> }) {
  const values = b.items.flatMap(([, ...ns]) => ns)
  const lo = Math.min(...values),
    hi = Math.max(...values)
  const pos = (v: number) => (lo === hi ? 50 : ((v - lo) / (hi - lo)) * 100)
  return (
    <div className={"spread " + b.type}>
      <small>
        {num(lo)} to {num(hi)} {b.unit}{" "}
        {b.type === "box-plot"
          ? "· Min, Q1, median, Q3, max"
          : b.type === "candlestick"
            ? "· Low, open, close, high"
            : ""}
      </small>
      {b.items.map(([label, ...ns], i) => {
        const [a, o = a, c = a, h = a] = ns
        const start = b.type === "number-line" ? a : b.type === "candlestick" ? Math.min(o, c) : o
        const end = b.type === "number-line" ? a : b.type === "candlestick" ? Math.max(o, c) : h
        return (
          <div key={i}>
            <div className="range-head">
              <strong>{label}</strong>
              <span className="number">{ns.map(num).join(" · ")}</span>
            </div>
            <div className="whiskers" aria-hidden>
              <span style={{ left: pos(a) + "%", width: pos(ns.at(-1)!) - pos(a) + "%" }} />
              <b
                data-down={b.type === "candlestick" && o > c}
                style={{ left: pos(start) + "%", width: pos(end) - pos(start) + "%" }}
              />
              {b.type === "box-plot" && <i style={{ left: pos(c) + "%" }} />}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// A two-column flow. Reserve exactly the same thickness at each end of a ribbon.
export function Sankey({ b }: { b: Of<"sankey"> }) {
  const total = b.flows.reduce((s, [, , v]) => s + v, 0)
  const gap = 12,
    depth = 184
  const sides = ([0, 1] as const).map((side) => {
    const names = Array.from(new Set(b.flows.map((f) => f[side])))
    let y = 8
    return names.map((label, i) => {
      const amount = b.flows.reduce((s, f) => s + (f[side] === label ? f[2] : 0), 0)
      const node = { label, start: y, h: (depth * amount) / total, amount, i }
      y += node.h + gap
      return node
    })
  })
  const height = Math.max(...sides.map((s) => s.length)) * gap + depth + 4
  const ribbons = b.flows.map(([from, to, value], i) => {
    const size = (depth * value) / total
    function offset(side: 0 | 1) {
      const label = side === 0 ? from : to,
        node = sides[side].find((n) => n.label === label)!
      return (
        node.start +
        size / 2 +
        b.flows.slice(0, i).reduce((s, f) => s + (f[side] === label ? (f[2] * depth) / total : 0), 0)
      )
    }
    return { y1: offset(0), y2: offset(1), size }
  })
  return (
    <>
      <div className="flow-bands">
        <svg aria-hidden viewBox={`0 0 340 ${height}`}>
          {ribbons.map(({ y1, y2, size }, i) => (
            <path
              key={i}
              d={`M44 ${y1} C178 ${y1} 162 ${y2} 296 ${y2}`}
              stroke={color(i)}
              strokeWidth={size}
              fill="none"
              opacity=".72"
            />
          ))}
          {sides.map((side, j) =>
            side.map(({ start, h, i }, k) => (
              <g key={j + "-" + k}>
                <rect x={j ? 296 : 36} y={start} width="8" height={h} fill="var(--ink)" />
                <text x={j ? 312 : 6} y={start + h / 2 + 4} fill="var(--ink)" fontSize="12">
                  {j ? "B" : "A"}
                  {i + 1}
                </text>
              </g>
            )),
          )}
        </svg>
      </div>
      <div className="flow-labels">
        {b.flows.map(([from, to, value], i) => (
          <div key={i}>
            <span>
              A{sides[0].findIndex((n) => n.label === from) + 1} · {from}
            </span>
            <IconArrowRight aria-label="to" />
            <span>
              B{sides[1].findIndex((n) => n.label === to) + 1} · {to}
            </span>
            <span className="number">
              {num(value)} {b.unit}
            </span>
          </div>
        ))}
      </div>
    </>
  )
}

export function Convert({ b }: { b: Of<"unit-conversion"> }) {
  const fixed = useStatic(),
    [value, set] = useState(String(b.value))
  const valid = value.trim() && Number.isFinite(+value)
  return (
    <>
      {fixed ? (
        <strong>
          {num(b.value)} {b.unit}
        </strong>
      ) : (
        <label>
          {b.unit}
          <Input
            inputMode="decimal"
            type="number"
            step="any"
            value={value}
            onChange={(e) => set(e.target.value)}
          />
        </label>
      )}
      <div role="status">
        {valid ? (
          <dl className="collection properties">
            {b.conversions.map(([name, scale, offset], i) => (
              <div key={i}>
                <dt>{name}</dt>
                <dd className="number">{num(+value * scale + offset)}</dd>
              </div>
            ))}
          </dl>
        ) : (
          "Enter a number to convert."
        )}
      </div>
    </>
  )
}

export function Details({
  b,
}: {
  b: Of<"annotated-image" | "rank-change" | "balance" | "venn" | "scorecard" | "sensitivity">
}) {
  switch (b.type) {
    case "annotated-image":
      return (
        <>
          <div className="annotated">
            <img src={b.data} alt={b.alt} />
            {b.markers.map(([x, y], i) => (
              <span key={i} aria-hidden className="key" style={{ left: x + "%", top: y + "%" }}>
                {i + 1}
              </span>
            ))}
          </div>
          <ol>
            {b.markers.map(([, , v], i) => (
              <li key={i}>{v}</li>
            ))}
          </ol>
        </>
      )
    case "venn":
      return (
        <div className="sets">
          <svg viewBox="0 0 280 160" aria-hidden>
            <circle cx="90" cy="80" r="74" />
            <circle cx="190" cy="80" r="74" />
            {[60, 140, 220].map((x, i) => (
              <text key={i} x={x} y="85">
                {i + 1}
              </text>
            ))}
          </svg>
          <ol>
            <li>
              {b.left} only · {b.onlyLeft.join(", ")}
            </li>
            <li>Both · {b.both.join(", ")}</li>
            <li>
              {b.right} only · {b.onlyRight.join(", ")}
            </li>
          </ol>
        </div>
      )
    case "balance": {
      const [[l, a], [r, c]] = b.items
      return (
        <div className="balance">
          <div className="range-head">
            <strong>
              {l} · {num(a)} {b.unit}
            </strong>
            <strong>
              {r} · {num(c)} {b.unit}
            </strong>
          </div>
          <div aria-hidden>
            <span style={{ width: (100 * a) / (a + c) + "%" }} />
          </div>
          <p>
            Difference · {num(Math.abs(a - c))} {b.unit}
          </p>
        </div>
      )
    }
    case "scorecard": {
      const weight = b.criteria.reduce((s, [, w]) => s + w, 0)
      return (
        <>
          <div className="bars">
            {b.criteria.map(([name, w, score], i) => (
              <div className="bar-row" key={i}>
                <span>{name}</span>
                <div className="track">
                  <span className="fill" style={{ width: score + "%" }} />
                </div>
                <span className="number">
                  {score}/100 · weight {w}
                </span>
              </div>
            ))}
          </div>
          <p>Weighted score · {num(b.criteria.reduce((s, [, w, v]) => s + w * v, 0) / weight)} / 100</p>
        </>
      )
    }
    case "sensitivity": {
      const max = Math.max(...b.factors.flatMap(([, a, c]) => [b.baseline - a, c - b.baseline])) || 1
      return (
        <div className="bars">
          <p>
            Baseline · {num(b.baseline)} {b.unit}
          </p>
          {b.factors.map(([name, a, c], i) => (
            <div className="bar-row" key={i}>
              <span>{name}</span>
              <div className="track">
                <i style={{ left: "50%" }} />
                <span
                  className="fill"
                  style={{
                    left: 50 + (50 * (a - b.baseline)) / max + "%",
                    width: (50 * (c - a)) / max + "%",
                  }}
                />
              </div>
              <span className="number">
                {num(a)} to {num(c)} {b.unit}
              </span>
            </div>
          ))}
        </div>
      )
    }
    case "rank-change":
      return (
        <dl className="collection ranks">
          {b.items.map(([name, old, now], i) => (
            <div key={i}>
              <dt>{name}</dt>
              <dd className="number">
                {old} <IconArrowRight aria-label="to" /> {now}{" "}
                {now === old ? (
                  "Unchanged"
                ) : now < old ? (
                  <>
                    <IconArrowUp />
                    Up {old - now}
                  </>
                ) : (
                  <>
                    <IconArrowDown />
                    Down {now - old}
                  </>
                )}
              </dd>
            </div>
          ))}
        </dl>
      )
  }
}
