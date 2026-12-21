# Product

<!-- impeccable:product-schema 1 -->

Sources: Riyan's revamp brief and reply of 2026-11-29, plus what the repository shows. Anything marked **Open** has not been answered yet and must not be filled in by guessing.

## Platform

web

## Users

Two kinds of visitor, and the site has to work for both.

- **Explorers:** peers, friends, and people who arrive through a shared link. They stay, play and pass it on.
- **Evaluators:** people deciding on internships, research positions and full-time roles. They may give the site 30 seconds and need to find Riyan's work and how to reach Riyan fast.

## Product Purpose

Riyan's personal site. In Riyan's words: "I want to have an identity of myself, for stuff like internships, research, full time roles and just showing myself off to the world."

A visitor should feel they have stepped into Riyan's world and "leave feeling they've met me, not read my résumé."

Success, as the brief states it:
- People who visit tell others "you have to check this site out."
- An evaluator reaches the work and the contact details within about 10 seconds of landing, without having to play anything.

## Positioning

The site is a place, not a page of content about Riyan. It carries Riyan's personality, interests, hobbies and way of thinking. 3D and motion are the main way it communicates, with things to discover and play with. A phone lives in the world and visitors browse it like a real phone. Riyan's ruling of 2026-11-29: the phone "should not be the actual website", it is "some cool thing on the side".

"The world is the experience, but it must never be a wall in front of the information."

Role line, confirmed 2026-11-29: **CS student at UT Dallas, building across AI Agents, Full Stack and Architecting Solutions.** No graduation date appears on the site.

What a stranger should come away saying, in Riyan's terms (2026-11-29):
- Interested in system architecture, AI agents, and learning in general.
- Very smart, and able to work on complex things.
- Artistic and driven. By "artistic" Riyan means an eye for other people's work: suggesting how to improve the little things and what will look good for their use case, with a strong instinct to help others.
- Has a variety of experience: leadership, working with teams, hosting a hackathon, being part of ACM UTD.
- Social. Likes trying out food, listening to Indian music, travelling and trying out matcha.

## Operating Context

- Explorers arrive from a link someone sent them. Evaluators arrive from an application, a résumé or a profile.
- The phone's apps lead to things like contact, socials and projects. Riyan plans to add apps later, so adding one must be a small, self-contained change.
- The site is static today (Next.js App Router, every route prerendered). The domain in the metadata is riyanmaknojia.com.
- **Open:** the hosting provider (assumed Vercel, deployed from `main`).

## Capabilities and Constraints

Binding, from the brief:
- The first screen means something (name, who Riyan is, a way in) before any 3D finishes loading. 3D loads progressively after that.
- Three device tiers: the full experience on capable devices, a lighter one on low-power and mobile devices, and a designed fallback when WebGL is unavailable. Every tier should still feel like Riyan's world.
- `prefers-reduced-motion` gets a calm version of the world, not an empty one.
- No loaders that make people wait, no scroll-jacking that fights the visitor, no motion that makes text hard to read.
- Out of scope unless Riyan approves: hosting, domain or DNS, analytics, deploy configuration, removing pages or URLs, and rewriting the substance of the project write-ups.
- 3D assets are made for this project, generated in code, or properly licensed (CC0 or similar), with every source and license listed.
- Never invent metrics, clients, testimonials, dates, outcomes or personal details. Missing content gets a clearly marked `TODO(content):` placeholder.

Working assumptions, not yet confirmed by Riyan:
- Targets: fast lane 10 seconds, loading moment under 2 seconds, Lighthouse mobile performance at least 80, initial JavaScript at most 150 kB gzipped.
- URLs that keep resolving: `/`, `/resume.pdf`, `/sitemap.xml`, `/robots.txt`. `/projects` and `/skills` redirect to `/`; their pages were removed on 6 December.

## Brand Commitments

