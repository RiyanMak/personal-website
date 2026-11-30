'use client'

import { useId, useState } from 'react'
import { skills } from '../skills/data'

export default function SkillsExplorer() {
  const [selected, setSelected] = useState(skills[0])
  const detailId = useId()

  return (
    <div className="skills-explorer">
      <label className="skill-picker" htmlFor={`${detailId}-picker`}>Choose a tool
        <select id={`${detailId}-picker`} value={selected.id} onChange={event => setSelected(skills.find(skill => skill.id === event.target.value) ?? skills[0])}>
          {skills.map(skill => <option key={skill.id} value={skill.id}>{skill.name}</option>)}
        </select>
      </label>
      <div className="skill-index" role="group" aria-label="Choose a tool to read its notes">
        {skills.map((skill, index) => (
          <button key={skill.id} type="button" aria-pressed={selected.id === skill.id} aria-controls={detailId} onClick={() => setSelected(skill)}>
            <span className="skill-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>{skill.name}
          </button>
        ))}
      </div>
      <div id={detailId} className="skill-note" aria-live="polite" aria-atomic="true">
        <p className="eyebrow">Notes on a tool</p>
        <h3>{selected.name}</h3>
        <p className="skill-experience">{selected.exp} experience</p>
        <p>{selected.about}</p>
        <h4>Where I&apos;ve used it</h4>
        <p>{selected.applied}</p>
        <div className="skill-projects"><span className="eyebrow">In practice</span><p>{selected.projects.join(' / ')}</p></div>
      </div>
    </div>
  )
}
