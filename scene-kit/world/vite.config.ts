import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

const DIR = join(import.meta.dirname, 'src/textures')
/** One script per country with its textures, loaded when you go there. Country folders have two-letter names. */
const countries = () => readdirSync(DIR).filter((n) => /^[a-z]{2}$/.test(n) && existsSync(join(DIR, `${n}.json`)))
/** Pictures several countries use now and then, one script each: x-tower-fins.js and so on */
const extras = () => (existsSync(join(DIR, 'extra.json')) ? Object.keys(JSON.parse(readFileSync(join(DIR, 'extra.json'), 'utf8'))).map((n) => `x-${n}`) : [])
const pack = (code: string) => {
  if (code.startsWith('x-')) {
    const n = code.slice(2), meta = { [n]: JSON.parse(readFileSync(join(DIR, 'extra.json'), 'utf8'))[n] }
    return `(globalThis.GT_PACKS??={})[${JSON.stringify(code)}]=${JSON.stringify({ meta, pics: { [n]: `data:image/webp;base64,${readFileSync(join(DIR, 'extra', `${n}.webp`)).toString('base64')}` } })}\n`
  }
  const pics = Object.fromEntries(readdirSync(join(DIR, code)).filter((f) => f.endsWith('.webp')).map((f) => [f.slice(0, -5), `data:image/webp;base64,${readFileSync(join(DIR, code, f)).toString('base64')}`]))
  return `(globalThis.GT_PACKS??={}).${code}=${JSON.stringify({ meta: JSON.parse(readFileSync(join(DIR, `${code}.json`), 'utf8')), pics })}\n`
}
const packs = (): Plugin => ({
  name: 'country-packs',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const code = /^\/packs\/([a-z]{2}|x-[a-z0-9-]+)\.js/.exec(req.url ?? '')?.[1]
      if (!code || !(code.length === 2 ? countries() : extras()).includes(code)) return next()
      res.setHeader('Content-Type', 'text/javascript')
      res.end(pack(code))
    })
  },
  writeBundle(o) {
    mkdirSync(join(o.dir!, 'packs'), { recursive: true })
    for (const c of [...countries(), ...extras()]) writeFileSync(join(o.dir!, 'packs', `${c}.js`), pack(c))
  },
})

/** Pictures the code imports go into one script next to the page, so that the page itself is small and shows up at once. */
const pictures = (): Plugin => {
  const pics: Record<string, string> = {}
  return {
    name: 'pictures', apply: 'build', enforce: 'pre',
    load(id) {
      const file = /^(.*\.webp)\?inline$/.exec(id)?.[1]
      if (!file) return
      const key = relative(DIR, file)
      pics[key] = `data:image/webp;base64,${readFileSync(file).toString('base64')}`
      return `export default globalThis.GT_PICS[${JSON.stringify(key)}]`
    },
    transformIndexHtml: () => [{ tag: 'script', attrs: { src: 'packs/pictures.js' }, injectTo: 'body' }],
    writeBundle(o) {
      mkdirSync(join(o.dir!, 'packs'), { recursive: true })
      writeFileSync(join(o.dir!, 'packs', 'pictures.js'), `globalThis.GT_PICS=${JSON.stringify(pics)}\n`)
    },
  }
}

// One HTML file plus the packs folder: works from any static host and when opened from disk (browsers refuse module workers there, hence iife).
export default defineConfig({ plugins: [pictures(), viteSingleFile(), packs()], build: { target: 'es2022', chunkSizeWarningLimit: 40000 }, worker: { format: 'iife' }, server: { hmr: false } })
