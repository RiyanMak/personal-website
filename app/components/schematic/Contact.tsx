import Image from 'next/image'
import { SITE } from '@/lib/schematic/content'
import CopyEmail from './CopyEmail'

export default function Contact() {
  return (
    <section className="contact" id="contact" aria-labelledby="contact-h">
      <h2 id="contact-h" tabIndex={-1}>Reach Riyan</h2>
      <div className="reach">
        <p className="mail"><span id="mail">{SITE.email}</span><CopyEmail email={SITE.email} /></p>
        <p className="links">
          <a href={SITE.github} target="_blank" rel="noopener">GitHub</a>
          <a href={SITE.linkedin} target="_blank" rel="noopener">LinkedIn</a>
          <a href={SITE.resume} target="_blank" rel="noopener">Résumé</a>
          {/* A plain link on purpose: a full page load keeps this page's global styles off the old pages. */}
          <a href={SITE.projects}>All projects</a>
        </p>
      </div>
      {/* The webring: the arrows go to the sites before and after this one, the emblem to the ring itself. */}
      <nav className="webring" aria-label="UTD webring">
        <a href={`${SITE.webring}?nav=prev`} aria-label="Previous site in the webring">
          <svg viewBox="0 0 16 12" aria-hidden="true"><path d="M7 1L2 6l5 5M2 6h13" /></svg>
        </a>
        <a href={SITE.webring} aria-label="UTD webring">
          <Image src="/webring.svg" width={40} height={30} alt="" />
        </a>
        <a href={`${SITE.webring}?nav=next`} aria-label="Next site in the webring">
          <svg viewBox="0 0 16 12" aria-hidden="true"><path d="M9 1l5 5-5 5M14 6H1" /></svg>
        </a>
      </nav>
    </section>
  )
}
