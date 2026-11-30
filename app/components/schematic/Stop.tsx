import type { CSSProperties } from 'react'
import type { StopCopy } from '@/lib/schematic/content'

export default function Stop({ stop }: { stop: StopCopy }) {
  return (
    <section className="sys" id={stop.id} aria-labelledby={`${stop.id}-h`} style={{ '--len': stop.length } as CSSProperties}>
      <div className="sys-pin">
        <div className="sys-text">
          <h2 id={`${stop.id}-h`} tabIndex={-1}>{stop.name}</h2>
          <p className="lede">{stop.lede}</p>
          {stop.award && <p className="award label">{stop.award}</p>}
          <p className="meta">{stop.meta}</p>
          {stop.repo && (
            <a className="go" href={stop.repo} target="_blank" rel="noopener">
              Open the repository <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 9.5l7-7M4 2.5h5.5V8" /></svg>
            </a>
          )}
        </div>
        <ol className="steps" aria-label="Step by step">{stop.steps.map(step => <li key={step}>{step}</li>)}</ol>
        {stop.legend && (
          <ul className="agents label" aria-label={stop.legendLabel ?? 'Parts'}>{stop.legend.map(part => <li key={part}>{part}</li>)}</ul>
        )}
        {/* The 3D stage fills this with labels pinned to the drawing. */}
        <ul className="tags label" aria-hidden="true" />
      </div>
    </section>
  )
}
