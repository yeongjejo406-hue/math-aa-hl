import { S, on, start, signIn, signOut, sync, setProg, key, day, loadTopics, pending } from './core/store.js';
import { review, inReview, isDue, passes } from './core/grade.js';
import { inl, md, tex, esc } from './core/text.js';
import { fig } from './core/fig.js';
import { BOOKS, SECS, NAME, code, inOrder } from './topics.js';

const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const main = $('#main'), PASS = 5; let installer = null, U = {}; // U: 화면을 떠나면 사라지는 상태
const P = (t, id) => S.prog[key(t, id)] || {};
const label = (i) => ({ c: `개념 ${i.id.slice(1)}`, x: '심화', a: '응용' })[i.id[0]] + (i.id[0] !== 'c' && i.id !== 'x1' && i.id !== 'a1' ? ` ${i.id.slice(1)}` : '');
const toast = (m) => { const t = $('#toast'); t.textContent = m; t.className = 'on'; clearTimeout(toast.t); toast.t = setTimeout(() => (t.className = ''), 2600); };
const when = (d) => (d === day() ? '오늘' : `${+d.slice(5, 7)}월 ${+d.slice(8)}일`);
const WHY = ['개념', '방법 선택', '계산'];
const all = () => inOrder(S.topics).flatMap((T) => T.items.map((i) => ({ T, i, p: P(T.id, i.id) })));
const past = () => Object.entries(S.prog).filter(([k, v]) => k.startsWith('past/') && !v.del).map(([k, v]) => ({ k, ...v })).sort((a, b) => b.k.localeCompare(a.k));
const hits = (t, c) => past().filter((r) => r.s === t && (!c || r.c === c)).length;

