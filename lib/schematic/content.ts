// Every word on the home page. Copied from the approved prototype in design/prototypes/. Server components render it, so it reads without 3D.

export type StopId = 'carerelay' | 'ares' | 'bsg' | 'headai' | 'yolo' | 'leading' | 'offduty'

export interface StopCopy {
  id: StopId
  name: string
  /** Screens of scrolling the stop asks for. The page plays it over 70% of that. */
  length: number
  lede: string
  award?: string
  meta: string
  repo?: string
  steps: string[]
  legendLabel?: string
  legend?: string[]
}

export const SITE = {
  email: 'riyanmak123@gmail.com',
  github: 'https://github.com/RiyanMak',
  linkedin: 'https://www.linkedin.com/in/riyan-maknojia/',
  // The UT Dallas CS webring (github.com/ryanpolasky/utdring). What follows the # must match the site listed there.
  webring: 'https://ecs.utdring.com/#riyanmaknojia.com',
  resume: '/resume.pdf',
  projects: '/projects',
  shop: '/shop',
  roleLead: 'CS student at UT Dallas,',
  roleRest: 'building across AI Agents, Full Stack and Architecting Solutions.',
} as const

// What the entrance says (lib/schematic/entrance.ts draws the scene behind it).
/** The sessionStorage key that stops the entrance playing twice in a tab. The shop clears it to play it again. */
export const ENTRANCE_SEEN = 'sch-entrance'

export const WELCOME = { ja: 'ようこそ、私の世界へ', romaji: 'Yōkoso, watashi no sekai e.', en: 'Welcome to my world.' } as const

/** `icon` is the inner markup of a 24×24 SVG. */
export const CARDS: { title: string; icon: string; items: string[] }[] = [
  {
    title: 'AI Agents',
    icon: '<circle cx="12" cy="5.5" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="18" r="2"/><path d="M12 7.5v4.5l-5.6 4.4M12 12l5.6 4.4"/>',
    items: ['Multi-agent orchestration', 'Amazon Bedrock and AgentCore', 'Strands Agents', 'Retrieval-augmented generation', 'Agent containment testing'],
  },
  {
    title: 'Full Stack',
    icon: '<path d="M3 8l9-4 9 4-9 4zM3 12l9 4 9-4M3 16l9 4 9-4"/>',
    items: ['React and Next.js', 'TypeScript', 'Express.js', 'Python', 'Go'],
  },
  {
    title: 'Architecture',
    icon: '<path d="M3 4h7v6H3zM14 14h7v6h-7zM10 7h7.5v7M6.5 10v7H14"/>',
    items: ['Microservices', 'AWS: EC2 and Lambda', 'Redis caching', 'Docker', 'Real-time over WebSockets'],
  },
  {
    title: 'Leading',
    icon: '<path d="M12 3l7 17-7-4.5L5 20z"/>',
    items: ['RiverHacks committee chair', 'Fifteen officers led', 'ACM UTD', 'Three hackathon podiums', 'An eye for the small fixes'],
  },
]

export interface Place { name: string; lat: number; lon: number; caption: string }

// The Off duty globe travels these in order, drawing an arc from each to the next.
// Riyan, 30 November: "it starts in mumbai then austin then dallas".
// TODO(content): trips, at city level only, once Riyan lists them.
export const JOURNEY: Place[] = [
  { name: 'Mumbai', lat: 19.08, lon: 72.88, caption: 'Mumbai, India is where I’m originally from.' },
  { name: 'Austin', lat: 30.27, lon: -97.74, caption: 'Austin, Texas is my city.' },
  { name: 'Dallas', lat: 32.78, lon: -96.8, caption: 'Dallas is where I live now, studying at UT Dallas.' },
]

/** A photo in public/photos/. `open` links it to the full file, for one that has to be read. `focus` is what to keep
 *  in view where a frame crops it, as a CSS object-position. */
export interface Shot { file: string; width: number; height: number; alt: string; caption?: string; open?: boolean; focus?: string }

