// 자료에 적힌 간단한 도형 목록을 SVG로 그린다. {w, h, e: [[종류, …좌표, 클래스]…], note}
import { esc } from './text.js';
const cls = (c) => (c ? ` class="${esc(c)}"` : ''), n = (v) => +(+v).toFixed(2);
const DRAW = {
  r: ([x, y, w, h, c]) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${cls(c)}/>`,
  l: ([a, b, c, d, k]) => `<line x1="${n(a)}" y1="${n(b)}" x2="${n(c)}" y2="${n(d)}"${cls(k)}/>`,
  p: ([pts, c]) => `<polyline points="${pts.map((q) => q.map(n).join()).join(' ')}"${cls(c)}/>`,
  c: ([x, y, r, c]) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}"${cls(c)}/>`,
  t: ([x, y, s, c, a]) => `<text x="${n(x)}" y="${n(y)}" text-anchor="${a === 'end' || a === 'start' ? a : 'middle'}"${cls(c)}>${esc(s)}</text>`,
};
export const fig = (f) => `<figure class="fig" style="max-width:${Math.round(f.w * 1.12)}px"><svg viewBox="0 0 ${n(f.w)} ${n(f.h)}" role="img" aria-label="${esc(f.alt || f.note || '그림')}">${f.e.map(([k, ...a]) => DRAW[k](a)).join('')}</svg>${f.note ? `<figcaption>${esc(f.note)}</figcaption>` : ''}</figure>`;
