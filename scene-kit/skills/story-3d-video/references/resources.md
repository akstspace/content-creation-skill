# Working with what is there

## What to look at

| What | How | If it is missing or short |
| --- | --- | --- |
| Memory, disk, load | `kit resources` (`--json` for numbers) | See below |
| Programs | `kit doctor` names each fix | Ask before installing anything |
| Speech | `kit voices --json`; offer installed providers and [Edge TTS setup](../../../../skills/content-creation-skill/references/video-audio.md#edge-tts-setup) if missing | Speech off by default; keep `say` for captions |
| Assets | `kit search`, `kit character list` | Skill 3d-assets: change something, build it, research the web |
| Picture maker | `kit doctor`; your own image tool | A photo by web research, or a material of the library |
| Pictures left today | The maker says so when it refuses; ask it first if it can tell | Say how many you need and when more are free. Do not work around a limit |
| Web search | Your own tools | Work with the library, and say what you could not look up |
| Internet | `kit place` answers | Places filmed or scouted before, and the studio, work without |
| Work of others | `kit resources` counts browsers of the kit | Wait. The kit queues by itself |

## Using the computer well

- A browser with a street needs about 1.2 GB of memory and two processors. `kit resources` says how many may run; the kit keeps to it across all agents. Default to one worker. Check container and host headroom before raising `--jobs`.
- Never start two renders, or a render and a scout, side by side. Several shots of one film already run at the same time.
- Do not start several helpers that each render. Helpers may write and check films; one of you renders.
- Long work goes into the background, with a note of what is running. Do not start it again because it is quiet: look first (`kit resources`, `ls films/<name>/out`).
- Slower than expected? Stop and look at `kit resources` instead of trying again. A second attempt on a full computer makes it worse.
- A film takes about 3 MB a second plus as much again while it is made.

## When it is short

- **Disk**: tell the user how much is free and needed. Offer what is yours to delete: `out/*-draft.mp4`, `out/tmp-*` of films you made, and `cache/` of the kit. Nothing else without asking.
- **Memory or load**: do the parts that need no browser (writing, `check`, searching), then `sheet --only <shot>`. Ask the user to close things; do not close them yourself.
- **Never end programs you did not start**, and find out whose a process is before you end it.
- `--force` is for the user to decide.

## When you are done

Say what you made and where, how large it is, and what still runs, if anything. Delete drafts you no longer need. Leave characters, models and textures: the next film can use them.
