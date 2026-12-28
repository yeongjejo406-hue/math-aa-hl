import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { review, inReview, isDue, passes, merge } from '../src/core/grade.js';
import { SECS, inOrder } from '../src/topics.js';
import { inl, md, eq } from '../src/core/text.js';
import { fig } from '../src/core/fig.js';

const walk = (d) => readdirSync(d).flatMap((f) => (['node_modules', '.git', 'dist'].includes(f) ? [] : statSync(`${d}/${f}`).isDirectory() ? walk(`${d}/${f}`) : [`${d}/${f}`])), files = walk('.');
test('저장소에는 이미지, PDF, 자료 JSON이 없다', () => assert.deepEqual(files.filter((f) => /\.(webp|png|jpe?g|pdf|gif)$/i.test(f) || (/\.json$/.test(f) && !['./package.json', './package-lock.json', './src/config.json'].includes(f))), []));
test('비밀 키가 없다', () => { for (const f of files) assert.doesNotMatch(readFileSync(f, 'utf8'), /sb_secret_[A-Za-z0-9]|eyJhbGciOi[A-Za-z0-9_-]{20}/, f); });
test('절은 109개이고 이름이 겹치지 않는다', () => { assert.equal(SECS.length, 109); assert.equal(new Set(SECS.map((s) => s.id)).size, 109); });
test('자료는 교과서 순서로 늘어놓는다', () => assert.deepEqual(inOrder({ HL1A: 3, SL2A: 2, SL1A: 1 }), [1, 2, 3]));
test('막히면 다음 날부터, 세 번 이어서 성공하면 복습에서 빠진다', () => {
  let p = review({}, false, '2027-01-01'); assert.equal(p.due, '2027-01-02'); assert.ok(inReview(p)); assert.ok(!isDue(p, '2027-01-01'));
  p = review(p, true, '2027-01-02'); assert.equal(p.due, '2027-01-05'); p = review(p, true, '2027-01-05'); assert.equal(p.due, '2027-01-12'); p = review(p, true, '2027-01-12'); assert.ok(!inReview(p));
});
test('같은 날 다시 성공해도 복습 날짜를 밀지 않는다', () => { const p = review(review({}, false, '2027-01-01'), true, '2027-01-01'); assert.equal(p.due, '2027-01-02'); });
test('회독 수', () => assert.equal(passes({ m: 0b10110 }), 3));
test('기록은 나중에 고친 쪽을 따른다', () => assert.equal(merge({ a: { u: '2', v: 1 } }, { a: { u: '3', v: 2 } }).a.v, 2));
test('글은 HTML로 해석되지 않는다', () => { assert.match(inl('**굵게** <b>'), /<b>굵게<\/b> &lt;b&gt;/); assert.match(fig({ w: 1, h: 1, e: [['t', 0, 0, '<x>', '']] }), /&lt;x&gt;/); });
test('굵은 글씨 안에 식을 쓸 수 있다', () => { const h = inl('**밑이 $b$일 때** $x$'); assert.match(h, /^<b>밑이 <span class="katex">/); assert.doesNotMatch(h, /\*\*|\u0001/); });
test('목록 안의 식은 목록을 끊지 않는다', () => assert.equal((md('1. 가\n$$x=1$$\n2. 나').match(/<ol>/g) || []).length, 1));
test('화살표로 이어진 식은 화살표 앞에서 나눈다', () => { assert.equal((eq('a=1\\ \\Rightarrow\\ b=2\\ \\Rightarrow\\ c=3').match(/class="pt"/g) || []).length, 3); assert.doesNotMatch(eq('a=1'), /class="pt"/); });
test('천 단위 띄어쓰기에서 줄이 바뀌지 않는다', () => { assert.equal(inl('15 360달러, 2 000 000'), '15\u00a0360달러, 2\u00a0000\u00a0000'); assert.equal(inl('5 3000'), '5 3000'); });
