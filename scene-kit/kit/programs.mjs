import { accessSync, constants, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { delimiter, join } from 'node:path'

// Checking availability must never start a speech CLI or contact a service.
export function executable(name, path = process.env.PATH ?? '') {
  for (const dir of path.split(delimiter).filter(Boolean)) {
    const file = join(dir, process.platform === 'win32' ? `${name}.exe` : name)
    try {
      accessSync(file, constants.X_OK)
      if (statSync(file).isFile()) return file
    } catch { /* try next directory */ }
  }
}

const require = createRequire(import.meta.url)
export function mediaTool(name) {
  const system = executable(name)
  if (system) return system
  try { return require(`@${name}-installer/${name}`).path }
  catch { return name }
}
