import { expect, test } from '@playwright/test'
import { linger } from '../../lib/schematic/linger'

const hold = (pointer: { x: number; y: number } | null, seconds: number, start: readonly [number, number] = [0, 0]) => {
  let open = start
  for (let i = 0; i < seconds * 60; i++) open = linger(open, pointer, 1 / 60)
  return open
}

test('lingering on one side of the word opens that eye and not the other', () => {
  expect(hold({ x: 0.25, y: 0.5 }, 1.5)).toEqual([1, 0])
  expect(hold({ x: 0.75, y: 0.5 }, 1.5)).toEqual([0, 1])
})

test('an eye opens gradually, and closes again more slowly than it opened', () => {
  const half = hold({ x: 0.25, y: 0.5 }, 0.5)[0]
  expect(half).toBeGreaterThan(0.2)
  expect(half).toBeLessThan(0.8)
  const later = hold(null, 1, [1, 1])[0]
  expect(later).toBeGreaterThan(0.4)
  expect(later).toBeLessThan(1)
  expect(hold(null, 6, [1, 1])).toEqual([0, 0])
})

test('a cursor well above or below the word opens nothing', () => {
  expect(hold({ x: 0.25, y: 0.02 }, 2)).toEqual([0, 0])
  expect(hold({ x: 0.75, y: 0.99 }, 2)).toEqual([0, 0])
})
