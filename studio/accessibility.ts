// Dockview creates its sashes, tabs and controls after React mounts. Keep
// their accessibility state in sync with drags, label edits and panel switches.
export function adaptEditor(root: HTMLElement) {
  const managed = new WeakMap<Element, { base: string; spoken: string }>()
  const update = (el: Element, key: string, val: string) => {
    if (el.getAttribute(key) !== val) el.setAttribute(key, val)
  }
  function repair(el: HTMLElement) {
    if (el.matches('.dv-sash[role="separator"]')) {
      const axis = el.getAttribute("aria-orientation") === "vertical" ? "width" : "height"
      const pane = el.parentElement?.getBoundingClientRect()
      if (pane) {
        const rect = el.getBoundingClientRect()
        const position = axis === "width" ? rect.left - pane.left : rect.top - pane.top
        const range = pane[axis] || el.parentElement!.parentElement!.getBoundingClientRect()[axis]
        update(
          el,
          "aria-valuenow",
          String(Math.min(100, Math.max(0, Math.round((100 * position) / (range || 1))))),
        )
      }
    }
    if (el.matches('[aria-label="Composition canvas"]')) update(el, "role", "region")
    const tab = el.closest<HTMLElement>(".dv-tab")
    const close = tab?.querySelector<HTMLElement>(".hf-dock-tab-close")
    if (close && tab) {
      // Treat the X as the pointer affordance of the tab. Delete closes a focused tab.
      close.removeAttribute("role")
      close.removeAttribute("tabindex")
      update(tab, "aria-keyshortcuts", "Delete")
      update(tab, "aria-description", "Press Delete to close this tab")
      update(close, "title", close.getAttribute("aria-label") || "Close tab")
      close.removeAttribute("aria-label")
    }
    const control = el.closest<HTMLElement>('button[data-clip],button[title="Effects"]')
    if (control) {
      const label = control.getAttribute("aria-label") ?? ""
      const prior = managed.get(control)
      const base = prior?.spoken === label ? prior.base : label
      const visible = (control.textContent ?? "").replace(/\s+/g, " ").trim()
      const time = base.match(/, [\d.]+ to [\d.]+ seconds$/)?.[0] ?? ""
      const spoken =
        !visible || base.includes(visible)
          ? base
          : visible + (time && visible.startsWith(base.slice(0, -time.length)) ? time : ", " + base)
      managed.set(control, { base, spoken })
      update(control, "aria-label", spoken)
    }
  }
  const selector =
    '.dv-sash,.hf-dock-tab-close,[aria-label="Composition canvas"],button[data-clip],button[title="Effects"]'
  function scan(node: Node) {
    if (!(node instanceof HTMLElement)) return
    repair(node)
    node.querySelectorAll<HTMLElement>(selector).forEach(repair)
  }
  const observer = new MutationObserver((changes) => {
    for (const change of changes) {
      const el = change.target instanceof HTMLElement ? change.target : change.target.parentElement
      if (!el) continue
      if (change.attributeName === "style" && !el.matches(".dv-sash")) continue
      if (el.matches(selector) || el.closest("button[data-clip],.dv-tab")) repair(el)
      change.addedNodes.forEach(scan)
    }
  })
  function keys(e: KeyboardEvent) {
    if (e.key === "Delete" && e.target instanceof HTMLElement && e.target.matches(".dv-tab")) {
      e.preventDefault()
      e.stopPropagation()
      e.target.querySelector<HTMLElement>(".hf-dock-tab-close")?.click()
    }
  }
  root.addEventListener("keydown", keys, true)
  observer.observe(root, {
    subtree: true,
    childList: true,
    characterData: true,
    attributeFilter: ["aria-label", "style"],
  })
  scan(root)
  return () => {
    observer.disconnect()
    root.removeEventListener("keydown", keys, true)
  }
}
