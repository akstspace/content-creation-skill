import { useState } from "react"
import {
  IconArrowLeft,
  IconArrowRight,
  IconArrowBackUp,
  IconChevronRight,
  IconTerminal2,
} from "@tabler/icons-react"
import { Button } from "@sift-design/ui/button"
import { Progress } from "@sift-design/ui/progress"
import { useStatic } from "./shared"
import type { Of } from "./schema"

type Walk = Of<"array" | "code-walkthrough" | "derivation">
function Frame({ b, step }: { b: Walk; step: number }) {
  if ("frames" in b) {
    const frame = b.frames[step]
    return (
      <>
        <div className={"cells " + b.type}>
          {!frame.values.length && <span>Empty</span>}
          {frame.values.map((v, i) => {
            const active = frame.active?.includes(i + 1)
            let label = String(i)
            if (b.type === "queue") label = i === 0 ? "Front" : i === frame.values.length - 1 ? "Back" : ""
            if (b.type === "stack" || b.type === "call-stack")
              label = i === frame.values.length - 1 ? "Top" : ""
            if (b.type === "bit-register") label = String(frame.values.length - 1 - i)
            if (b.type === "token-stream") label = ""
            return (
              <div key={i} className="cell">
                <div data-active={active}>
                  <small>{label}</small>
                  <span>
                    {active && <span className="sr-only">Selected </span>}
                    {v}
                  </span>
                </div>
                {b.type === "linked-list" && i + 1 < frame.values.length && <IconArrowRight aria-hidden />}
              </div>
            )
          })}
        </div>
        <p>{frame.note}</p>
      </>
    )
  }
  if (b.type === "code-walkthrough") {
    const [line, note] = b.steps[step]
    return (
      <>
        <pre role="region" aria-label={b.title} tabIndex={0}>
          <code>
            {b.code.split("\n").map((v, i) => (
              <span key={i} className={line === i + 1 ? "marked" : ""}>
                <i>{i + 1}</i>
                {v}
                {"\n"}
              </span>
            ))}
          </code>
        </pre>
        <p>
          <strong>Line {line}</strong> · {note}
        </p>
      </>
    )
  }
  return (
    <div className={"steps-view " + b.type}>
      {b.steps.slice(0, step + 1).map(([name, text], i) => (
        <div data-active={i === step} key={i}>
          {b.type === "trace" && <IconTerminal2 aria-hidden />}
          {b.type === "derivation" && <IconChevronRight aria-hidden />}
          <strong>{name}</strong>
          <span>{text}</span>
        </div>
      ))}
    </div>
  )
}

export function Walkthrough({ b }: { b: Walk }) {
  const [step, set] = useState(0),
    fixed = useStatic()
  const count = "frames" in b ? b.frames.length : b.steps.length
  if (fixed === "print") {
    if (b.type === "code-walkthrough")
      return (
        <>
          <pre>{b.code}</pre>
          <ol>
            {b.steps.map(([line, note], i) => (
              <li key={i}>
                Line {line} · {note}
              </li>
            ))}
          </ol>
        </>
      )
    if ("frames" in b)
      return (
        <>
          {b.frames.map((f, i) => (
            <div className="walk" key={i}>
              <Frame b={b} step={i} />
            </div>
          ))}
        </>
      )
    return <Frame b={b} step={count - 1} />
  }
  return (
    <div className="walk">
      <div aria-live="polite" aria-atomic="true">
        <Frame b={b} step={step} />
      </div>
      {count > 1 && (
        <div className="replay">
          <Progress aria-label="Step" max={count} value={step + 1} />
          <div className="controls">
            <span className="number">
              {step + 1} / {count}
            </span>
            <Button
              className="interactive"
              variant="outline"
              disabled={!step}
              onClick={() => set(step - 1)}
              aria-label="Previous step"
            >
              <IconArrowLeft />
            </Button>
            <Button className="interactive" data-next-event="" onClick={() => set((step + 1) % count)}>
              {step + 1 === count ? (
                <>
                  Restart <IconArrowBackUp />
                </>
              ) : (
                <>
                  Next step <IconArrowRight />
                </>
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
