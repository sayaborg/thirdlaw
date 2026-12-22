// 試作：台本でも試験でも一度も働かなかった傷の行 7 つを、自機を当たる所へ置いて働かせる（検証 383 章）。使い方：node romtools/scratch/verify/hurtrest_proto.js
const A = require('../../../src/sim.js'), { play, frame, put } = require('../../../tests/world.js');
function run(n, id, N, at, prep) { const w = play(id, { enter: false }), PX = A.gameUnits(id.split(':')[0]).px, s = w.st, m = w.m, T = {}; let hits = 0, first = -1, vx = {}, vy = {}, on = 0;
  if (prep) prep(w, s, PX); for (let f = 0; f < N; f++) { m.hp = m.hpMax; w.hurtF = null; s.lost = null; const p = at(w, s, PX, f); if (!p) { w.ghost = true; } else { w.ghost = false; on++; put(w, p[0], p[1]); } m.vx = m.vy = m.om = m.th = 0; w.shots = w.shots.filter(q => q.own); const h = w.hurtSum; frame(w, {});
    const d = Math.round((w.hurtSum - h) / w.dmgJ * 100) / 100; if (p && d > 0) { hits++; if (first < 0) first = f; T[d] = (T[d] || 0) + 1; const V = 60 * PX, k = (m.vx / V).toFixed(1); vx[k] = (vx[k] || 0) + 1; } }
  console.log(n, id, '重ねた f', on, '傷の f', hits, '傷', JSON.stringify(T), '最初', first, 'そのあとの横の速さ px/f', JSON.stringify(Object.fromEntries(Object.entries(vx).slice(0, 5)))); }
// 場面 7 の穴は、カメラが下へ付いて行くまで画面の外の失敗が先に出るので、500 から下げていく
const go = (w, x, y, PX) => { const m = w.m, c = (v, a) => Math.max(-a, Math.min(a, v)); put(w, m.x + c(x - m.x, 4 * PX), m.y + c(y - m.y, 4 * PX)); return Math.abs(x - m.x) < 8 * PX && Math.abs(y - m.y) < 8 * PX; };
const seek = (pick, dx = 0, dy = 0) => (w, s, PX, f) => { const e = pick(w, s); if (!e) { w.ghost = true; put(w, w.m.x + 3 * PX, w.m.y); return null; } return go(w, e.x + dx * PX, e.y + dy * PX, PX) ? [e.x + dx * PX, e.y + dy * PX] : null; };
run('レイノス 8c 障壁（障壁の方を自機の所へ置く）', 'l:8c', 300, (w, s, PX) => { const e = w.enemies.find(e => e.type === 'lyp_barrier'); if (!e) return null; e.x = w.m.x; e.y = w.m.y; return [w.m.x, w.m.y]; });
run('レイノス 6c 番人の打撃', 'l:6c', 3000, seek((w, s) => s.mech && s.mech.hp > 0 && s.mech, 20, 0));
run('レイノス 3 燃える所', 'l:3', 9000, (w, s, PX) => s.lineY == null ? null : [s.X(200), s.Y(s.lineY + 30)]); run('レイノス 3 燃える所 奥', 'l:3', 9000, (w, s, PX) => s.lineY == null ? null : [s.X(200), s.Y(s.lineY + 90)]);
run('ヴァルケン 場面4 噴射', 'v:4', 600, (w, s, PX) => { const e = s.eng[3], c = e.q.col; return [s.X((c[0] + c[2]) / 2), s.Y(e.q.top - 40)]; });
run('ヴァルケン 場面7 穴', 'v:7', 60, (w, s, PX, f) => [s.X(5600), s.Y(500 + 4 * f)]);
// 場面 16 の大型は、ふつうに進むと出ない（s16big_proto.js）ので、tests/valken_s16.js と同じく配置を足して出す
run('ヴァルケン 場面16 光線', 'v:16', 6000, (w, s, PX, f) => { if (f === 30) s.todo.push({ k: 0x7E, x: s.camL + 290, y: s.camT + 100 }); const e = w.enemies.find(e => e.type === 'v16big'); if (!e) { put(w, w.m.x + 3 * PX, s.Y(s.camT + 110)); return null; } const i = f >> 7; return [e.x + (e.bs || -1) * [60, 90, 40, 120][i & 3] * PX, e.y + [20, 4, -4, -30][i >> 2 & 3] * PX]; });
run('ヴァルケン 場面17 部品の突き', 'v:17', 3000, (w, s, PX) => { const e = s.parts.find(e => e.ram); return e.ph === 2 ? [e.x, e.y] : null; });
