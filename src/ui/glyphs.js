const shapes = {
  play: '<path d="M6 3.7c0-.9.9-1.4 1.7-.9l13 8.3c.8.5.8 1.3 0 1.8l-13 8.3c-.8.5-1.7 0-1.7-.9z" stroke="none" fill="currentColor"/>',
  pause: '<path d="M6 4h4v16H6zM14 4h4v16h-4z" stroke-width="1.2" fill="currentColor"/>',
  prev: '<path d="M4 5v14M19 5 8 12l11 7z" fill="currentColor"/>',
  next: '<path d="M20 5v14M5 5l11 7-11 7z" fill="currentColor"/>',
  rewind:
    '<path d="M3.5 10A8.5 8.5 0 1 1 5 17M3.5 4v6h6"/><path d="m10 8 6 4-6 4z" fill="currentColor"/>',
  previous: '<path d="m14.5 5-7 7 7 7"/>',
  forward: '<path d="m9.5 5 7 7-7 7"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  cross: '<path d="m5 5 14 14M19 5 5 19"/>',
  plus: '<path d="M4 12h16M12 4v16"/>',
  minus: '<path d="M4 12h16"/>',
  speed:
    '<path d="M3.4 18a10 10 0 1 1 17.2 0H3.4zm7.3-4.4 6-5.5"/><circle cx="11" cy="13.9" r="1.5" fill="currentColor"/>',
  fit: '<path d="M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6"/>',
  unfit: '<path d="M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6"/>',
  panel: '<rect x="3" y="4" width="18" height="16" rx="1.6"/><path d="M10 4v16m-4-9 1.5 1L6 13"/>',
  layers: '<path d="m12 2 10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5"/>',
  book: '<path d="M12 6C9 4 6 4 2 4v15c4-.6 7-.2 10 1 3-1.2 6-1.6 10-1V4c-4 0-7 0-10 2zm0 0v14M5.5 8l3.5.4m-3.5 3 3.5.5m6-3.5 3.5-.4m-3.5 4 3.5-.6"/>',
  info: '<circle cx="12" cy="12" r="9.3"/><path d="M9.1 9a2.9 2.9 0 0 1 5.8 0c0 2.8-3 2-3 5M12 17.2v.2" stroke-width="2"/>',
  note: '<path d="M4 3h14a2 2 0 0 1 2 2v16H6a2 2 0 0 1-2-2zm3 0v18M11 8h5m-5 4h5"/>',
  eye: '<path d="M2 12q10-15 20 0-10 15-20 0Z"/><circle cx="12" cy="12" r="3.2"/>',
  lens: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v3m10 7h-3m-7 7v3M5 12H2"/>',
  auto: '<path d="M5 8H2V3h6m8 0h6v5M2 16v5h6m8 0h6v-5"/><path d="m9 8 7 4-7 4z" fill="currentColor"/>',
  free: '<path d="M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4m2-10 4 4-4 4M6 8l-4 4 4 4"/>',
  repeat: '<path d="m15 2 4 4-4 4m3-4H7a4 4 0 0 0-4 4v2m6 10-4-4 4-4m-3 4h11a4 4 0 0 0 4-4v-2"/>',
  flag: '<path d="M5 22V3m0 1c6-4 8 4 15 0v11c-7 4-9-4-15 0z"/>',
  list: '<path d="M4 6h2m4 0h10M4 12h2m4 0h10M4 18h2m4 0h10"/>',
  external: '<path d="M10 5H4v15h15v-6M14 4h6v6m0-6L10 14"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/>',
  pin: '<path d="M19.7 10c0 5.4-7.7 12-7.7 12S4.3 15.4 4.3 10a7.7 7.7 0 0 1 15.4 0Z"/><circle cx="12" cy="10" r="2.7"/>',
}
export function icon(key, size = 18) {
  return `<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${shapes[key]}</svg>`
}
export const seal = `<svg aria-hidden="true" class="seal" viewBox="0 0 46 46"><path fill="#b3452b" d="m2 2 13-.6 14 .6 13-1 2 2v11l.6 16-.9 13-7 .7-21-.4-13 .5L1 38l.6-18Z"/><g fill="none" stroke="#f8e3b7" stroke-linecap="square"><path stroke-width="1.2" d="M5 5.5 41 5l-.5 35.5-35 .4Z"/><path stroke-width="2.2" d="M9 27 18 14l4 6L28 10l9 16M13 27l5-7 5 7h4l-4-5 5-7 6 12M10 32c6-5 10 5 16 0 4-3 7-2 10-.5M10 36c6-5 10 5 16 0 4-3 7-2 10-.5"/></g><circle cx="12" cy="12" r="2.7" fill="#f8e3b7"/></svg>`
export const compass = `<svg aria-hidden="true" class="compass" viewBox="0 0 74 91">
  <text x="37" y="14" font-size="14" text-anchor="middle" fill="currentColor" font-weight="700">北</text>
  <circle cx="37" cy="53" r="27" stroke="currentColor" opacity=".62" fill="none" stroke-width=".7"/>
  <circle cx="37" cy="53" r="23.6" stroke="currentColor" stroke-width="3.2" stroke-dasharray=".71 1.76" opacity=".7" fill="none"/>
  <path d="M37 44 4 53l33 8 33-8Z" fill="currentColor" opacity=".51"/>
  <path d="M37 20 29.5 53 37 86 44.5 53Z" fill="#19332f" stroke="#f7e5b8" stroke-width="1.1"/>
  <path d="M37 20 29.5 53H44.5Z" fill="#a33822"/><path d="M37 20v66l7.5-33Z" fill="#fff1c4" opacity=".29"/>
  <circle cx="37" cy="53" r="3.4" fill="#efcf8c" stroke="#23342c" stroke-width="1.1"/>
</svg>`
