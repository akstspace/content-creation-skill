// What this computer can spare right now, and a fair share of it. Every browser of the kit is started through `slot`,
// so that several agents working at the same time do not bring the computer down together.
import { execFileSync } from 'node:child_process'
import { closeSync, mkdirSync, openSync, readdirSync, readFileSync, rmSync, statSync, statfsSync, writeSync } from 'node:fs'
import { cpus, freemem, loadavg, totalmem } from 'node:os'
import { dirname, join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'

const KIT = dirname(dirname(fileURLToPath(import.meta.url))), SLOTS = join(KIT, 'cache', 'slots'), GB = 2 ** 30
/** One browser with a street in it takes about this much memory, and two processors */ const EACH = 1.2
// A scope can report unlimited memory while its parent slice is shared and
// throttled. Compare each limit to the usage of that same group, including
// siblings. Missing controllers and other platforms keep the OS estimate.
export function groupHeadroom(read = path => readFileSync(path, 'utf8')) {
  const text = path => { try { return read(path).trim() } catch { return '' } }
  const path = text('/proc/self/cgroup').split('\n').find(line => line.startsWith('0::/'))
  if (!path) return Infinity
  const root = '/sys/fs/cgroup', parts = path.slice(4).split('/').filter(Boolean)
  if (parts.includes('..')) return Infinity
  let bytes = Infinity
  for (let dir = posix.join(root, ...parts); ; dir = posix.dirname(dir)) {
    const current = text(posix.join(dir, 'memory.current'))
    if (/^\d+$/.test(current)) for (const key of ['memory.high', 'memory.max']) {
      const limit = text(posix.join(dir, key))
      if (/^\d+$/.test(limit)) bytes = Math.min(bytes, Number(limit) - Number(current))
    }
    if (dir === root) break
  }
  return Math.max(0, bytes)
}
/** Memory that programs can have without others being pushed to the disk, in GB */
function spare() {
  if (process.platform !== 'darwin') return freemem() / GB
  try { return (Number(/percentage: (\d+)%/.exec(execFileSync('memory_pressure', ['-Q'], { timeout: 4000 }).toString())[1]) / 100) * (totalmem() / GB) } catch { return freemem() / GB }
}
const alive = (pid) => { try { process.kill(pid, 0); return true } catch (e) { return e.code === 'EPERM' } }
const taken = () => { mkdirSync(SLOTS, { recursive: true }); return readdirSync(SLOTS).filter((f) => { let pid, old; try { pid = Number(readFileSync(join(SLOTS, f), 'utf8') || 0); old = Date.now() - statSync(join(SLOTS, f)).mtimeMs > 60000 } catch { return false } if (pid ? !alive(pid) : old) { rmSync(join(SLOTS, f), { force: true }); return false } return true }) }

/** Numbers, how many browsers may run at once, and what is in the way */
export function resources(folder = process.cwd()) {
  const n = cpus().length, load = loadavg()[0], system = spare(), d = statfsSync(folder), disk = (d.bavail * d.bsize) / GB, busy = taken().length
  const memory = process.platform === 'linux' ? Math.min(system, groupHeadroom() / GB) : system
  const most = Math.max(1, Math.min(4, Math.floor(totalmem() / GB / 4), Math.floor(n / 2))), jobs = Math.max(1, Math.min(most, Math.floor((memory * 0.6) / EACH), Math.floor((n * 1.5 - load) / 2)))
  const stop = [], slow = []
  if (disk < 2) stop.push(`only ${disk.toFixed(1)} GB of disk are free; 2 are needed`)
  if (memory < 1.5) stop.push(`only ${memory.toFixed(1)} GiB available${memory < system ? ' under Linux process group limits' : ''}; 1.5 are needed`)
  if (load > n * 3) slow.push(`the computer is very busy (load ${load.toFixed(0)} with ${n} processors); everything will take several times as long`)
  if (disk >= 2 && disk < 5) slow.push(`${disk.toFixed(1)} GB of disk are free; make room before long films`)
  if (busy) slow.push(`${busy} browser${busy > 1 ? 's' : ''} of the kit already at work; new ones wait for their turn`)
  return { processors: n, load: +load.toFixed(1), memoryFreeGB: +memory.toFixed(1), systemFreeGB: +system.toFixed(1), diskFreeGB: +disk.toFixed(1), browsersRunning: busy, browsersAtMost: most, jobs, stop, slow }
}
/** Refuses to start heavy work on a computer that cannot take it. */
export function mayStart(folder, force) { const r = resources(folder); for (const s of r.slow) console.error(`note   ${s}`); if (r.stop.length && !force) throw new Error(`Not started: ${r.stop.join('; ')}. Do not delete anything of the user's to make room; tell them. --force starts anyway`); return r }
/** Waits for a place among the browsers that may run at once. Resolves to a function that gives it back. */
export async function slot(patience = 15 * 60) {
  const { browsersAtMost: most } = resources(KIT); let told = false
  for (const until = Date.now() + patience * 1000; ; ) {
    taken()
    for (let i = 0; i < most; i++) { const f = join(SLOTS, String(i)); try { const h = openSync(f, 'wx'); writeSync(h, String(process.pid)); closeSync(h); return () => rmSync(f, { force: true }) } catch (e) { if (e.code !== 'EEXIST') throw e } }
    if (Date.now() > until) throw new Error(`Waited ${patience / 60} minutes for other films to finish. See: kit resources`)
    if (!told) { told = true; console.error(`note   ${most} browsers of the kit are at work; waiting for one to finish`) }
    await new Promise((ok) => setTimeout(ok, 700 + Math.random() * 600))
  }
}
