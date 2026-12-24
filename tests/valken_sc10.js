// ヴァルケン場面 10 の触れる物（設計の見直し 68）：走ってくる腕（種類 5C。$82:CC84）と長い敵（種類 58。$82:CA2A。検証 342.2）
//  傷・押す速さが原作の値になり、自機の位置が数のままであること（見直し 54〜67 は、腕に触れると NaN になっていた）
const S = require('../src/sim.js'), VS = require('../src/vscene.js'), { play, frame, meet } = require('./world.js'), PX = S.gameUnits('v').px, VPF = S.gameUnits('v').vpf;
let ok = 1; const say = (good, t) => { ok &= good; console.log((good ? 'ok  ' : 'NG  ') + t); };
const at = (w, x, y) => { const m = w.m, dx = x - m.x, dy = y - m.y; m.x = x; m.y = y; m.vx = m.vy = m.om = 0; for (const f of m.feet) { f.x += dx; f.y += dy; f.st = 'AIR'; } };
const go = w => { const m = w.m, hp = S.hpN(w); frame(w, { mx: 0, aimX: m.x + 10, aimY: m.y }); return hp - S.hpN(w); };
const only = (w, e) => { const s = w.st; s.todo.forEach(o => { o.done = 1; }); s.act = [e]; w.enemies = [e]; };
{ const w = play('v:10', { enter: false }), s = w.st, e = { type: 'v10run', k: 0x5C, x: s.X(2264), y: s.Y(432), hp: 1, hp0: 1, go: 1, v: 2, n: 96, t: 0, hard: 1, hb: S.pxBoxes([208, 96, 0, 112], PX) }; go(w); only(w, e);
  at(w, e.x + 320 * PX, e.y - 56 * PX); VS.view(w); let hit = 0, v = 0; for (let i = 0; i < 60 && !hit; i++) { hit = go(w); v = w.m.vx / VPF; }
  say(hit === 24 && v > 3 && v < 5 && Number.isFinite(w.m.x), '走ってくる腕：触れた f の傷 ' + hit + '（原作 24）、横の速さ ' + v.toFixed(2) + ' px／f（原作 4）'); }
{ const w = play('v:10', { enter: false }), s = w.st; go(w); const e = { type: 'v10worm', ext: 1, k: 0x58, x: w.m.x, y: w.m.y, hp: 1600, hp0: 1600, ang: 0, hole: 2, trail: [], life: 0, t: 0, hb: S.pxBoxes([1, 1], PX) }; only(w, e); s.worm = e;
  const hits = [], push = []; for (let i = 0; i < 60; i++) { at(w, e.x + 6 * PX, e.y); const d = go(w), v = Math.hypot(w.m.vx, w.m.vy) / VPF; if (d) hits.push([i, Math.round(d)]); if (v > 0.5) push.push([i, v]); }
  const gap = q => [...new Set(q.slice(1).map((p, k) => p[0] - q[k][0]))].join('・');
  say(gap(push) === '8' && push.every(q => Math.abs(q[1] - 1.5) < 0.1) && hits.length === 2 && hits.every(q => q[1] === 16) && gap(hits) === '32', '長い敵：押す間 ' + gap(push) + ' f（原作 8）、押された速さ ' + Math.max(...push.map(q => q[1])).toFixed(2) + ' px／f（原作 1.5）、傷 ' + hits.map(q => q[1]).join('・') + '（原作 16）、間 ' + gap(hits) + ' f（傷のあとの無敵 24 f のあとの、次の 8 の倍数）'); }
