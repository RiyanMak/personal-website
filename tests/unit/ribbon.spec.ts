import { expect, test } from '@playwright/test'
import { discard, flush } from '../../lib/schematic/kit'
import { ribbon } from '../../lib/schematic/wires'

function draw(p: number, t: number) {
  discard()
  ribbon(p, 0, t, 1440, 900)
  const lines: number[][] = []
  flush(1, { segment: (x1, y1, x2, y2) => { lines.push([x1, y1, x2, y2]) }, dot() {}, glint() {} })
  return lines
}

test('a ribbon of strands swings behind the cards, with the scroll and by itself', () => {
  expect(draw(0, 0)).toHaveLength(0)
  const still = draw(0.5, 0)
  expect(still.length).toBeGreaterThan(100)
  expect(still.flat().every(Number.isFinite)).toBe(true)
  expect(draw(0.6, 0)).not.toEqual(still)
  expect(draw(0.5, 2)).not.toEqual(still)
})