- Name: Riyan Maknojia.
- Taste guardrails Riyan set:
  - Fun, never gimmicky. Every interaction either shows something about Riyan or helps someone find something.
  - None of the usual AI-portfolio defaults: gradient blobs, glassmorphism cards, purple-to-blue gradients, emoji as icons, a centered "Hi, I'm X" hero with skill pills, bento grids for their own sake.
  - No generic 3D: floating rotating laptops, stock models, particle fields that mean nothing.
  - A few deep, polished interactions beat many shallow ones.
- References are for the thinking behind them, never to copy: logartis.info (immersion), animejs.com (animation quality), lusion.co (the strongest reference: "Lusion is very good", above all its about page). Ideas may be borrowed; assets, layouts, text, code and models may not. Riyan wants "those little elements from those websites that make the website have a soul".
- Riyan's verdict on the ninth prototype, "The Run" (2026-11-29): the card section "should definitely stay for sure", and the little agents are the good part of the landing page. No live trace panel ("I don't want the live trace of the AI agents"), so the technical character has to come from somewhere else. The landing page needs redoing. Sections must not meet at borders: "it should naturally change colors or maybe change the scenic view". Palette: "sort of darker". The full state of the work is in `PROGRESS.md`.
- Direction after eight prototypes (2026-11-29): Riyan prefers "the crew", a small team of agents that fetch and assemble content when asked. Two corrections from Riyan: the page must not run out of things to do once the agents have fetched ("it gets boring"), and the interface should feel "deeply techy", like AI agents. Named reference: lusion.co/about, for its image quality, its smooth scrolling with a slight blur, its coloured cursor, and its section where a hand of cards fans out and flips over to list areas of expertise ("I definitely want an idea like this"). Riyan asks for 120 fps scrolling.
- Riyan's ruling of 2026-11-29, second session, which reorders the direction above: "right now the website is cute but it needs to look more technical. I want the website to be technical by default and then we can add the cute stuff on top of that afterwards." The technical look is the base and has to stand without the agents; the agents return later as a layer on top.
- The tenth prototype, "The Schematic", was built for that ruling (2026-11-29): Riyan's systems drawn as line models on true black. Riyan on its first three scenes: "This looks very good." All seven stops are now drawn and published at https://claude.ai/artifact/L39gZ3vFKAy9MoTGTXtsZB, which Riyan shared with anyone who has the link. Riyan on the full page: "It looks good i like it." Riyan replaced the accent choices: no gold; each load is red, blue or purple at random. `PROGRESS.md` has the detail.
- Built (30 November 2026): The Schematic is the home page on the branch `revamp`, not yet merged. Measured results and known gaps are in `PROGRESS.md`.
- **Open, marked `TODO(content):` in `lib/schematic/content.ts`:** Riyan's part in Ares and its link; BSG's stack wording; HeadAI's description; Off duty's trips for the globe, photos, songs and named spots. HerHope and NeuroCam are not on the new home page; Riyan deferred that on 29 November.
- Places, from Riyan on 30 November: "Austin Texas is my city but i am originally from mumbai india and i live at Dallas right now".
- Third-party material on the page: the globe's coastlines and its Texas outline come from Natural Earth's 1:110m data (public domain, naturalearthdata.com).
- **Open:** voice.
- **Open:** anti-references.
- **Open:** what Riyan does and does not want from logartis.info and animejs.com.

## Evidence on Hand

