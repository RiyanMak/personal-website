// Stop 05: YOLO. Its shape is the pipeline in the repository: STTran (scene graph generation) feeding G-Retriever (graph retrieval, a graph network and a language model).
import { L, P3, Y0, box, chip, eInOut, edge, glint, keyed, lerp, live, pulse, ring, span, term } from '../kit'
import type { SceneDef } from './types'

// Objects found in the frame, and where each one sits in the graph. Both layouts are illustration, not data.
const OBJ: Record<string, [frameX: number, frameZ: number, graphX: number, graphZ: number]> = {
  A: [-7.6, -0.45, -3.0, -1.3], B: [-6.5, -0.5, -1.4, -1.4], C: [-7.3, 0.0, -2.2, 0.1],
  D: [-6.4, 0.05, -0.8, 0.2], E: [-7.6, 0.5, -3.1, 1.5], F: [-6.5, 0.55, -1.3, 1.7],
}
const KEEP = new Set(['B', 'C', 'D']) // the part of the graph retrieval keeps
const REL: [string, string][] = [['A', 'B'], ['A', 'C'], ['B', 'C'], ['B', 'D'], ['C', 'D'], ['C', 'E'], ['D', 'F'], ['E', 'F']]
const gx = (id: string) => OBJ[id][2]
const gz = (id: string) => OBJ[id][3]

const E = {
  inSTT: P3([-6.4, 0], [-4.6, 0]), sttGraph: P3([-4.6, 0], [-3.6, 0]),
  graphRet: P3([-0.8, 0.2], [0, 0.2], [0, 0], [1, 0]),
  retGnn: P3([1, 0], [3.4, 0]), gnnLlm: P3([3.4, 0], [5.6, 0]), llmOut: P3([5.6, 0], [7.8, 0]),
  qRet: P3([3.3, -2.6], [1, -2.6], [1, 0]), qLlm: P3([3.3, -2.6], [5.6, -2.6], [5.6, 0]),
}

