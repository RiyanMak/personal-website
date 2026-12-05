// Small DOM helpers shared by the stage modules.

export const $ = <T extends Element = HTMLElement>(selector: string, el: ParentNode = document) => el.querySelector(selector) as T
export const $$ = <T extends Element = HTMLElement>(selector: string, el: ParentNode = document) => [...el.querySelectorAll(selector)] as T[]

/** Pins an absolutely placed label at (x, y), anchored by percentages of its own size. */
export const place = (el: HTMLElement, x: number, y: number, ax: string, ay = '-50%') => {
  el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(${ax},${ay})`
}

export const docTop = (el: Element) => el.getBoundingClientRect().top + scrollY

/**
 * Where the page stops for the contact block: the page's end, where the block waits pinned under the wall laid over it
 * (carve.ts), or the block's own top where there is no wall. The end moves with the screen's height, which a phone's
 * toolbar changes without the page being laid out again.
 */
export const contactY = () => {
  const ending = $('.ending'), contact = $('#contact')
  return ending.offsetHeight > contact.offsetHeight + 1 ? docTop(ending) + ending.offsetHeight - innerHeight : docTop(contact)
}

/** The event that says the reader did something worth noting. The shop pays coins for some (lib/shop/catalog.ts). */
export const DID = 'sch:did'
export const did = (what: string) => window.dispatchEvent(new CustomEvent(DID, { detail: what }))
