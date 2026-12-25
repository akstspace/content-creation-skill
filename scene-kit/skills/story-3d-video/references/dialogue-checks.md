# Dialogue checks

## Before recording

- Give every cue a stable speaker ID, including narration and off-screen speech. Keep spoken text and translated subtitle text separate. Use `by` for the speaker and `show` for a translation. Only send the spoken text to the approved speech service.
- Map each ID to the requested voice characteristics, language, locale, service, model, voice ID and delivery settings. Verify language support and voice metadata. Match explicit casting directions, including gender. Keep the same character's voice through cuts, reactions and returns. Avoid assigning voices by line number or by who is visible during a reaction shot.
- Estimate the cost of uncached lines before requesting approval. Include any model or voice multipliers. Check available quota when possible before the first billable request. If it falls short, preserve completed clips and ask how to proceed.
- If a replacement is approved, apply it consistently to all appearances of that speaker. Keep other approved recordings. The built-in voice service is selected per film. For an approved mix of services, assemble recorded clips separately and use a speech-disabled picture render to avoid duplicate calls.

## Before delivery

- Decode each clip and check for silence, truncation and speaker assignment. Keep a cue list linking speakers, lines and clip paths. Measure actual clip durations, include pauses and derive subtitle boundaries and cuts from the same timeline. Round cumulative boundaries to frames to avoid accumulating errors.
- For an audio revision with locked picture, fit each line within its own time window. Preserve natural cadence and pauses. If it cannot fit, retime affected shots and review the new transitions. Keep a clean video master so subtitle changes do not leave old text under the new track.
- Check the exported file for sound, duration and caption readability at speaker changes and the last frame. Stream metadata alone cannot verify pronunciation, voice identity or lip sync. State which checks were performed and offer a short sample when listening review is unavailable.
