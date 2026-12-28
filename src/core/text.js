// 자료 본문(간단한 마크다운과 $수식$)을 HTML로 바꾼다.
import katex from 'katex';

export const tex = (s, display = false) => katex.renderToString(s, { displayMode: display, throwOnError: false, output: 'htmlAndMathml' });
/** 따로 쓴 식. '⇒'로 이어진 식은 화살표 앞에서만 줄이 바뀌게 나누어 그린다. */
export const eq = (s) => { const P = s.split('\\ \\Rightarrow\\ '); return P.length < 2 ? tex(s, true) : P.map((p, i) => `<span class="pt">${tex((i ? '\\Rightarrow\\ ' : '') + p, true)}</span>`).join(' '); };
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function inl(s) {
  const T = []; // 식을 자리표로 바꿔 두고 굵은 글씨를 처리해, 굵은 글씨 안에도 식을 쓸 수 있게 한다.
  return esc(String(s).replace(/\$([^$]+)\$/g, (_, f) => `\u0001${T.push(tex(f)) - 1}\u0001`).replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0')).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\u0001(\d+)\u0001/g, (_, i) => T[i]);
}
export const lines = (s) => esc(s) && String(s).split('\n').map((l) => `<p${/^(\u3000|　)/.test(l) ? ' class="in2"' : /^([a-d]|\d)\. /.test(l) ? ' class="in1"' : ''}>${inl(l.replace(/^[\u3000　]+/, ''))}</p>`).join('');

export function md(src) {
  const out = []; let list = null, tb = null, q = null;
  const flush = () => {
    if (list) { out.push(`<${list.k}>${list.i.map((x) => `<li>${x}</li>`).join('')}</${list.k}>`); list = null; }
    if (tb) { const [h, ...b] = tb; out.push(`<div class="tw"><table><thead><tr>${h.map((c) => `<th scope="col">${inl(c)}</th>`).join('')}</tr></thead><tbody>${b.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${inl(c)}</td>` : `<th scope="row">${inl(c)}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`); tb = null; }
  };
  for (const raw of src.split('\n')) {
    const l = raw.trim();
    if (q !== null) { q += ' ' + l; if (l.endsWith('$$')) { out.push(`<div class="eq">${eq(q.replace(/\$\$/g, ''))}</div>`); q = null; } continue; }
    if (!l) { flush(); continue; }
    if (l.startsWith('$$')) { const keep = list; if (!keep) flush(); if (l.length > 3 && l.endsWith('$$')) { const h = `<div class="eq">${eq(l.slice(2, -2))}</div>`; if (keep) keep.i[keep.i.length - 1] += h; else out.push(h); } else q = l; continue; }
    if (l.startsWith('### ')) { flush(); out.push(`<h3>${inl(l.slice(4))}</h3>`); continue; }
    if (l[0] === '|') { if (list) flush(); (tb ||= []).push(l.replace(/^\||\|$/g, '').split('|').map((c) => c.trim())); continue; }
    const m = l.match(/^(-|\d+\.) (.*)/);
    if (m) { if (tb) flush(); const k = m[1] === '-' ? 'ul' : 'ol'; if (!list || list.k !== k) { flush(); list = { k, i: [] }; } list.i.push(inl(m[2])); continue; }
    flush(); out.push(`<p>${inl(l)}</p>`);
  }
  flush();
  return out.join('');
}
