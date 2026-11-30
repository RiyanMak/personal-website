import { WELCOME } from '@/lib/schematic/content'

// Shown only while <html> carries the class the boot script gives a first visit. Any click, key or scroll ends it
// (lib/schematic/entrance.ts), so the Skip button needs no handler of its own.
export default function Entrance() {
  return (
    <div className="entry">
      <div className="words">
        <p className="ja" lang="ja">{WELCOME.ja}</p>
        <p className="romaji" lang="ja-Latn">{WELCOME.romaji}</p>
        <p className="en">{WELCOME.en}</p>
      </div>
      <button type="button" className="label">Skip</button>
    </div>
  )
}
