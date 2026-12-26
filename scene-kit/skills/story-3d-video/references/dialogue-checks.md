# Dialogue checks

## Before recording

- Give every cue a stable speaker ID, including narration and off-screen speech. Keep spoken text and translated subtitle text separate. Use `by` for the speaker and `show` for a translation. Only send the spoken text to the approved speech service.
- Map each ID to the requested voice characteristics, language, locale, service, model, voice ID and delivery settings. Verify language support and voice metadata. Match explicit casting directions, including gender. Keep the same character's voice through cuts, reactions and returns. Avoid assigning voices by line number or by who is visible during a reaction shot.
- Estimate the cost of uncached lines before requesting approval. Include any model or voice multipliers. Check available quota when possible before the first billable request. If it falls short, preserve completed clips and ask how to proceed.
- If a replacement is approved, apply it consistently to all appearances of that speaker. Keep other approved recordings. The built-in voice service is selected per film. For an approved mix of services, assemble recorded clips separately and use a speech-disabled picture render to avoid duplicate calls.

## Before delivery

- Decode each clip and check for silence, truncation and speaker assignment. Keep a cue list linking speakers, lines and clip paths. Measure actual clip durations, include pauses and derive subtitle boundaries and cuts from the same timeline. Round cumulative boundaries to frames to avoid accumulating errors.
- Check the silence between the last sound of one voice and the first sound of the next. Leading silence, trailing silence and scripted pauses add up. `ffmpeg -i line.wav -af silencedetect=n=-50dB:d=0.1 -f null -` can suggest where to listen. Trim only confirmed padding with the local cue's `trim: [startSeconds, endSeconds]`. Keep pauses within the performance. Recheck the mixed track.
- Speech energy drives the jaw. The balance of two frequency bands gives a rough estimate of lip rounding. Inspect a sequence of frames around vowels, closures and a quiet listener. For precise lip shapes keyframe `lipRound` and `mouth` relative to `S.cue(i)`. A zero `mouth` suppresses automatic rounding, while an explicit `lipRound` can purse closed lips.
- Check caption breaks at delivery size. Use `show` with a newline between phrases to keep a short ending together. If the motion scanner flags a caption change, repeat with `--crop` above the captions to isolate the actors.
- For an audio revision with locked picture, fit each line within its own time window. Preserve natural cadence and pauses. If it cannot fit, retime affected shots and review the new transitions. Keep a clean video master so subtitle changes do not leave old text under the new track.
- Check the exported file for sound, duration and caption readability at speaker changes and the last frame. Stream metadata alone cannot verify pronunciation, voice identity or lip sync. State which checks were performed and offer a short sample when listening review is unavailable.
- `kit motion film.mp4 --json` includes `timing` for the first audio and video streams. A positive offset means the audio starts or ends later than the picture. A difference of one frame or more at either end gets `review`. Inspect the start of the first word and the end of the last one, even when both streams have the same duration.