- Résumé: `public/resume.pdf`, last updated December 2026.
- Projects with public repositories: BSG, YOLO, HerHope, HeadAI. NeuroCam has no repository link on the site, and left the résumé in December 2026.
- Two photographs in `public/` (a research poster session and a class presentation), unused by any page. Both show other people. **Open:** permission to use them.
- Fuller project write-ups were in `app/projects/data.ts` until Riyan had them deleted on 6 December, so the home page's are the only ones left.
- CareRelay, the work behind "AI Agents" in the role line. Repository `RiyanMak/AWSAgenticHackathon`, built 2026-10-23 for the AWS Austin Agentic AI Hackathon, Track 1 (Caregivers Challenge). Its README describes it as "a multi-agent navigator that turns a patient's lab PDF, X-ray, medical history and insurance card into a plain-language summary, budget-friendly wellness options to use while waiting, and in-network specialist follow-ups for both the expected and the incidental findings." Seven agents (Lab, Radiology, History, Summarize, Wellness, Insurance, Scheduling) on Amazon Bedrock, AgentCore and Strands Agents. It is a prototype on synthetic data, not a clinical system. Riyan's commits cover the research docs, the History Agent, the AWS infrastructure and the patient-portal demo. Result, per Riyan: first place overall. Credit the team, briefly, and lead with what CareRelay is and why it is a strong multi-agent system. On the résumé since December 2026.
- Ares, a second AI-agent project, which Riyan says won second overall at HackUTD. Its README calls it "a fire drill for AI agent containment": "Ares baits a real agent inside a sealed copy of its environment, pulls the kill switch when the bait is touched, and reports whether the boundary held and how fast the agent was stopped." Built 7 to 8 November 2026 by five commit authors. Source: the README of the local project at `~/projects/hackutd2026`, because the Devpost page (https://devpost.com/software/ares-crynpk) blocks automated reads. **Open:** Riyan's own part in it, and which link to show.
- Riyan's ruling of 2026-11-29: no single project is the centre of the site. CareRelay and Ares both appear as projects.
- Personal material confirmed by Riyan: spending time with friends, listening to music (Indian music in particular), trying new matcha and coffee places, trying new food places, travelling. Riyan has photos (travelling, dinners, matcha) and songs to share; none are in the repo yet. Added 30 November: interests in videogames, anime (Jujutsu Kaisen, Gojo Satoru) and food; Riyan listens on Apple Music and wants current, on-repeat and monthly listening shown.

Absent, and not to be fabricated:
- The specifics behind those interests: artists and songs, named food and matcha spots, places travelled.
- The photos themselves, how friends describe Riyan, and what goes inside each phone app.
- Social accounts beyond GitHub and LinkedIn.

Facts that disagree between sources and need Riyan's ruling:
- Scale AI hackathon year: 2024 on the site, 2023 on the résumé.
- BSG's stack: Go for all three services on the site; Express and Passport, Gorilla WebSockets and Docker workers on the résumé. The repository (`~/projects/bsg`, read 2026-11-29) shows both are partly right: Central (Echo, Gorm, Postgres), RTC (Gorilla WebSocket) and the worker (Selenium) are Go, and a fourth service, the sign-in server, is Express with Passport. Caddy sits in front, Redis carries submissions to the worker, and the front end is Next.js shipped as a Chrome extension. Riyan to choose the wording.
- HeadAI's one-liner: the site says it "routes one question to specialist models and merges their answers". Its README (`~/projects/HeadAI`, read 2026-11-29) says Donovan aggregates several language models' answers and the best is chosen "based on the average embeddings". It names no specialists. Riyan to confirm which is true.

## Product Principles

1. **The person before the portfolio.** A visitor should leave feeling they have met Riyan.
2. **The world is never a wall.** Work and contact are reachable fast, without playing.
3. **Spectacle has to earn its place** by being about Riyan or by helping someone find something.
4. **Nothing invented.** Every claim, number and personal detail comes from Riyan.
5. **Built to grow.** New phone apps arrive as small, self-contained additions.

## Accessibility & Inclusion

Required by the brief:
- Everything shown inside the 3D world also exists as accessible HTML.
- The phone is fully keyboard-operable and works with a screen reader.
- Visible focus, passing contrast, real alt text, semantic landmarks, one `h1` per page.
- Core content (who Riyan is, the work, contact) is readable with JavaScript disabled.
- Lighthouse mobile accessibility at least 95.
