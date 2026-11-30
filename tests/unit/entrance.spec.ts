import { expect, test } from '@playwright/test'
import { ENTRANCE, drawEntrance } from '../../lib/schematic/entrance'
import { discard, flush, setViewport } from '../../lib/schematic/kit'

function frame(t: number, W = 1440, H = 900) {
  setViewport(W, H)
  discard()
  drawEntrance(t, W, H)
  const lines: { ends: [number, number, number, number]; alpha: number }[] = []
  let lights = 0
  flush(1, {
    segment: (x1, y1, x2, y2, _width, _dashed, _accent, alpha) => { lines.push({ ends: [x1, y1, x2, y2], alpha }) },
    dot: () => {},
    glint: () => { lights++ },
  })
  return { lines, lights }
}

test('the scene draws itself in', () => {
  expect(frame(0.2).lines.length).toBeLessThan(frame(1.4).lines.length)
  expect(frame(1.4).lines.length).toBeLessThan(frame(ENTRANCE.words).lines.length)
})

test('it is a detailed scene that still fits the renderer', () => {
  const { length } = frame(ENTRANCE.words).lines
  expect(length).toBeGreaterThan(600)
  expect(length).toBeLessThan(8000)
})

test('it shatters away completely before the page appears', () => {
  const breaking = frame((ENTRANCE.leave + ENTRANCE.end) / 2)
  expect(breaking.lines.length).toBeGreaterThan(0)
  expect(frame(ENTRANCE.end)).toEqual({ lines: [], lights: 0 })
})

test('the throne and the figure stay on screen and above the words, wide or phone', () => {
  for (const [W, H] of [[1440, 900], [390, 844]]) {
    const bold = frame(ENTRANCE.words, W, H).lines.filter(line => line.alpha > 0.65)
    expect(bold.length, `${W}x${H}`).toBeGreaterThan(100)
    const outside = bold.filter(({ ends: [x1, y1, x2, y2] }) => Math.min(x1, x2) < 0 || Math.max(x1, x2) > W || Math.min(y1, y2) < 0 || Math.max(y1, y2) > H * 0.8)
    expect(outside, `${W}x${H}`).toEqual([])
  }
})
