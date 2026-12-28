// 간격 복습과 기록 합치기. 화면과 무관한 계산만 둔다. 물리 HL 앱의 같은 이름 파일에서 가져왔다.
export const GAPS = [0, 1, 3, 7, 14, 30];
export function addDays(day, n) { const d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

/** 맞히면 한 칸 위로, 틀리거나 막히면 첫 칸으로. 칸마다 1·3·7·14·30일 뒤에 다시 푼다.
 *  같은 날 다시 풀어 맞힌 것은 풀이를 본 직후일 수 있으므로 칸을 올리지 않는다. */
export function review(p, ok, day) {
  if (ok && p.last === day) return { ...p, right: (p.right || 0) + 1 };
  const box = ok ? Math.min(5, (p.box || 1) + 1) : 1;
  return { ...p, box, due: addDays(day, GAPS[box]), right: (p.right || 0) + (ok ? 1 : 0), wrong: (p.wrong || 0) + (ok ? 0 : 1), last: day };
}
/** 틀린 적이 있고 아직 세 번 이어서 맞히지 못한 문항이 복습 대상이다. */
export const inReview = (p) => !!p && (p.wrong || 0) > 0 && (p.box || 1) < 4;
export const isDue = (p, day) => inReview(p) && (p.due || day) <= day;

export const passes = (p) => { let n = 0; for (let m = p?.m || 0; m; m >>= 1) n += m & 1; return n; };

/** 두 기기의 기록을 문항마다 나중에 고친 쪽으로 합친다. */
export function merge(local, remote) {
  const out = { ...local };
  for (const [k, r] of Object.entries(remote)) if (!out[k] || (r.u || '') > (out[k].u || '')) out[k] = r;
  return out;
}
