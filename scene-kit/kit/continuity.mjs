// The stage may already be populated when a film takes over. Reset changed
// densities before reserving actor slots; the stage fills them during pre-roll.
export function prepareStreet({ crowd, fauna, traffic }, film) {
  const people = film.studio ? 0 : film.crowd ?? 0.4
  const animals = film.studio ? 0 : film.animals ?? 1
  if (!people || people !== crowd.density) crowd.walkers.clear()
  crowd.density = people
  if (animals && animals !== fauna.density) fauna.clear()
  fauna.density = animals // The stage setter clears all slots at zero.

  // count only limits new arrivals. Retire excess cars before they can
  // affect collisions, and hide any stale instances and headlight beams.
  traffic.count = film.studio ? 0 : Math.round(12 * (film.traffic ?? 1))
  let remaining = traffic.count
  for (const car of traffic.cars) if (car.on && remaining-- <= 0) car.on = false
  if (!traffic.count) traffic.group.visible = false
}

// Clear the opening composition during pre-roll only. Once the take starts,
// let walkers and bicycles pass through, even on frames skipped by the sheet.
export function clearOpening(set, walkers, room) {
  if (set.live || set.film.studio || set.film.crowd === 0 || set.film.clearCrowd === false) return
  const c = set.cam, dx = c.tx - c.x, dz = c.tz - c.z, l = Math.hypot(dx, dz) || 1, far = Math.min(l + 1.5, 16)
  const actors = [...set.actors.values()].filter((a) => a.show)
  const blocks = ({ x, z }) => {
    const f = ((x - c.x) * dx + (z - c.z) * dz) / l, s = Math.abs((x - c.x) * dz - (z - c.z) * dx) / l
    return Math.hypot(x - c.x, z - c.z) < room || (f > 0 && f < far && s < 0.9 + f * 0.25) || actors.some((a) => Math.hypot(x - a.x, z - a.z) < 2.6)
  }
  // The stage also releases a walker's companion and any occupied seat.
  for (const p of walkers.people) if (p.on && blocks(p)) walkers.free(p)
  for (const p of walkers.riders) if (p.on && blocks(p)) p.on = false
}
