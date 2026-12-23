import { createContext, useContext, useState } from "react"
import { IconCopy, IconCheck } from "@tabler/icons-react"
import { Button } from "@sift-design/ui/button"
export const Format = createContext<"print" | "video" | null>(null)
export const useStatic = () => useContext(Format)
export const num = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 6 })
export function Copy({ text }: { text: string }) {
  const [result, set] = useState("")
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      set("Copied")
    } catch {
      set("Select text to copy")
    }
  }
  return (
    <Button className="interactive" variant="ghost" onClick={copy}>
      {result === "Copied" ? <IconCheck /> : <IconCopy />}
      <span role="status">{result || "Copy"}</span>
    </Button>
  )
}
export const color = (i: number) => "var(--cat-" + ((i % 8) + 1) + ")"
export function Spark({ values }: { values: number[] }) {
  const low = Math.min(...values),
    span = Math.max(...values) - low
  return (
    <svg className="spark" viewBox="0 0 240 64" role="img" aria-label={values.join(", ")}>
      <polyline
        fill="none"
        stroke="var(--accent)"
        strokeWidth={2.5}
        strokeLinejoin="round"
        points={values
          .map((v, i) =>
            [4 + (232 * i) / Math.max(1, values.length - 1), span ? 59 - ((v - low) * 54) / span : 32].join(
              ",",
            ),
          )
          .join(" ")}
      />
    </svg>
  )
}
