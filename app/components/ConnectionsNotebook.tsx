'use client'

import Link from 'next/link'
import { useId, useState } from 'react'

const entries = [
  {
    id: 'yolo', name: 'YOLO', verb: 'Seeing', number: '01',
    title: 'A scene is more than its objects.',
    caption: 'Scene understanding / Assistive navigation',
    nodes: ['Video frames', 'Scene graphs', 'Navigation'],
    edges: ['find relationships', 'add context'],
    notes: [
      'Start with video frames: the objects in a scene are only the beginning.',
      'STTran, transformers, and graph neural networks connect objects through their relationships.',
      'Llama 2 and G-Retriever bring scene context into a visual navigation system.',
    ],
  },
  {
    id: 'bsg', name: 'BSG', verb: 'Collaborating', number: '02',
    title: 'Better problems, solved together.',
    caption: 'Real-time rooms / Collaborative coding',
    nodes: ['People', 'Shared rooms', 'Code execution'],
    edges: ['connect live', 'run together'],
    notes: [
      'People join a room to practice coding problems together.',
      'WebSockets and Redis support the shared room state across Go services.',
      'A separate worker service handles live code execution, alongside the central and RTC services.',
    ],
  },
  {
    id: 'herhope', name: 'HerHope', verb: 'Retrieving', number: '03',
    title: 'An answer needs something behind it.',
    caption: 'Source material / Retrieval-augmented generation',
    nodes: ['Questions', 'Source material', 'Grounded answers'],
    edges: ['retrieve context', 'generate'],
    notes: [
      'HerHope explores question answering around breast cancer information.',
      'FAISS searches material gathered from multiple sources for relevant context.',
      'Gemini uses the retrieved context to generate responses with source attribution.',
    ],
  },
  {
    id: 'headai', name: 'HeadAI', verb: 'Coordinating', number: '04',
    title: 'Different models. A shared question.',
    caption: 'Model orchestration / Scale-AI Hackathon',
    nodes: ['A query', 'Specialist models', 'Combined response'],
    edges: ['route', 'aggregate'],
    notes: [
      'A query enters the orchestration layer instead of going straight to a single model.',
      'The system routes it to specialized sub-models.',
      'Responses are brought together through average embeddings. HeadAI won first place at the Scale-AI Hackathon.',
    ],
  },
]

export default function ConnectionsNotebook() {
  const [entryIndex, setEntryIndex] = useState(0)
  const [nodeIndex, setNodeIndex] = useState(1)
  const panelId = useId()
  const entry = entries[entryIndex]

  function selectEntry(index: number) {
    setEntryIndex(index)
    setNodeIndex(1)
  }

  return (
    <div className="connections-notebook">
      <div className="notebook-index" role="group" aria-label="Explore a project diagram">
        <div className="index-heading"><span className="eyebrow">Four ways to connect</span><span aria-hidden="true">↘</span></div>
        {entries.map((item, index) => (
          <button key={item.id} type="button" aria-pressed={entryIndex === index} aria-controls={panelId} onClick={() => selectEntry(index)}>
            <span className="index-number">{item.number}</span>
            <span className="index-label"><span>{item.verb}</span><span>{item.name}</span></span>
            <span className="index-pointer" aria-hidden="true">↗</span>
          </button>
        ))}
        <p className="index-footnote">Different projects.<br />A common thread.</p>
      </div>

      <div id={panelId} className="connection-sheet">
        <div className="sheet-heading"><p className="eyebrow">Fig. {entry.number} / {entry.name}</p><p className="sheet-instruction">Select a point to read the notes</p></div>
        <div className="connection-diagram" role="group" aria-label={`${entry.name}: ${entry.nodes.join(' to ')}`}>
          <svg key={entry.id} className="connection-lines" viewBox="0 0 700 260" preserveAspectRatio="none" aria-hidden="true">
            <path className="connection-path" pathLength="1" d="M112 95 C215 95 210 170 350 170 S485 75 588 75" />
          </svg>
          {entry.nodes.map((node, index) => (
            <button key={index} type="button" className={`diagram-node diagram-node-${index}`} aria-pressed={nodeIndex === index} aria-controls={`${panelId}-note`} onClick={() => setNodeIndex(index)}>
              <span className="node-mark" aria-hidden="true"><span /></span>
              <span className="node-label">{node}</span>
              <span className="node-index" aria-hidden="true">0{index + 1}</span>
            </button>
          ))}
          <span className="edge-label edge-label-0" aria-hidden="true">{entry.edges[0]}</span>
          <span className="edge-label edge-label-1" aria-hidden="true">{entry.edges[1]}</span>
        </div>
        <div className="sheet-note" id={`${panelId}-note`} aria-live="polite" aria-atomic="true">
          <span className="note-marker" aria-hidden="true">[0{nodeIndex + 1}]</span>
          <div><h3>{entry.title}</h3><p>{entry.notes[nodeIndex]}</p></div>
        </div>
        <div className="sheet-footer"><p>{entry.caption}</p><Link href={`/projects#${entry.id}`}>Open the project <span aria-hidden="true">↗</span></Link></div>
      </div>
    </div>
  )
}
