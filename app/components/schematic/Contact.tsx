/* eslint-disable @next/next/no-html-link-for-pages -- a full page load keeps this page's global styles off the old pages */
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
          <a href={SITE.projects}>All projects</a>
        </p>
      </div>
    </section>
  )
}
