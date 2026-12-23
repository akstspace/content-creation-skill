# Optional online narration

Both providers send the narration outside the machine. Make the choice visible. Run `command -v edge-tts` and `command -v elevenlabs` or the platform equivalent to check availability without a network call. Offer only installed options, plus a silent captioned version. For an unavailable requested provider, explain what is missing and keep the silent render usable.

1. Remove sensitive text and identifiers. Confirm the intended script and language. Use a standard voice or a voice the user has permission to use. Keep account configuration and keys outside all source files, outputs, chat, logs and examples.
2. Prepare a local preview with the command below. Set `PROVIDER` to `edge` or `elevenlabs`, and `VOICE` to the intended voice name or ID. The preview makes no speech requests.

```sh
node "$SKILL/scripts/video.mjs" scenes.json --plan --provider "$PROVIDER" --voice "$VOICE"
```

3. Show all lines, provider and voice. For example, “May I send these three lines to ElevenLabs using the selected voice for this video? This can use paid credits.” For Edge, identify Microsoft's online speech service. Offer silent captions. Wait for explicit approval. The preview code checks whether the reviewed material changed. Its availability grants no permission.
4. Only after approval, put the matching preview code into `APPROVED_CODE` and render once. Use a new output name. A change to script, provider or voice requires a new preview and fresh consent.

```sh
node "$SKILL/scripts/video.mjs" scenes.json narrated.mp4 --provider "$PROVIDER" --voice "$VOICE" --approve "$APPROVED_CODE"
```

5. If the provider fails, stop speech work and report the failing scene. Earlier scenes may already have incurred charges. A retry may resubmit the full script. Ask before resubmitting. Temporary media is removed after the run.

## Provider details

- [Edge TTS](https://github.com/rany2/edge-tts) uses Microsoft's online speech service. The adapter passes a temporary text file, a voice name such as `en-US-AriaNeural`, and a temporary output path to the installed `edge-tts` executable.
- The [official ElevenLabs CLI](https://github.com/elevenlabs/cli#speaking-text) accepts piped text through `elevenlabs say -`. The adapter passes an explicit voice ID and `--output` to write an MP3 without playback. It relies on the user's existing CLI setup. See [ElevenLabs' speech quickstart](https://elevenlabs.io/docs/eleven-api/guides/cookbooks/text-to-speech) for account setup. Do not include API keys in command arguments or documents.
- Calls are per scene. Only the narration lines are used as speech input. Local renders without provider flags never invoke speech tools. The tests use local executables that generate tones and never call either service.