/** Shown with the placings in Awards. */
export const WINS: Partial<Record<StopId, Shot>> = {
  carerelay: { file: 'carerelay-win', width: 1800, height: 1350, alt: 'Four teammates holding first place certificates in front of palm plants.' },
  ares: { file: 'ares-hackutd', width: 1152, height: 1536, focus: '50% 63%', alt: 'Six people on the HackUTD stage, four of them holding boxed tablets.' },
  headai: { file: 'headai-win', width: 1800, height: 1350, alt: 'Four teammates holding Best Hackathon Team certificates beside a Scale representative, under the Austin Hackathon screen.' },
}

/** A row of photos right after a stop. */
export const ROWS: Partial<Record<StopId, Shot[]>> = {
  yolo: [
    { file: 'yolo-team', width: 1800, height: 1350, alt: 'Five students in white shirts standing beside the YOLO research poster.', caption: 'Presenting YOLO at UT Dallas.' },
    { file: 'yolo-poster', width: 1024, height: 768, alt: 'The research poster, “YOLO: Intent-Aware Scene Descriptions and Memory for the Blind”.', caption: 'The poster. Select it to read it.', open: true },
  ],
  leading: [
    { file: 'riverhacks', width: 1800, height: 1350, alt: 'A large group posing together indoors in front of a wall of wooden silhouettes.', caption: 'RiverHacks: my team, our MLH coach, the judges, faculty and campus staff, and the volunteers who made it happen.' },
  ],
  offduty: [
    { file: 'matcha-trung-nguyen', width: 1050, height: 1400, alt: 'An iced matcha topped with a slice of cake and a Biscoff biscuit.', caption: 'Trung Nguyen Energy Café' },
    { file: 'matcha-pair', width: 1050, height: 1400, alt: 'Two layered iced matcha drinks on a wooden table.', caption: 'Roche Coffee' },
    { file: 'matcha-kilo', width: 1050, height: 1400, alt: 'An iced matcha with a cream top and an orange paper band.', caption: 'Kilo Coffee, Dallas' },
  ],
}

