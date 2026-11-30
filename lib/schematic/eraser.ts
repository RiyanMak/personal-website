// The purple cursor: what it passes over is quietly erased and drawn back a moment later. Screen pixels.

export const ERASER = { hole: 30, trail: 24, life: 0.7, edge: 5 }

export function createEraser() {
  const pointer = { x: 0, y: 0, k: 0 }
  const trail: { x: number; y: number; age: number }[] = []

  const distance = (p: { x: number; y: number }, ax: number, ay: number, bx: number, by: number) => {
    const dx = bx - ax, dy = by - ay, squared = dx * dx + dy * dy
    const k = squared ? Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.y - ay) * dy) / squared)) : 0
    return Math.hypot(p.x - ax - dx * k, p.y - ay - dy * k)
  }

  return {
    pointer,
    move(x: number, y: number, strength: number) {
      pointer.x = x
      pointer.y = y
      pointer.k = strength
    },
    /** Ages the trail by dt seconds and extends it to the cursor. */
    step(dt: number) {
      for (const p of trail) p.age += dt
      while (trail.length && trail[0].age >= ERASER.life) trail.shift()
      const tip = trail.at(-1)
      if (pointer.k > 0.4 && (!tip || Math.hypot(tip.x - pointer.x, tip.y - pointer.y) > 12)) trail.push({ x: pointer.x, y: pointer.y, age: 0 })
    },
    /** Whether a line from (ax, ay) to (bx, by) could be touched at all. */
    near(ax: number, ay: number, bx: number, by: number) {
      const reach = ERASER.hole + 10
      return (pointer.k > 0.05 && distance(pointer, ax, ay, bx, by) < reach) || trail.some(p => distance(p, ax, ay, bx, by) < reach)
    },
    /** Distance from the edge of what is erased: negative means this point is gone. */
    clearance(x: number, y: number) {
      let least = pointer.k > 0.05 ? Math.hypot(x - pointer.x, y - pointer.y) - ERASER.hole * pointer.k : 1e9
      for (const p of trail) least = Math.min(least, Math.hypot(x - p.x, y - p.y) - ERASER.trail * (1 - p.age / ERASER.life))
      return least
    },
  }
}
