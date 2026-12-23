// ヴァルケン場面 10 の触れる物（設計の見直し 68）：走ってくる腕（種類 5C。$82:CC84）と長い敵（種類 58。$82:CA2A。検証 342.2）
//  傷・押す速さが原作の値になり、自機の位置が数のままであること（見直し 54〜67 は、腕に触れると NaN になっていた）
const S = require('../src/sim.js'), VS = require('../src/vscene.js'), { play, frame } = require('./world.js'), PX = S.gameUnits('v').px, VPF = S.gameUnits('v').vpf;
let ok = 1; const say = (good, t) => { ok &= good; console.log((good ? 'ok  ' : 'NG  ') + t); };
const at = (w, x, y) => { const m = w.m, dx = x - m.x, dy = y - m.y; m.x = x; m.y = y; m.vx = m.vy = m.om = 0; for (const f of m.feet) { f.x += dx; f.y += dy; f.st = 'AIR'; } };
const go = w => { const m = w.m, hp = S.hpN(w); frame(w, { mx: 0, aimX: m.x + 10, aimY: m.y }); return hp - S.hpN(w); };
const only = (w, e) => { const s = w.st; s.todo.forEach(o => { o.done = 1; }); s.act = [e]; w.enemies = [e]; };
{ const w = play('v:10', { enter: false }), s = w.st, e = { type: 'v10run', k: 0x5C, x: s.X(2264), y: s.Y(432), hp: 1, hp0: 1, go: 1, v: 2, n: 96, t: 0, inv: 1, hb: S.pxBoxes([1, 1], PX) }; go(w); only(w, e);
  at(w, e.x + 320 * PX, e.y - 56 * PX); VS.view(w); let hit = 0, v = 0; for (let i = 0; i < 60 && !hit; i++) { hit = go(w); v = w.m.vx / VPF; }
  say(hit === 24 && v > 3 && v < 5 && Number.isFinite(w.m.x), '走ってくる腕：触れた f の傷 ' + hit + '（原作 24）、横の速さ ' + v.toFixed(2) + ' px／f（原作 4）'); }
{ const w = play('v:10', { enter: false }), s = w.st; go(w); const e = { type: 'v10worm', ext: 1, k: 0x58, x: w.m.x, y: w.m.y, hp: 1600, hp0: 1600, ang: 0, hole: 2, trail: [], life: 0, t: 0, hb: S.pxBoxes([1, 1], PX) }; only(w, e); s.worm = e;
  const hits = [], push = []; for (let i = 0; i < 60; i++) { at(w, e.x + 6 * PX, e.y); const d = go(w), v = Math.hypot(w.m.vx, w.m.vy) / VPF; if (d) hits.push([i, Math.round(d)]); if (v > 0.5) push.push([i, v]); }
  const gap = q => [...new Set(q.slice(1).map((p, k) => p[0] - q[k][0]))].join('・');
  say(gap(push) === '8' && push.every(q => Math.abs(q[1] - 1.5) < 0.1) && hits.length === 2 && hits.every(q => q[1] === 16) && gap(hits) === '32', '長い敵：押す間 ' + gap(push) + ' f（原作 8）、押された速さ ' + Math.max(...push.map(q => q[1])).toFixed(2) + ' px／f（原作 1.5）、傷 ' + hits.map(q => q[1]).join('・') + '（原作 16）、間 ' + gap(hits) + ' f（傷のあとの無敵 24 f のあとの、次の 8 の倍数）'); }
console.log(ok ? 'ok' : 'NG'); process.exit(ok ? 0 : 1);
