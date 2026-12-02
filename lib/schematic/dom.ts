// Small DOM helpers shared by the stage modules.

export const $ = <T extends Element = HTMLElement>(selector: string, el: ParentNode = document) => el.querySelector(selector) as T
export const $$ = <T extends Element = HTMLElement>(selector: string, el: ParentNode = document) => [...el.querySelectorAll(selector)] as T[]

/** Pins an absolutely placed label at (x, y), anchored by percentages of its own size. */
export const place = (el: HTMLElement, x: number, y: number, ax: string, ay = '-50%') => {
  el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(${ax},${ay})`
}

export const docTop = (el: Element) => el.getBoundingClientRect().top + scrollY

/** The event that says the reader did something worth noting. The shop pays coins for some (lib/shop/catalog.ts). */
export const DID = 'sch:did'
export const did = (what: string) => window.dispatchEvent(new CustomEvent(DID, { detail: what }))
