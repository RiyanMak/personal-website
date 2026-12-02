// Whether a stop on the home page has been explored. The reader has to spend a moment in it and reach its end, so a
// link that glides straight past it does not count.

/** Seconds the reader has to spend inside a stop. */
export const DWELL = 2
const SLACK = 8 // px: the end counts as reached a hair before the stop's last line meets the bottom of the screen

/**
 * `top` and `bottom` are the stop's edges on screen and `height` is the screen's, all in px. `dwell` is the time spent
 * inside so far and `dt` the time since the last look. Returns the new time inside, and whether the stop now counts.
 */
export function explore(dwell: number, top: number, bottom: number, height: number, dt: number) {
  const inside = top < height / 2 && bottom > height / 2
  const spent = inside ? dwell + dt : dwell
  return { dwell: spent, done: spent >= DWELL && bottom <= height + SLACK }
}
