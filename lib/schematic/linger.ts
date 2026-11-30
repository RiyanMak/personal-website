// Which of the two eyes behind AWARDS is open: lingering on one side of the word opens that side's eye.

const OPENING = 1 // per second of lingering
const CLOSING = 0.3

/** `pointer` is in fractions of the stage, or null when nothing is there. Returns how open [left, right] now are. */
export function linger(open: readonly [number, number], pointer: { x: number; y: number } | null, dt: number): [number, number] {
  const eye = (side: 0 | 1) => {
    const here = pointer !== null && (pointer.x < 0.5 ? 0 : 1) === side && Math.abs(pointer.y - 0.5) < 0.38
    return Math.min(1, Math.max(0, open[side] + dt * (here ? OPENING : -CLOSING)))
  }
  return [eye(0), eye(1)]
}
