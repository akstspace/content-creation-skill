import { createHash } from "node:crypto"
import { spawnSync } from "node:child_process"
import { writeFileSync } from "node:fs"
import { join } from "node:path"

// The approval code binds the human review to the exact script, provider and voice.
// It cannot stand in for asking the user.
export function plan(doc, provider, voice) {
  if (!["edge", "elevenlabs"].includes(provider))
    throw Error("Choose --provider edge or --provider elevenlabs")
  if (!voice || !/^[A-Za-z0-9][A-Za-z0-9_-]+$/.test(voice))
    throw Error("Provide an explicit --voice name or voice ID.")
  const lines = doc.chapters.map((c) => {
    if (!c.narration) throw Error("Supply narration for every scene before requesting consent.")
    return c.narration
  })
  const review = { provider, voice, lines }
  const code = createHash("sha256").update(JSON.stringify(review)).digest("hex").slice(0, 20)
  return { ...review, code }
}
export function authorize(review, approval) {
  if (!approval || review.code !== approval)
    throw Error(
      "Speech blocked. Show --plan to the user and get fresh consent for the selected provider, voice and script.",
    )
}
export function synthesize(review, approval, index, dir) {
  authorize(review, approval)
  const output = join(dir, index + ".mp3")
  let run
  if (review.provider === "edge") {
    const file = join(dir, index + ".txt")
    writeFileSync(file, review.lines[index], { mode: 0o600 })
    run = spawnSync("edge-tts", ["--voice", review.voice, "--file", file, "--write-media", output], {
      timeout: 120000,
    })
  } else {
    run = spawnSync("elevenlabs", ["say", "-", "--voice", review.voice, "--output", output], {
      input: review.lines[index],
      timeout: 120000,
    })
  }
  if (run.status !== 0)
    throw Error(
      review.provider +
        " failed on scene " +
        (index + 1) +
        ". Check the installed CLI and its configuration. No fallback provider was called.",
    )
  return output
}
