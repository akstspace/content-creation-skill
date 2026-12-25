import type { Input } from './roam'

/** Keyboard, mouse and touch, reduced to: which way to move, and how far to turn the view. */
export class Controls {
  readonly go: Input = { ahead: 0, side: 0, sprint: false }
  /** View movement since it was last read, in pixels */
  dx = 0; dy = 0
  /** Mouse is captured: moving it looks around without a button held */
  locked = false
  dragging = false
  private keys = new Set<string>()
  private stick: { id: number; x: number; y: number } | null = null
  private eye: { id: number; x: number; y: number } | null = null
  private pressed = { x: 0, y: 0, t: 0 }

  /** `movable` says whether movement input counts right now, `key` takes shortcuts first and returns true when it used one. */
  constructor(view: HTMLElement, private knob: HTMLElement, private ask: { playing(): boolean; movable(): boolean; key(k: string): boolean }) {
    addEventListener('keydown', (e) => {
      const el = e.target as HTMLElement
      if (el.matches?.('input:not([type=range]):not([type=checkbox]), select, textarea') || e.metaKey || e.ctrlKey || e.altKey) return
      const k = e.key.toLowerCase()
      if (this.ask.key(k)) return e.preventDefault()
      if (!this.ask.playing() || !/^([wasd]|arrow\w+|shift)$/.test(k)) return
      this.keys.add(k)
      if (k !== 'shift') e.preventDefault()
      this.read()
    })
    addEventListener('keyup', (e) => { this.keys.delete(e.key.toLowerCase()); this.read() })
    addEventListener('blur', () => this.release())
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === view })
    document.addEventListener('mousemove', (e) => { if (this.locked) { this.dx += e.movementX; this.dy += e.movementY } })

    view.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' && !this.stick && e.clientX < innerWidth * 0.45 && ask.movable()) {
        this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY }
        knob.hidden = false
        knob.style.left = `${e.clientX}px`; knob.style.top = `${e.clientY}px`
        this.push(0, 0)
      } else if (!this.eye) { this.eye = { id: e.pointerId, x: e.clientX, y: e.clientY }; this.dragging = true; this.pressed = { x: e.clientX, y: e.clientY, t: e.timeStamp } }
      try { view.setPointerCapture(e.pointerId) } catch { /* already gone */ }
    })
    view.addEventListener('pointermove', (e) => {
      if (this.stick?.id === e.pointerId) this.push(e.clientX - this.stick.x, e.clientY - this.stick.y)
      else if (this.eye?.id === e.pointerId && !this.locked) { this.dx += e.clientX - this.eye.x; this.dy += e.clientY - this.eye.y; this.eye.x = e.clientX; this.eye.y = e.clientY }
    })
    const up = (e: PointerEvent) => {
      if (this.stick?.id === e.pointerId) { this.stick = null; knob.hidden = true; this.go.ahead = this.go.side = 0; this.go.sprint = false }
      if (this.eye?.id !== e.pointerId) return
      this.eye = null; this.dragging = false
      // A click without a drag captures the mouse
      if (e.type === 'pointerup' && e.pointerType === 'mouse' && !this.locked && ask.playing() && ask.movable() && e.timeStamp - this.pressed.t < 350 && Math.hypot(e.clientX - this.pressed.x, e.clientY - this.pressed.y) < 5)
        void Promise.resolve(view.requestPointerLock?.() as unknown).catch(() => { /* dragging still works */ })
    }
    view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up)
  }

  private push(x: number, y: number) {
    const R = 52, l = Math.hypot(x, y), k = l > R ? R / l : 1
    ;(this.knob.firstElementChild as HTMLElement).style.transform = `translate(${x * k}px, ${y * k}px)`
    const dead = l < 8 ? 0 : 1
    this.go.side = ((x * k) / R) * dead; this.go.ahead = ((-y * k) / R) * dead; this.go.sprint = l > R * 1.7
  }
  private read() {
    if (this.stick) return
    const on = (...k: string[]) => (k.some((q) => this.keys.has(q)) ? 1 : 0)
    this.go.ahead = on('w', 'arrowup') - on('s', 'arrowdown')
    this.go.side = on('d', 'arrowright') - on('a', 'arrowleft')
    this.go.sprint = this.keys.has('shift')
  }
  release() { this.keys.clear(); this.read() }
  get moving() { return this.go.ahead !== 0 || this.go.side !== 0 }
  /** Read and clear the view movement. */
  turn() { const d = { x: this.dx, y: this.dy }; this.dx = this.dy = 0; return d }
}