export default {
  id: 'yolo',
  stepAt: [0.08, 0.28, 0.5, 0.72, 0.88],
  legendAt: [0.2, 0.5, 0.7, 0.8, 0.87],
  tags: [
    { t: 'Video frame', at: [-8.45, Y0, 0], ax: '-100%', ay: '-50%', id: 'FR' },
    { t: 'STTran', at: [-4.6, Y0 + 0.62, 0], id: 'STT' },
    { t: 'Scene graph', at: [-2.1, Y0, -2.2], id: 'GR', ay: '0%' },
    { t: 'Retrieved subgraph', at: [-1.4, Y0, 2.6], id: 'SUB', ay: '0%', from: 0.5 },
    { t: 'Retrieve', at: [1, Y0 + 0.62, 0], id: 'RET' },
    { t: 'GNN', at: [3.4, Y0 + 0.62, 0], id: 'GNN' },
    { t: 'LLM', at: [5.6, Y0 + 0.62, 0], id: 'LLM' },
    { t: 'Question', at: [3.3, Y0 + 0.7, -2.6], id: 'Q' },
    { t: 'Description', at: [7.8, Y0 + 0.7, 0], id: 'OUT' },
    { t: 'Example: “a person beside a table”', at: [8.1, Y0 - 0.5, 0], wire: true, ax: '-100%', ay: '0%', id: 'EX', from: 0.88 },
  ],
  floor: [-10.4, 10.2, -5.2, 4.2],
  entry: [-8.2, Y0 + 0.05, 0.9],
  exit: [7.8, 0, 0],
  camera: (q, phone) => ({
    x: keyed(q, [[0, -6.2], [0.2, -4.8], [0.4, -2.8], [0.6, -0.4], [0.78, 3], [0.95, 5.2], [1, 5.6]]),
    z: keyed(q, [[0, 0], [0.4, 0], [0.6, -0.3], [1, -0.3]]),
    az: -30 + 8 * q, el: 24, dist: phone ? 23 : 14.5,
  }),
  draw(q, t) {
    const sIn = span(q, 0.08, 0.2), found = span(q, 0.2, 0.28), lift = eInOut(span(q, 0.28, 0.42)), rel = span(q, 0.4, 0.5)
    const ask = span(q, 0.5, 0.56), prune = eInOut(span(q, 0.58, 0.7)), toGnn = span(q, 0.72, 0.8), toLlm = span(q, 0.8, 0.87), toOut = span(q, 0.88, 0.95)
    const lit = (k: number) => 0.62 + 0.38 * k

    // the frame, with the objects STTran finds in it
    box(-8.2, Y0 - 0.03, -0.9, -6.4, Y0 + 0.03, 0.9, 0.62 + 0.38 * span(q, 0, 0.08), 0)
    for (const id in OBJ) {
      const [fx, fz] = OBJ[id]
      box(fx - 0.14, Y0 - 0.02, fz - 0.12, fx + 0.14, Y0 + 0.02, fz + 0.12, lerp(0.35 + 0.65 * found, 0.3, lift), found > 0.5 && lift < 1 ? 1 : 0)
    }

    // each object lifts out of the frame, flies over STTran and settles as a node
    for (const id in OBJ) {
      if (lift <= 0) continue
      const [fx, fz, tx, tz] = OBJ[id], kept = KEEP.has(id) && prune > 0.5
      const dim = KEEP.has(id) ? 0 : prune
      ring(lerp(fx, tx, lift), Y0 + 0.9 * Math.sin(Math.PI * lift), lerp(fz, tz, lift), 0.15, (0.62 + 0.38 * lift) * (1 - 0.7 * dim), kept ? 1 : 0, 8)
    }
    // relations draw out from one node to the other
    for (const [a, b] of REL) {
      if (rel <= 0) continue
      const kept = KEEP.has(a) && KEEP.has(b), dim = kept ? 0 : prune
      L(gx(a), Y0, gz(a), lerp(gx(a), gx(b), rel), Y0, lerp(gz(a), gz(b), rel), 0.8 * (1 - 0.7 * dim), kept && prune > 0.5 ? 1 : 0, 0, kept && prune > 0.5 ? 1 : 0)
    }

    // wires and nodes of the second half
    edge(E.inSTT, lit(sIn)); edge(E.sttGraph, lit(lift))
    edge(E.graphRet, lit(span(q, 0.66, 0.72))); edge(E.retGnn, lit(toGnn)); edge(E.gnnLlm, lit(toLlm)); edge(E.llmOut, lit(toOut))
    edge(E.qRet, 0.5 + 0.5 * ask, 0, 1); edge(E.qLlm, 0.5 + 0.5 * ask, 0, 1)
    const done: Record<string, number> = {
      FR: span(q, 0, 0.08), STT: span(q, 0.2, 0.28), GR: rel, SUB: prune, RET: span(q, 0.66, 0.72), GNN: toGnn, LLM: toLlm, Q: ask, OUT: toOut, EX: toOut,
    }
    const beat = live ? 0.5 + 0.5 * Math.sin(t * 5) : 0
    const bright = (d: number) => 0.62 + 0.38 * Math.min(1, d * 3)
    const state = (d: number) => [bright(d), d, d > 0 && d < 1 ? beat : 0] as const
    chip(-4.6, 0, ...state(done.STT)); chip(1, 0, ...state(done.RET)); chip(3.4, 0, ...state(done.GNN)); chip(5.6, 0, ...state(done.LLM))
    term(3.3, -2.6, bright(done.Q), done.Q); term(7.8, 0, bright(done.OUT), done.OUT)

    pulse(E.inSTT, sIn); pulse(E.sttGraph, span(q, 0.28, 0.36), 0.2); pulse(E.graphRet, span(q, 0.64, 0.72), 0.12)
    pulse(E.retGnn, toGnn); pulse(E.gnnLlm, toLlm); pulse(E.llmOut, toOut)
    pulse(E.qRet, span(q, 0.5, 0.6), 0.12); pulse(E.qLlm, span(q, 0.5, 0.64), 0.12)
    if (live && toOut >= 1) glint(7.8, Y0, 0, 3 + beat)
    return done
  },
} satisfies SceneDef