/* ---------- 복습률: 모든 항목을 1회독하면 100%, 2회독하면 200% ---------- */
const stat = (T) => { const ps = T.items.map((i) => P(T.id, i.id)); return { n: T.items.length, by: Array.from({ length: PASS }, (_, k) => ps.filter((p) => (p.m || 0) >> k & 1).length), sum: ps.reduce((a, p) => a + passes(p), 0), rv: ps.filter(inReview).length }; };
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const rate = (sum, n) => { const v = n ? (sum / n) * 100 : 0; return `${v && v < 10 ? Math.max(0.1, Math.floor(v * 10 + 1e-9) / 10).toFixed(1) : Math.floor(v + 1e-9)}%`; };
const ring = (sum, n) => { const v = n ? sum / n : 0, full = Math.floor(v + 1e-9), rest = Math.max(0, v - full); return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="${full ? 'fu' : 'tr'}" cx="50" cy="50" r="42"/>${rest > 1e-9 ? `<circle class="go" cx="50" cy="50" r="42" pathLength="100" stroke-dasharray="${Math.max(rest * 100, 1).toFixed(2)} 100" transform="rotate(-90 50 50)"/>` : ''}<text x="50" y="50" dy=".36em" text-anchor="middle">${rate(sum, n)}</text></svg>`; };
function rates() {
  const U1 = BOOKS.map((b) => { const L = b.ch.flatMap((c) => c.t).map((s) => S.topics[s.id]).filter(Boolean).map(stat); return { k: b.k, N: L.reduce((a, s) => a + s.n, 0), sum: L.reduce((a, s) => a + s.sum, 0), by: Array.from({ length: PASS }, (_, i) => L.reduce((a, s) => a + s.by[i], 0)) }; }).filter((u) => u.N);
  const N = U1.reduce((a, u) => a + u.N, 0), sum = U1.reduce((a, u) => a + u.sum, 0), by = Array.from({ length: PASS }, (_, i) => U1.reduce((a, u) => a + u.by[i], 0));
  return `<aside class="rates" aria-label="복습률"><h2>복습률</h2><div class="all" role="img" aria-label="전체 복습률 ${rate(sum, N)}">${ring(sum, N)}</div><dl>${by.map((v, i) => (i && !v ? '' : `<div><dt>${i + 1}회독</dt><dd>${v}<small>/${N}</small></dd></div>`)).join('')}</dl>${U1.length > 1 ? `<ul>${U1.map((u) => `<li role="img" aria-label="${u.k} 복습률 ${rate(u.sum, u.N)}">${ring(u.sum, u.N)}<b>${u.k}</b></li>`).join('')}</ul>` : ''}<p>올라온 절만 센다. 1회독을 마치면 100%, 2회독을 마치면 200%다.</p></aside>`;
}

/* ---------- 틀 ---------- */
const TABS = [['', '단원'], ['review', '복습'], ['past', '기출'], ['formulas', '공식'], ['settings', '설정']];
function chrome(a) { const n = S.user ? all().filter((r) => isDue(r.p, day())).length : 0; $('#nav').innerHTML = S.user ? TABS.map(([k, t]) => `<a href="#/${k}"${a === k ? ' aria-current="page"' : ''}>${t}${k === 'review' && n ? `<em>${n}</em>` : ''}</a>`).join('') : ''; drawSync(); }
const SY = { busy: '저장 중', ok: '계정에 저장됨', offline: '오프라인. 기기에 저장됨', error: '저장 실패. 기기에 저장됨', idle: '' };
const drawSync = () => { const e = $('#sync'); e.textContent = S.user ? SY[S.sync] : ''; e.className = S.sync; };
function login() {
  chrome('x'); main.className = 'narrow';
  main.innerHTML = `<h1>로그인</h1><p class="lead">물리 HL, 공부 데스크와 같은 이메일과 비밀번호를 쓴다. 설명과 문제는 로그인한 뒤에만 내려받는다.</p><form id="lf" class="stackf"><label class="fld"><span>이메일</span><input type="email" name="e" autocomplete="email" autocapitalize="none" required></label><label class="fld"><span>비밀번호</span><input type="password" name="p" autocomplete="current-password" required></label><label class="chk"><input type="checkbox" id="pv"> 비밀번호 보기</label><button class="btn pri">로그인</button><p class="msg" role="alert"></p></form>`;
  $('#pv').onchange = (e) => ($('[name=p]').type = e.target.checked ? 'text' : 'password');
  $('#lf').onsubmit = async (e) => { e.preventDefault(); const f = new FormData(e.target), b = $('.btn', e.target), m = $('.msg', e.target); b.disabled = true; b.textContent = '확인 중'; m.textContent = ''; try { const er = await signIn(f.get('e').trim(), f.get('p')); if (er) m.textContent = er.status === 400 ? '이메일이나 비밀번호가 맞지 않는다.' : er.status === 429 ? '시도가 많아 잠시 막혔다. 몇 분 뒤에 다시 한다.' : '서버에 연결하지 못했다. 인터넷을 확인하고 다시 누른다.'; } catch { m.textContent = '서버에 연결하지 못했다. 인터넷을 확인하고 다시 누른다.'; } b.disabled = false; b.textContent = '로그인'; };
}
const wait = () => { main.className = 'narrow'; main.innerHTML = S.err === 'net' ? `<h1>자료를 받지 못했다</h1><p class="lead">인터넷에 연결한 뒤 다시 받는다.</p><button class="btn pri" data-x="reload">다시 받기</button>` : S.err === 'none' ? `<h1>볼 수 있는 자료가 없다</h1><p class="lead">이 계정에는 자료를 볼 권한이 없다. 공부 데스크에서 쓰는 계정으로 로그인했는지 확인한다.</p><button class="btn" data-x="out">로그아웃</button>` : '<p class="lead" role="status">자료를 받는 중</p>'; };
const miss = () => { chrome('-'); main.className = 'narrow'; main.innerHTML = '<h1>아직 없는 화면이다</h1><p class="lead">이 절은 아직 올라오지 않았거나 주소가 바뀌었다.</p><a class="btn" href="#/">단원 목록으로</a>'; };

/* ---------- 단원 목록 ---------- */
function home() {
  chrome(''); main.className = 'home'; const [lt, li] = (localStorage.getItem('maa-last') || '').split('/'), L = S.topics[lt]?.items.find((i) => i.id === li), due = all().filter((r) => isDue(r.p, day())), T0 = inOrder(S.topics)[0], n0 = L ? [lt, L] : [T0.id, T0.items[0]];
  main.innerHTML = `<section class="now"><a class="next" href="#/s/${n0[0]}/${n0[1].id}"><span>${L ? '이어서 하기' : '처음부터 하기'}</span><b>${code(n0[0])} ${label(n0[1])}</b><small>${esc(n0[1].t)}</small></a><a class="next alt" href="#/review"><span>오늘 복습할 것</span><b>${due.length}개</b><small>${due.length ? esc(due.slice(0, 3).map(({ T, i }) => `${code(T.id)} ${label(i)}`).join(', ')) + (due.length > 3 ? ' 외' : '') : '떠올리지 못했거나 틀린 것이 여기에 모인다'}</small></a></section>${rates()}
  <div class="bk">${BOOKS.map((b) => `<h2 class="bt">${b.n}</h2>${b.ch.map((c) => `<section class="unit"><h2><b>${c.ch}</b>${c.n}</h2><ul>${c.t.map((s) => { const T = S.topics[s.id]; if (!T) return `<li class="off"><span class="c">${s.c}</span><span class="n">${s.n}</span><span class="z">아직 없음</span></li>`; const t = stat(T); return `<li><a href="#/s/${s.id}"><span class="c">${s.c}</span><span class="n">${s.n}</span><span class="z"><span class="bars" aria-hidden="true">${t.by.map((v) => `<i style="--v:${pct(v, t.n)}%"></i>`).join('')}</span><small>개념 ${T.items.filter((i) => i.id[0] === 'c').length}, 복습률 ${rate(t.sum, t.n)}</small></span></a></li>`; }).join('')}</ul></section>`).join('')}`).join('')}</div>`;
}
const boxes = (t, i) => { const m = P(t, i.id).m || 0; return `<span class="pass" role="group" aria-label="${label(i)} 회독">${Array.from({ length: PASS }, (_, k) => `<label><input type="checkbox" data-pass="${t}/${i.id}/${k}"${m >> k & 1 ? ' checked' : ''} aria-label="${k + 1}회독"><span>${k + 1}</span></label>`).join('')}</span>`; };
/** 교과서의 쪽: 개념은 설명이 있는 쪽, 문제는 문제가 있는 쪽 */
const page = (i) => esc(i.pg || i.src.split(',')[0]);
const tags = (T, i) => `${inReview(P(T.id, i.id)) ? '<em class="tag bad">복습</em>' : ''}${hits(T.id, i.id) ? `<em class="tag">기출 ${hits(T.id, i.id)}번</em>` : ''}`;
function section(id) {
  const T = S.topics[id]; if (!T) return miss(); chrome('-'); main.className = 'topic'; const s = stat(T), group = (k, n) => { const L = T.items.filter((i) => k.includes(i.id[0])); return L.length ? `<section class="grp"><h2>${n}</h2><ul class="items">${L.map((i) => `<li><a href="#/s/${id}/${i.id}"><b>${i.id[0] === 'c' ? i.id.slice(1) : label(i)}</b><span>${esc(i.t)}${tags(T, i)}<small class="pg">${page(i)}</small></span></a>${boxes(id, i)}</li>`).join('')}</ul></section>` : ''; };
  main.innerHTML = `<div class="crumb"><a href="#/">단원 목록</a></div><header class="th"><h1><span>${code(id)}</span> ${T.t} <small>${T.en}</small></h1><dl class="by">${s.by.map((v, k) => `<div><dt>${k + 1}회독</dt><dd>${v}<small>/${s.n}</small></dd></div>`).join('')}</dl></header><p class="src">${esc(T.pg)}, IB 가이드 ${T.ib.join(', ')}</p><p class="rule">회독 칸은 보지 않고 떠올렸고 문제도 맞았을 때만 체크한다.</p>${group('c', '개념')}${group('xa', '심화와 응용')}${T.nx?.length ? `<section class="grp"><h2>이어지는 곳</h2><ul class="lnk">${T.nx.map(([t, w]) => `<li>${S.topics[t] ? `<a href="#/s/${t}">${code(t)} ${NAME[t]}</a>` : `<b>${code(t)} ${NAME[t]}</b>`}: ${inl(w)}</li>`).join('')}</ul></section>` : ''}${T.er?.length ? `<section class="grp"><h2>교과서에서 고쳐 읽을 곳</h2><p class="cap">가지고 있는 PDF를 기준으로 했다. 종이책은 다를 수 있다.</p><ul class="lnk">${T.er.map((e) => `<li>${inl(e)}</li>`).join('')}</ul></section>` : ''}`;
}

/* ---------- 개념과 문제 ---------- */
const strip = (T, cur) => `<nav class="strip" aria-label="${code(T.id)} 안에서 이동">${T.items.map((i) => { const p = P(T.id, i.id), n = passes(p); return `<a href="#/s/${T.id}/${i.id}" class="${inReview(p) ? 'rv' : ''}"${i.id === cur ? ' aria-current="page"' : ''} title="${esc(i.t)}" aria-label="${label(i)} ${esc(i.t)}, ${n}회독${inReview(p) ? ', 복습 대상' : ''}"><span>${i.id[0] === 'c' ? i.id.slice(1) : label(i)}</span><i>${Array.from({ length: PASS }, (_, k) => `<u${(p.m || 0) >> k & 1 ? ' class="on"' : ''}></u>`).join('')}</i></a>`; }).join('')}</nav>`;
function item(t, id) {
  const T = S.topics[t], I = T?.items.find((i) => i.id === id); if (!I) return miss();
  if (U.id !== t + id) U = { id: t + id, open: false, more: false, d: 0, h: 0, ans: false, st: 1 }; localStorage.setItem('maa-last', `${t}/${id}`); chrome('-'); main.className = 'con'; main.dataset.t = t; main.dataset.i = id;
  const n = T.items.indexOf(I), pv = T.items[n - 1], nx = T.items[n + 1];
  main.innerHTML = `<div class="crumb"><a href="#/s/${t}">${code(t)} ${T.t}</a></div>${strip(T, id)}<h1>${esc(I.t)}${I.en ? ` <small>${I.en}</small>` : ''}</h1><p class="src pgs">${I.id[0] === 'c' ? esc(I.pg) : esc(I.src)}${tags(T, I)}</p><div id="bd"></div>
  <nav class="pn">${pv ? `<a href="#/s/${t}/${pv.id}"><small>이전</small>${label(pv)} ${esc(pv.t)}</a>` : '<span></span>'}${nx ? `<a href="#/s/${t}/${nx.id}"><small>다음</small>${label(nx)} ${esc(nx.t)}</a>` : `<a href="#/s/${t}"><small>끝</small>${code(t)} 목록으로</a>`}</nav>`;
  draw(); centre();
}
const centre = () => { const a = $('.strip [aria-current]'), n = a?.parentNode; if (n) n.scrollLeft = a.offsetLeft - n.offsetLeft - n.clientWidth / 2 + a.offsetWidth / 2; };
const cur = () => { const T = S.topics[main.dataset.t]; return [T, T.items.find((i) => i.id === main.dataset.i)]; };
function draw() { const [T, I] = cur(); $('#bd').innerHTML = I.id[0] === 'c' ? recall(I) + core(I) + more(I) + prob(I.p, '연습') + done(T, I) : prob(I, label(I)) + done(T, I); }
const recall = (I) => `<section class="card"><h2>떠올리기</h2><p class="cap">종이에 적거나 소리 내어 말한 뒤 연다.</p><ol class="ask">${I.q.map((q) => `<li>${inl(q)}</li>`).join('')}</ol>${U.open ? '' : '<div class="row"><button type="button" class="btn pri" data-x="open">열어서 비교</button><button type="button" class="btn" data-x="stuck">떠오르지 않음</button></div>'}</section>`;
/** 식의 표시: 1 공식집에 있음, 0 외워야 함, 2 외우지 않고 앞의 식에서 끌어내어 씀 */
const KEEP = ['외워야 함', '공식집에 있음', '유도해서 씀'];
const JR = [['ok', '모두 떠올림'], ['part', '일부 빠짐'], ['stuck', '떠오르지 않음']];
const core = (I) => (!U.open ? '' : `<section class="card" id="core"><h2>핵심</h2>${I.f.length ? '<div class="fs">' : ''}${I.f.map(([n, f, c, b]) => `<div><h3>${inl(n)}</h3><em class="tag">${KEEP[b]}</em><div class="eq">${tex(f, true)}</div>${c ? `<p>${inl(c)}</p>` : ''}</div>`).join('')}${I.f.length ? '</div>' : ''}${I.core ? `<div class="md">${md(I.core)}</div>` : ''}${I.mis.length ? `<div class="mis"><h3>자주 하는 착각</h3><ul>${I.mis.map((m) => `<li>${inl(m)}</li>`).join('')}</ul></div>` : ''}<div class="judge"><b>보지 않고 떠올린 내용과 같은가?</b><div class="row">${JR.map(([k, n]) => `<button type="button" class="btn" data-x="jr" data-k="${k}" aria-pressed="${U.r === k}">${n}</button>`).join('')}</div>${U.r ? `<p class="vd ${U.r === 'ok' ? 'ok' : 'st0'}">${U.r === 'ok' ? '아래 연습 문제로 확인한다.' : '복습에 넣었다. 아래의 자세한 설명에서 빠진 부분을 찾는다.'}</p>` : ''}</div></section>`);
const steps = (I) => `<ol class="der">${I.der.slice(0, U.d).map(([e, r]) => `<li>${e ? `<div class="eq">${tex(e, true)}</div>` : ''}<p>${inl(r)}</p></li>`).join('')}</ol>${U.d < I.der.length ? `<div class="row"><button type="button" class="btn pri" data-x="der">${U.d ? '다음 줄' : '첫 줄 보기'}</button><button type="button" class="btn" data-x="ders">모두 펼치기</button><span class="cap">다음 줄을 먼저 떠올려 본다. ${U.d}/${I.der.length}</span></div>` : ''}`;
const more = (I) => `<details class="card more"${U.more ? ' open' : ''}><summary>자세한 설명 <small>필요성, 직관, 유도, 예, 한계</small></summary><section><h3>왜 필요한가</h3><div class="md">${md(I.why)}</div></section><section><h3>직관</h3><div class="md">${md(I.see)}</div>${I.fig ? fig(I.fig) : ''}</section><section id="der"><h3>유도</h3>${I.dn ? `<div class="md">${md(I.dn)}</div>` : ''}${steps(I)}</section><section><h3>예</h3><div class="md">${md(I.ex)}</div></section><section><h3>성립하지 않는 경우</h3><div class="md">${md(I.lim)}</div></section></details>`;
function prob(p, name) {
  const L = p.s.slice(0, U.st), left = p.s.length - U.st;
  return `<section class="card prob" id="prob"><h2>${name}${p.lv ? ` <small>${esc(p.lv)}</small>` : ''}</h2>${name === '연습' ? `<p class="cap">${esc(p.src)}</p>` : ''}<div class="md">${md(p.ko)}</div>${p.fig ? fig(p.fig) : ''}${U.h ? `<ol class="hints">${p.h.slice(0, U.h).map((h) => `<li>${inl(h)}</li>`).join('')}</ol>` : ''}
  ${!U.ans ? `<div class="row"><button type="button" class="btn pri" data-x="ans">풀었다. 답 보기</button>${p.h.length > U.h ? `<button type="button" class="btn" data-x="hint">힌트 ${U.h + 1}/${p.h.length}</button>` : ''}<button type="button" class="btn" data-x="pstuck">막힘</button></div>`
    : `<div class="sol">${U.q === 'stuck' && left ? '' : `<p class="ans"><span>답</span><b>${inl(p.ans)}</b></p>`}<ol class="st">${L.map((x) => `<li><div>${md(x)}</div></li>`).join('')}</ol>${p.sf && left <= 0 ? fig(p.sf) : ''}${left > 0 ? '<div class="row"><button type="button" class="btn pri" data-x="step">풀이 다음 단계</button><button type="button" class="btn" data-x="steps">모두 펼치기</button></div>' : ''}
    ${U.q === 'stuck' ? '' : `<div class="judge"><b>내 답과 풀이가 맞았는가?</b><div class="row"><button type="button" class="btn" data-x="jq" data-k="ok" aria-pressed="${U.q === 'ok'}">맞음</button><button type="button" class="btn" data-x="jq" data-k="no" aria-pressed="${U.q === 'no'}">틀림</button></div></div>`}
    ${U.q === 'no' || U.q === 'stuck' ? `<div><b>${U.q === 'no' ? '틀린' : '막힌'} 까닭은?</b><div class="row">${WHY.map((w) => `<button type="button" class="btn" data-x="why" data-k="${w}" aria-expanded="${U.w === w}">${w}</button>`).join('')}</div>${U.w ? `<p class="vd st0">${{ 개념: '핵심과 자세한 설명을 다시 본다. 며칠 뒤 복습에 나온다.', '방법 선택': '풀이의 첫 단계에서 무엇을 보고 이 방법을 골랐는지 확인한다.', 계산: '방법은 맞았다. 아래의 같은 유형을 종이로 더 푼다.' }[U.w]}</p>` : ''}</div>` : ''}${p.more ? `<p class="cap">같은 유형 더 풀기: ${esc(p.more)}</p>` : ''}</div>`}</section>`;
}
const done = (T, I) => `<section class="card fin"><h2>회독</h2><p class="cap">${I.id[0] === 'c' ? '보지 않고 떠올렸고 연습도 맞았을 때만' : '힌트 없이 맞았을 때만'} 체크한다.${inReview(P(T.id, I.id)) ? ` ${when(P(T.id, I.id).due)}에 복습으로 나온다.` : ''}</p>${boxes(T.id, I)}${I.ref && U.ans ? `<p class="go">${I.ref.map((r) => { const [a, b] = r.includes('/') ? r.split('/') : [T.id, r], R = S.topics[a]?.items.find((i) => i.id === b); return R ? `<a class="btn" href="#/s/${a}/${b}">쓰는 개념: ${esc(R.t)}</a>` : ''; }).join('')}</p>` : ''}</section>`;
function mark(ok, extra) { const [T, I] = cur(); setProg(key(T.id, I.id), { ...review(P(T.id, I.id), ok, day()), ...extra }); const y = scrollY; draw(); $('.strip').outerHTML = strip(T, I.id); centre(); chrome('-'); scrollTo(0, y); }

/* ---------- 복습 ---------- */
function reviewPage() {
  chrome('review'); main.className = 'narrow wide'; const R = all().filter((r) => inReview(r.p)).sort((a, b) => (a.p.due || '').localeCompare(b.p.due || '') || b.p.wrong - a.p.wrong), D = R.filter((r) => isDue(r.p, day())), L = R.filter((r) => !isDue(r.p, day()));
  const row = ({ T, i, p }) => `<li><a href="#/s/${T.id}/${i.id}?r=1"><b>${code(T.id)}</b><span>${label(i)} ${esc(i.t)}<small class="pg">${page(i)}</small></span><small>막히거나 틀림 ${p.wrong}번, 이어서 성공 ${(p.box || 1) - 1}/3${isDue(p, day()) ? '' : `, ${when(p.due)}에`}</small></a></li>`;
  const W = WHY.map((w) => [w, all().reduce((a, r) => a + (r.p.c?.[w] || 0), 0) + past().filter((r) => r.w === w).length]), mx = Math.max(...W.map((w) => w[1]));
  main.innerHTML = `<h1>복습</h1><p class="lead">떠올리지 못했거나 틀린 것이 모인다. 1일, 3일, 7일 간격으로 다시 나오고 세 번 이어서 성공하면 빠진다.</p>${R.length ? `<section class="grp"><h2>오늘 할 것 <small>${D.length}개</small></h2>${D.length ? `<ul class="list rv">${D.map(row).join('')}</ul>` : '<p class="empty">오늘 다시 볼 것은 없다.</p>'}</section>${L.length ? `<section class="grp"><h2>다음에 할 것 <small>${L.length}개</small></h2><ul class="list rv">${L.map(row).join('')}</ul></section>` : ''}` : '<p class="empty">아직 막히거나 틀린 것이 없다.</p>'}${mx ? `<section class="grp"><h2>틀린 까닭</h2><ul class="tal">${W.map(([w, n]) => `<li><span>${w}</span><i style="--v:${pct(n, mx)}%"></i><b>${n}번</b></li>`).join('')}</ul></section>` : ''}`;
}

/* ---------- 기출 기록 ---------- */
function pastPage() {
  chrome('past'); main.className = 'narrow wide'; const R = past(), last = R[0] || {}, by = {}; for (const r of R) (by[r.s + '/' + (r.c || '')] ||= []).push(r); const top = Object.entries(by).sort((a, b) => b[1].length - a[1].length).slice(0, 10);
  const nm = (s, c) => { const i = S.topics[s]?.items.find((x) => x.id === c); return `${code(s)} ${i ? i.t : NAME[s]}`; };
  main.innerHTML = `<h1>기출 기록</h1><p class="lead">종이로 푼 기출에서 막힌 문제의 번호와 개념만 적는다. 그 개념은 복습에 들어간다.</p><form id="pf" class="card past"><label class="fld"><span>시험</span><input name="y" required maxlength="40" placeholder="예: 2024년 5월 TZ1" value="${esc(last.y || '')}"></label><label class="fld"><span>시험지</span><select name="p">${['Paper 1', 'Paper 2'].map((p) => `<option${last.p === p ? ' selected' : ''}>${p}</option>`).join('')}</select></label><label class="fld"><span>문제 번호</span><input name="n" required maxlength="12" placeholder="예: 7b" autocapitalize="none"></label>
  <label class="fld all"><span>막힌 절</span><select name="s" required><option value="">고르기</option>${BOOKS.map((b) => b.ch.map((c) => `<optgroup label="${b.k} ${c.ch}장 ${c.n}">${c.t.map((s) => `<option value="${s.id}">${b.k} ${s.c} ${s.n}</option>`).join('')}</optgroup>`).join('')).join('')}</select></label><label class="fld all" id="pc" hidden><span>막힌 개념</span><select name="c"></select></label><label class="fld"><span>까닭</span><select name="w">${WHY.map((w) => `<option>${w}</option>`).join('')}</select></label><label class="fld all"><span>메모(안 적어도 된다)</span><input name="memo" maxlength="200"></label><div class="all"><button class="btn pri">기록하기</button></div></form>
  ${R.length ? `<section class="grp"><h2>자주 막힌 곳</h2><ul class="tal">${top.map(([k, L]) => { const [s, c] = k.split('/'); return `<li><span>${S.topics[s] ? `<a href="#/s/${s}${c ? '/' + c : ''}">${esc(nm(s, c))}</a>` : esc(nm(s, c))}</span><i style="--v:${pct(L.length, top[0][1].length)}%"></i><b>${L.length}번</b></li>`; }).join('')}</ul></section><section class="grp"><h2>기록 <small>${R.length}개</small></h2><ul class="rec">${R.map((r) => `<li><div><b>${esc(r.y)} ${esc(r.p)} ${esc(r.n)}번</b><small>${esc(nm(r.s, r.c))}, ${r.w}${r.memo ? `. ${esc(r.memo)}` : ''}</small></div><button type="button" class="btn" data-x="pdel" data-k="${esc(r.k)}">지우기</button></li>`).join('')}</ul></section>` : '<p class="empty">아직 기록이 없다.</p>'}`;
  const f = $('#pf'); f.s.onchange = () => { const T = S.topics[f.s.value]; $('#pc').hidden = !T; f.c.innerHTML = T ? T.items.filter((i) => i.id[0] === 'c').map((i) => `<option value="${i.id}">${esc(i.t)}</option>`).join('') : ''; };
  f.onsubmit = (e) => { e.preventDefault(); const v = Object.fromEntries(new FormData(f)), T = S.topics[v.s]; v.y = v.y.trim(); v.n = v.n.trim().replace(/번$/, ''); if (!v.y || !v.n) return; if (!T) v.c = ''; if (T && v.c) setProg(key(v.s, v.c), review(P(v.s, v.c), false, day())); setProg('past/' + Date.now().toString(36), { ...v, d: day() }); pastPage(); toast(T ? '기록했다. 이 개념이 복습에 들어갔다.' : '기록했다. 이 절은 아직 없어 기록만 남는다.'); };
}

/* ---------- 공식, 설정 ---------- */
function formulas() {
  chrome('formulas'); main.className = 'narrow wide'; main.innerHTML = `<h1>공식 모음</h1><label class="chk"><input type="checkbox" id="hf"> 식 가리기 (눌러서 확인)</label> <label class="chk"><input type="checkbox" id="nf"> 외워야 하는 것만</label><div id="ft"></div>`;
  const d = () => { const h = $('#hf').checked, n = $('#nf').checked; $('#ft').innerHTML = inOrder(S.topics).map((T) => { const L = T.items.flatMap((i) => (i.f || []).filter((f) => !n || f[3] === 0).map((f) => [i, f])); return L.length ? `<section class="grp"><h2>${code(T.id)} ${T.t}</h2><div class="fl${h ? ' hide' : ''}">${L.map(([i, [a, f, c, b]]) => `<div><h3><a href="#/s/${T.id}/${i.id}">${inl(a)}</a></h3><button type="button" class="fx" ${h ? 'aria-label="식 보기"' : 'tabindex="-1"'}>${tex(f, true)}</button><p>${inl(c || '')}</p><small>${page(i)}, ${KEEP[b]}</small></div>`).join('')}</div></section>` : ''; }).join(''); }; $('#hf').onchange = $('#nf').onchange = d; d();
}
const theme = () => document.documentElement.dataset.set || 'auto';
function settings() {
  chrome('settings'); main.className = 'narrow'; const ios = /iP(hone|ad)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), app = matchMedia('(display-mode: standalone)').matches;
  main.innerHTML = `<h1>설정</h1><section class="grp"><h2>화면 모드</h2><div class="seg" role="group" aria-label="화면 모드">${[['auto', '기기 설정'], ['light', '라이트'], ['dark', '다크']].map(([k, n]) => `<button type="button" data-th="${k}" aria-pressed="${theme() === k}">${n}</button>`).join('')}</div></section>
  <section class="grp"><h2>오프라인</h2><p>받은 자료는 기기에 남아 인터넷 없이도 열린다. 기록은 연결되면 계정에 저장된다.</p><button type="button" class="btn mt0" data-x="reload">자료 다시 받기</button></section>
  <section class="grp"><h2>설치</h2>${app ? '<p>이미 설치한 앱으로 열었다.</p>' : installer ? '<button type="button" class="btn pri" data-x="install">이 기기에 설치</button>' : `<p>${ios ? '사파리의 공유 단추에서 ‘홈 화면에 추가’를 고른다.' : '브라우저 메뉴에서 ‘앱 설치’ 또는 ‘홈 화면에 추가’를 고른다.'}</p>`}</section>
  <section class="grp"><h2>계정</h2><p>${esc(S.user.email || '')}</p><p class="cap">${S.syncedAt ? `마지막 저장 ${new Date(S.syncedAt).toLocaleString('ko-KR')}` : ''}${pending() ? ` 아직 저장하지 못한 기록 ${pending()}개` : ''}</p><div class="row"><button type="button" class="btn" data-x="sync">지금 저장</button><button type="button" class="btn" data-x="out">로그아웃</button></div><p class="cap">로그아웃하면 같은 브라우저의 물리 HL과 공부 데스크에서도 로그아웃된다.</p></section><p class="cap"><a href="licenses.txt">가져다 쓴 것의 이용 허락</a></p>`;
}

/* ---------- 이동과 동작 ---------- */
let prev = '';
function route(stay) {
  if (!S.user) return login(); if (!S.ready || !Object.keys(S.topics).length) { chrome('x'); return wait(); }
  const [h, qs] = (location.hash || '#/').slice(2).split('?'), [a, b, c] = h.split('/'); if (qs === 'r=1') { U = {}; history.replaceState(null, '', '#/' + h); }
  if (a === 's' && b) c ? item(b, c) : section(b); else ({ '': home, review: reviewPage, past: pastPage, formulas, settings }[a] || miss)();
  document.title = a === 's' && b ? `${code(b)} ${NAME[b] || ''} - 수학 AA HL` : '수학 AA HL'; if (!stay && prev !== h) { scrollTo(0, 0); if (prev) main.focus({ preventScroll: true }); } prev = h;
}
document.addEventListener('change', (e) => { const d = e.target.dataset?.pass; if (!d) return; const [t, id, k] = d.split('/'), p = P(t, id); setProg(key(t, id), { ...p, m: e.target.checked ? (p.m || 0) | (1 << k) : (p.m || 0) & ~(1 << k) }); if (main.className === 'con') { $('.strip').outerHTML = strip(S.topics[t], id); centre(); } else if (main.className === 'topic') { const s = stat(S.topics[t]); $$('.by dd').forEach((x, i) => (x.firstChild.textContent = s.by[i])); } });
document.addEventListener('toggle', (e) => { if (e.target.classList?.contains('more')) U.more = e.target.open; }, true);
document.addEventListener('click', async (e) => {
  const th = e.target.closest('[data-th]'); if (th) { setTheme(th.dataset.th); return settings(); }
  const fx = e.target.closest('.hide .fx'); if (fx) return fx.classList.toggle('on');
  const b = e.target.closest('[data-x]'); if (!b) return; const x = b.dataset.x, k = b.dataset.k;
  if (x === 'reload') { b.disabled = true; await loadTopics(true); toast(S.err ? '받지 못했다. 인터넷을 확인한다.' : '자료를 다시 받았다.'); b.disabled = false; return; }
  if (x === 'out') { if (pending() && !navigator.onLine) return toast(`아직 계정에 저장하지 못한 기록이 ${pending()}개 있다. 인터넷에 연결한 뒤 로그아웃한다.`); return signOut(); }
  if (x === 'sync') { await sync(); return settings(); } if (x === 'install') { installer?.prompt(); installer = null; return; }
  if (x === 'pdel') { const { k: _, ...r } = past().find((v) => v.k === k); setProg(k, { ...r, del: 1 }); pastPage(); return toast('기록을 지웠다. 복습에 들어간 개념은 그대로 남는다.'); }
  if (main.className !== 'con') return; const [T, I] = cur(), p = P(T.id, I.id), y = scrollY, re = () => { draw(); scrollTo(0, y); };
  if (x === 'open') { U.open = true; re(); $('#core').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  else if (x === 'stuck') { U.open = U.more = true; U.r = 'stuck'; mark(false, { r: 'stuck' }); }
  else if (x === 'jr') { if (U.r === k) return; U.r = k; if (k !== 'ok') U.more = true; mark(k === 'ok', { r: k }); }
  else if (x === 'der' || x === 'ders') { U.d = x === 'ders' ? I.der.length : U.d + 1; re(); $('[data-x=der]')?.focus({ preventScroll: true }); }
  else if (x === 'hint') { U.h++; re(); }
  else if (x === 'ans') { U.ans = true; U.st = (I.p || I).s.length; re(); }
  else if (x === 'pstuck') { U.ans = true; U.st = 1; U.q = 'stuck'; mark(false, { q: 'stuck' }); }
  else if (x === 'step' || x === 'steps') { U.st = x === 'steps' ? (I.p || I).s.length : U.st + 1; re(); $('[data-x=step]')?.focus({ preventScroll: true }); }
  else if (x === 'jq') { if (U.q === k) return; U.q = k; mark(k === 'ok', { q: k }); }
  else if (x === 'why') { if (U.w === k) return; const c = { ...(p.c || {}) }; if (U.w) c[U.w]--; c[k] = (c[k] || 0) + 1; U.w = k; if (k === '개념' && I.id[0] === 'c') { U.open = U.more = true; } setProg(key(T.id, I.id), { ...p, c }); re(); }
});
function setTheme(k) { const r = document.documentElement; r.dataset.set = k; localStorage.setItem('maa-theme', k); paintTheme(); }
const dark = matchMedia('(prefers-color-scheme: dark)'), paintTheme = () => { const r = document.documentElement, k = theme(); r.dataset.theme = k === 'auto' ? (dark.matches ? 'dark' : 'light') : k; $('meta[name=theme-color]').content = getComputedStyle(r).getPropertyValue('--ground').trim(); };
dark.addEventListener('change', paintTheme); paintTheme();
addEventListener('hashchange', () => route());
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installer = e; if (location.hash === '#/settings') settings(); });
on((why) => {
  if (why === 'sync') return drawSync(); if (why === 'prog') return;
  // 다른 기기의 기록이 들어왔을 때, 무언가 적는 중이거나 개념을 보는 중이면 화면을 바꾸지 않는다
  if (why === 'remote' || why === 'topics') { if (S.ready && main.childElementCount && (main.className === 'con' || document.activeElement?.matches?.('input,select'))) return drawSync(); const y = scrollY; route('stay'); return scrollTo(0, y); }
  route();
});
start();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').then((r) => r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) toast('새 버전을 받았다. 다음에 열 때 적용된다.'); }); })).catch(() => {});