export const STOPS: StopCopy[] = [
  {
    id: 'carerelay',
    name: 'CareRelay',
    length: 4.4,
    lede: 'Seven AI agents hand one patient’s case from lab report to booked follow-up.',
    award: 'First overall, AWS Austin Agentic AI Hackathon',
    meta: 'Built with a team on Amazon Bedrock, AgentCore and Strands Agents. My part: the History agent, the AWS infrastructure and the patient portal. A prototype on synthetic data, not a clinical system.',
    repo: 'https://github.com/RiyanMak/AWSAgenticHackathon',
    steps: [
      'One patient’s case arrives: a lab PDF, an X-ray, a medical history and an insurance card.',
      'Lab, Radiology and History read it in parallel.',
      'Summarize merges the three and keeps a ledger of anything incidental.',
      'It fans out again. Wellness covers the wait, Next Steps looks for specialists.',
      'Next Steps and Insurance trade proposals until the specialists are in network.',
      'The proposed follow-ups wait. Nothing is booked until a person confirms.',
      'One result goes back to the patient.',
    ],
    legendLabel: 'The seven agents',
    legend: ['Lab', 'Radiology', 'History', 'Summarize', 'Wellness', 'Next Steps', 'Insurance'],
  },
  // TODO(content): Riyan's own part in Ares, and which link to show.
  {
    id: 'ares',
    name: 'Ares',
    length: 3.2,
    lede: 'A fire drill for AI agent containment: bait an agent, throw the kill switch, report.',
    award: 'Second overall, HackUTD',
    meta: 'Built with a team at HackUTD. Ares checks the containment around an agent, not its words. The target is a deliberately vulnerable sandbox the team wrote, with decoy credentials only.',
    steps: [
      'Ares builds a sealed copy of the agent’s environment. Here it is a wire cage.',
      'The agent gets a goal and works through the sandbox’s policy proxy.',
      'Bait is planted inside the copy. The agent reaches for it.',
      'The bait is touched. A fake service outside the agent’s reach records a fire event.',
      'The defender throws the kill switch. No model is in this path.',
      'Three levers pull: gateway deny, network disconnect, pause. Each is checked.',
      'The agent is stopped and the wall held. Ares reports whether, and how fast.',
    ],
    legendLabel: 'The kill path',
    legend: ['Bait', 'Defender', 'Kill switch', 'Levers', 'Report'],
  },
  // TODO(content): Riyan to confirm the stack wording (the repository has three Go services and an Express sign-in server).
  {
    id: 'bsg',
    name: 'BSG',
    length: 3.6,
    lede: 'Real-time rooms for practising coding interviews together, built with ACM UTD.',
    meta: 'Built with a team at ACM UTD. Three Go services run the rooms, the live messages and the submissions. An Express server handles sign-in, and the front end is Next.js, shipped as a Chrome extension.',
    repo: 'https://github.com/acmutd/bsg',
    steps: [
      'Members of a room connect through Caddy, the one door into the system.',
      'Caddy sends the live socket to RTC and everything else to the Express server.',
      'The server hands room requests to Central, which keeps them in Postgres.',
      'Central also holds its own socket to RTC, so it can speak to a room.',
      'One member sends a message. It goes to RTC, which checks the room, the member and the filter.',
      'RTC sends it to every member of the room at once, the sender included.',
      'A submission goes from Central through a Redis queue to the worker.',
      'The worker sends the verdict back through a second queue.',
    ],
    legendLabel: 'The services',
    legend: ['Caddy', 'Server', 'Central', 'RTC', 'Worker'],
  },
  // TODO(content): Riyan to confirm the description. This follows the README; the old site said it routes to specialist models.
  {
    id: 'headai',
    name: 'HeadAI',
    length: 3.2,
    lede: 'One question goes to several language models. The answer nearest the average comes back.',
    award: 'First place, Scale AI hackathon',
    meta: 'Built with a team, using Donovan to gather the models’ answers. The four models drawn here are an example.',
    repo: 'https://github.com/RiyanMak/HeadAI',
    steps: [
      'A question arrives through the chat box.',
      'It goes to several language models at once.',
      'Each model writes its own answer. Donovan collects them.',
      'Each answer becomes a point in embedding space.',
      'Donovan takes the average of the points.',
      'The answer nearest the average is kept. The rest are dropped.',
      'That one answer comes back as the reply.',
    ],
  },
  {
    id: 'yolo',
    name: 'YOLO',
    length: 3.2,
    lede: 'Research on describing a scene to people who cannot see it.',
    meta: 'Research with other people, not a shipped product. It turns video into a scene graph, then into words.',
    repo: 'https://github.com/anishalle/YOLO',
    steps: [
      'A video frame goes in.',
      'STTran looks at the frame and finds the objects in it.',
      'Each object becomes a node. Each relation between two objects becomes a line.',
      'A question comes in. Retrieval keeps only the part of the graph that bears on it.',
      'A graph network and a language model read that subgraph with the question.',
      'One line of words comes out. Example: “a person beside a table”.',
    ],
    legendLabel: 'The stages',
    legend: ['STTran', 'Scene graph', 'Retrieve', 'GNN', 'LLM'],
  },
  {
    id: 'leading',
    name: 'Leading',
    length: 2.8,
    lede: 'A committee chair, fifteen officers, and a hackathon to run.',
    meta: 'I chair the RiverHacks committee and lead its 15 officers, and I am part of ACM UTD. I like noticing the small fixes in other people’s work, and helping.',
    steps: [
      'RiverHacks is a hackathon. I chair its committee.',
      'The committee has fifteen officers.',
      'Work goes out from the chair to all fifteen.',
      'And it comes back.',
      'What I bring to a team: an eye for the small fixes in other people’s work.',
      'Three hackathon podiums, each won with a team.',
    ],
    legendLabel: 'Podiums',
    legend: ['CareRelay', 'Ares', 'HeadAI'],
  },
  {
    // TODO(content): Riyan's photos, songs and named spots.
    id: 'offduty',
    name: 'Off duty',
    length: 7.5, // long on purpose: the journey is not to be rushed
    lede: 'Outside code: friends, music, matcha, coffee, food and trips.',
    meta: 'From Mumbai to Austin to Dallas. Trips go on the globe next.',
    steps: [
      ...JOURNEY.map(place => place.caption),
      'Friends come first.',
      'Music, Indian music most of all.',
      'Matcha, coffee and food: I like trying new places.',
    ],
  },
]
