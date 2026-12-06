// What the avatar says on the home page.
// TODO(content): every line here is a placeholder by Claude, shown in the preview. Riyan to rewrite in his own voice.
import { STOPS } from '../schematic/content'

/** The ids on the home page that the avatar has something to say about, in page order. */
export const PLACES: string[] = [...STOPS.map(stop => stop.id), 'awards', 'contact']

const LINES: Record<string, string> = {
  carerelay: 'Seven agents, one patient. Watch the handoffs.',
  ares: 'See the bait? Do not touch the bait.',
  bsg: 'One message, and the whole room gets it.',
  headai: 'Several answers go in. One comes back.',
  yolo: 'A video frame goes in. One line of words comes out.',
  leading: 'Fifteen officers. I counted.',
  offduty: 'Mumbai, Austin, Dallas. Keep scrolling.',
  awards: 'Stay a moment. Something opens.',
  contact: 'Say hi. I will wait here.',
}

/** Avatar id → place → the line only that avatar has for it. */
const OWN: Record<string, Record<string, string>> = {
  byte: { headai: 'Several models, one answer. My kind of people.' },
  matcha: { offduty: 'Matcha is on this one. This stop is mine.' },
  onigiri: { offduty: 'Food is on this one. I checked.' },
  boombox: { offduty: 'Music is on this one. Turn it up.' },
  ember: { ares: 'A fire drill? I am the fire.' },
  static: { bsg: 'Live sockets. I can f-feel them.' },
  blindfold: { awards: 'Eyes, here? The band stays on.' },
  cosmo: { offduty: 'A globe. Finally, something my size.' },
  prism: { awards: 'First, second, first. Shiny.' },
}

/** What `avatar` says on arriving at `place`, if anything. */
export const lineFor = (avatar: string, place: string): string | undefined => OWN[avatar]?.[place] ?? LINES[place]

/** Said when both Awards eyes have opened. */
export const eyesLine = (avatar: string) => (avatar === 'blindfold' ? 'Fine. I will look.' : 'Both eyes. Do not stare.')

/** Said when the music badge is opened. */
export function songLine(avatar: string, song: { name: string; artist: string; playing: boolean }) {
  const mine = avatar === 'boombox'
  if (!song.playing) return mine ? 'Nothing on. I am off shift.' : 'Nothing is on right now.'
  return `${mine ? 'My song.' : 'On now:'} ${song.name}, ${song.artist}.`
}

/** Static, when the page scrolls fast enough to make it glitch. */
export const TOO_FAST = 'T-too f-fast.'
