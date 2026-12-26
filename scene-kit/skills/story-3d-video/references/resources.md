# Working with what is there

## What to look at

| What | How | If it is missing or short |
| --- | --- | --- |
| Machine capacity | Inspect the renderer's environment with native system tools | Start with one worker and a short shot |
| Programs | `kit doctor` names each fix | Ask before installing anything |
| Speech | `kit voices --json`; offer installed providers and [Edge TTS setup](../../../../skills/content-creation-skill/references/video-audio.md#edge-tts-setup) if missing | Speech off by default; keep `say` for captions |
| Assets | `kit search`, `kit character list` | Skill 3d-assets: change something, build it, research the web |
| Picture maker | `kit doctor`; your own image tool | A photo by web research, or a material of the library |
| Pictures left today | The maker says so when it refuses; ask it first if it can tell | Say how many you need and when more are free. Do not work around a limit |
| Web search | Your own tools | Work with the library, and say what you could not look up |
| Internet | `kit place` answers | Places filmed or scouted before, and the studio, work without |
| Work of others | Check existing tasks and process names before starting | Coordinate a single render owner |

## Using the computer well

- Before a scout, sheet, texture bake or export, assess the machine that will do the work. Check available CPU cores, current load, graphics acceleration or software rendering, available RAM, memory pressure and space on the output and temporary volumes. Leave room for the OS, other applications, Chromium and the encoder. Recheck when changing workload or resuming after an interruption.
- On Linux, `free -h`, `nproc`, `uptime` and `df -h . /tmp` give a first view. In a VM, compare online RAM with `MemAvailable` and any `Balloon` entry in `/proc/meminfo`. For a constrained process, inspect its cgroup and parents: compare each group's `memory.current` with its own `memory.high` (throttling) and `memory.max` (hard cap), and check `cpu.max`. On macOS use Activity Monitor; on Windows use Task Manager. Treat swap separately from available RAM.
- Use one worker initially. A mapped street, a large cast, mirrors and high-resolution textures increase memory use. Measure a representative shot at delivery resolution before choosing a larger `--jobs` value. More frames per second usually increases total work; more simultaneous browsers increases peak memory. Scene Kit does not reserve machine capacity or queue unrelated commands.
- For a small studio cast, set `castSlots` to the number of bodies including outfit changes (minimum 2). On a plant-free set, `foliage: false` skips the vegetation atlases. Add library furniture and vehicles in `setup` so the studio can finish loading their surface textures before rehearsal. These options preserve character texture resolution.
- Do not start several helpers that each render. Helpers may write and check films; one of you renders.
- Run long jobs in the background. Record the task ID, output directory and settings. After a timeout, check the job status and existing outputs before retrying. Avoid duplicate exports and preserve earlier takes.
- A film takes about 3 MB a second plus as much again while it is made.

## When it is short

- **Disk**: tell the user how much is free and needed. Offer what is yours to delete: `out/*-draft.mp4`, `out/tmp-*` of films you made, and `cache/` of the kit. Nothing else without asking.
- **Memory or load**: do the parts that need no browser (writing, `check`, searching), then `sheet --only <shot>`. Ask the user to close things; do not close them yourself.
- **Never end programs you did not start**, and find out whose a process is before you end it.
- Keep delivery resolution and frame rate unless the user approves a change. If a render cannot fit, report the specific constraint and what has already finished.

## When you are done

Say what you made and where, how large it is, and what still runs, if anything. Delete drafts you no longer need. Leave characters, models and textures: the next film can use them.
