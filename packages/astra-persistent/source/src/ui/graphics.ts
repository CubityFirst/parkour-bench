const paths = {
  play: '<path fill="currentColor" stroke="none" d="M5 3.9C5 2.7 6.3 2 7.3 2.6l13.2 8.1a1.5 1.5 0 0 1 0 2.6L7.3 21.4A1.5 1.5 0 0 1 5 20.1Z"/>',
  pause: '<path stroke-width="4" stroke-linecap="square" d="M8 5v14m8-14v14"/>',
  keyboard: '<rect x="1.5" y="5" width="21" height="14" rx="1.9"/><path d="M5 9h.1m3.3 0h.1m3.4 0h.1m3.5 0h.1m3.4 0h.1M5 12.2h.1m3.3 0h.1m3.4 0h.1m3.5 0h.1m3.4 0h.1M8.2 15.6h7.6"/>',
  sliders: '<path d="M2 5h4m4 0h12M2 12h12m4 0h4M2 19h6m4 0h10"/><circle cx="8" cy="5" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="10" cy="19" r="2"/>',
  arrow: '<path d="m9 5 7 7-7 7"/>',
  fast: '<path d="m4 5 7 7-7 7m9-14 7 7-7 7" stroke-width="2.8" stroke-linecap="square"/>',
  sound: '<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="m16 9 6 6m-6 0 6-6"/>',
  expand: '<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
  collapse: '<path d="M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5"/>',
  pin: '<path d="M20 10c0 5.2-8 12-8 12S4 15.2 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.65"/>',
  time: '<circle cx="12" cy="14" r="8"/><path d="M10 2h4m-2 0v3m6 3 2-2m-8 8 3-4"/>',
  back: '<path d="M21 12H3m7-7-7 7 7 7"/>',
  retry: '<path d="M4 11a8 8 0 1 1 .8 6M4 5v6h6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  flag: '<path d="M5 21V4m0 1c6-5 9 4 16-1v10c-7 5-10-4-16 1"/>',
  check: '<path d="M4 12.5 9.5 18 20 6" stroke-width="2.7"/>',
  trophy: '<path d="M6 3h12v5a6 6 0 0 1-12 0V3ZM6 5H2v1c0 4 2 6 5 6m11-7h4v1c0 4-2 6-5 6m-5 2v5m-4 2h8"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
}

export type Icon = keyof typeof paths
export const icon = (name: Icon) =>
  `<svg class="icon icon-${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
   stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`

const s = 'M74 0H24C8 0 1 8 1 23v12c0 14 6 20 20 23l24 5q4 1 4 5v5q0 5-5 5H0v22h51c16 0 24-8 24-24V64c0-14-6-20-20-23l-24-5q-5-1-5-5v-5q0-4 5-4h43Z'

/** Custom cut, sloped letterforms for the wordmark. */
export const wordmark = `<svg class="wordmark" viewBox="0 0 585 100" role="img" aria-label="SkyRush">
  <g transform="translate(20 0) skewX(-11)" fill="currentColor">
    <path d="${s}"/>
    <path transform="translate(80 0)" d="M0 0h26v39L52 0h29L46 48l34 52H49L26 62v38H0Z"/>
    <path transform="translate(157 0)" d="M0 0h28l15 38L59 0h27L56 61v39H30V61Z"/>
    <g fill="var(--red)">
      <path transform="translate(246 0)" fill-rule="evenodd" d="M0 0h51q24 0 24 23v18q0 16-14 20l19 39H51L35 65h-9v35H0ZM26 21v24h17q6 0 6-6V27q0-6-6-6Z"/>
      <path transform="translate(327 0)" d="M0 0h26v71q0 7 7 7h10q7 0 7-7V0h26v76q0 24-24 24H24Q0 100 0 76Z"/>
      <path transform="translate(409 0)" d="${s}"/>
      <path transform="translate(489 0)" d="M0 0h26v38h23V0h26v100H49V60H26v40H0Z"/>
    </g>
  </g></svg>`

export const slashes = '<span class="slashes" aria-hidden="true"><i></i><i></i><i></i></span>'
