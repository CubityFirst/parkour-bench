/**
 * The mark: an arctic tern in flight. White body, black cap, red beak. The
 * wings carry pale greys, so it reads on white paper as well as on blue sky.
 */
const TERN_MARK = `
<svg viewBox="0 0 320 200" aria-hidden="true" focusable="false">
  <path fill="#a9b7c3" d="M196 104C204 74 222 38 262 4c-9 34-20 68-38 104z"/>
  <path fill="#dfe6ec" d="M150 112C104 120 58 134 4 164c44-12 78-18 112-22-34 10-60 20-84 34 52-16 96-26 140-34z"/>
  <path fill="#fff" d="M128 124c30-20 66-30 104-28 22 1 38 8 44 20-8 16-34 28-68 30-34 2-60-6-80-22z"/>
  <path fill="#dfe6ec" d="M128 124c40 12 96 14 146-4-10 15-34 25-66 26-34 2-60-6-80-22z"/>
  <path fill="#c5d0d9" d="M222 108C190 62 130 24 40 10c40 24 74 62 104 116 26 10 62 6 78-18z"/>
  <path fill="#eef2f5" d="M222 108C190 62 130 24 40 10c62 22 112 58 146 112 16-2 28-6 36-14z"/>
  <path fill="#14181c" d="M40 10c40 24 58 44 76 70-8-26-30-52-76-70z"/>
  <path fill="#14181c" d="M226 97c22-6 44 2 51 18-14-3-36-5-51-18z"/>
  <path fill="#e3161f" d="M275 111c14 2 28 7 41 15-16-1-30-2-43-5 2-3 3-6 2-10z"/>
</svg>`;

export function createTernMark(className: string): SVGSVGElement {
  const template = document.createElement('template');
  template.innerHTML = TERN_MARK.trim();
  const mark = template.content.firstElementChild as SVGSVGElement;
  mark.setAttribute('class', className);
  return mark;
}