// 長い敵を、出て LAG f で倒した時に進む数（頭と節。検証 532.2。実：20 f で 2、50 f で 6、100 f で 10）と、節の絵
for (const [lag, want] of [[20, 2], [50, 6], [100, 10]]) { const w = play('v:10', { enter: false }), s = w.st; w.ghost = 1; frame(w, {}); s.todo.forEach(o => { if (o.k !== 0x58) o.done = 1; }); w.enemies.length = 0; s.act.length = 0; const o = s.todo.find(q => q.k === 0x58 && q.sub === 2); w.drops = { rows: [[1000, 'P']], i: 0, n: 0 };
  meet(w, o); for (let f = 0; f < 300 && !s.worm; f++) { at(w, s.X(o.x + 64), s.Y(o.y - 64)); frame(w, {}); } const e = s.worm; at(w, s.X(o.x + 300), s.Y(o.y - 300)); if (!e) { say(false, '長い敵が出ない'); continue; }
  while (e.trail.length < lag + 2) frame(w, {}); // 原作の測り方では、出た f と、耐久を書きかえた次の f にも頭が進む（＋2）
  const seen = w.deco.filter(q => q.worm).length; e.hp = 0; S.felled(w, e); let f = 0; for (; f < 200 && s.worm; f++) frame(w, {});
  say(w.drops.n === want && !s.worm && s.wormDead === 1 && !w.deco.some(q => q.worm), '長い敵：出て ' + lag + ' f（節 ' + seen + '）で倒すと、数が ' + w.drops.n + ' 進む（原作 ' + want + '）、' + f + ' f で全部無くなる'); }
// 5E が出す物：(4088, 728) から右上へ 0.75 px/f。横 4544 から縦だけ止まり、4640 で消える（$82:CAEE。検証 450.1。試作 489）
{ const w = play('v:10', { enter: false }), s = w.st; w.ghost = 1; s.src5e = s.todo.find(o => o.k === 0x5E); s.t5e = 127; s.todo.forEach(o => { o.done = 1; }); let e = null, at0 = null, top = 1e9, far = 0, flat = null;
  for (let f = 0; f < 900 && !(e && e.hp <= 0); f++) { frame(w, {}); s.src5e = null; e = e || s.act.find(q => q.k === 0x5F); if (!e || e.hp <= 0) continue; at0 = at0 || [s.mx(e.x), s.my(e.y)]; far = s.mx(e.x); top = s.my(e.y); if (far >= 4544 && flat === null) flat = top; }
  const good = !!e && e.hp <= 0 && Math.abs(at0[0] - 4088) <= 1 && Math.abs(at0[1] - 728) <= 1 && Math.abs(flat - 263) <= 12 && top === flat && far > 4638 && far < 4640;
  say(good, '5E の流れる物：出る所 ' + (at0 || []).map(v => v.toFixed(1)) + '（原作 4088, 728）、横 4544 からの縦 ' + (flat || 0).toFixed(1) + '（原作 263）、消える前の横 ' + far.toFixed(1)); }
// 穴ごとの待ち（$82:C981。検証 601.2。試作 642）：置いた時 60 f。戻った穴だけ 0〜63 f のくじ。画面から離れると消えて、置き直すとまた 60。同じ所で待つと、出る穴が入れかわる
{ const w = play('v:10', { enter: false }), s = w.st; w.ghost = 1; const log = []; let was = null, first = null, near = 0; const X = 911, Y = 200;
  at(w, s.X(X - 500), s.Y(Y)); VS.cam(w, true); for (let x = X - 500; x < X; x += 2) { at(w, s.X(x), s.Y(Y)); frame(w, {}); if (s.worm) s.worm.hp = 0, s.worm.back = 1; }
  for (let f = 0; f < 12000 && log.length < 8; f++) { at(w, s.X(X), s.Y(Y)); w.m.hp = w.m.hpMax; frame(w, {}); if (s.worm && s.worm !== was) log.push(s.worm.from.o.x + ',' + s.worm.from.o.y); was = s.worm; near = Math.max(near, s.holes.length); }
  const all = s.todo.filter(o => o.k === 0x58), h = s.holes[0]; at(w, s.X(3000), s.Y(400)); VS.cam(w, true); frame(w, {}); const left = s.holes.filter(q => q.o === h.o).length;
  say(new Set(log).size > 1 && log.length === 8 && near < all.length && !left && !h.o.done, '長い敵の穴：同じ所で待つと ' + log.join(' → ') + '、置かれている穴は多くて ' + near + '（全部で ' + all.length + '）、離れると消えて置き直せる'); }
console.log(ok ? 'ok' : 'NG'); process.exit(ok ? 0 : 1);
