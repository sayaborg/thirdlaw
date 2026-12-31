// 自機の武器を 1 つずつ撃ち、原作の実測（romdata/leynos2/weapon_fire.json。romtools/leynos2_weapon_fire.py）と並べる：600 f の撃った回数、1 回の弾の数、始めと最後の速さ、飛んだ長さ（px）、飛んだ f。 node l2firedev.js [名前 ...]
const S = require('../../../src/sim.js'), { play, frame } = require('../../../tests/world.js'), R = require('../../../assets/original/romdata/leynos2/weapon_fire.json'), PX = S.gameUnits('l2').px;
const want = process.argv.slice(2), by = {}; for (const k of Object.keys(R)) by[R[k].name] = R[k];
const med = L => L.length ? L.slice().sort((a, b) => a - b)[L.length >> 1] : 0, col = q => [q.n, q.per, q.v0, q.v1, q.d, q.t].map(x => typeof x === 'number' ? +x.toFixed(1) : x).join(' ');
for (const name of Object.keys(S.L2WPN)) { if (want.length && !want.includes(name)) continue; const W = S.L2WPN[name], o = by[name]; if (!o || !['gun', 'ms'].includes(W.k)) { console.log(name, W.k, o ? '' : '実測なし'); continue; }
  const cell = {}; for (const [mode, hold] of [['hold', true], ['(4, 2)', false]]) {
    const gear = S.l2Start(); if (W.sub) gear[1] = name; else gear[0] = name; const w = play('l2:1', { enter: false, gear: { l2: gear } }), m = w.m, seen = new Map(), at = []; w.ghost = true; const quiet = () => { w.enemies.length = 0; w.st.allies = []; w.shots = w.shots.filter(b => b.own); }; for (let i = 0; i < 90; i++) { frame(w, {}); quiet(); }
    for (let f = 0; f < 600; f++) { const on = hold || f % 4 < 2; m.pow = m.powMax ?? m.pow; frame(w, { aimX: m.x + 100, aimY: m.y + .5, ...(W.sub ? { subs: on ? [1] : [] } : { fire: on }) }); quiet(); let nw = 0;
      for (const b of w.shots) { let t = seen.get(b); if (!t) { seen.set(b, t = { f, p: [] }); nw++; } t.p.push([(b.x) / PX, b.y / PX]); } if (nw) at.push([f, nw]); }
    const v = t => t.p.slice(1).map((q, i) => Math.hypot(q[0] - t.p[i][0], q[1] - t.p[i][1])), T = [...seen.values()].filter(t => t.f < 300 && t.p.length > 2);
    const a = o.modes[mode], F = a.first_shot.filter(q => q.speed0 != null);
    cell[mode] = [{ n: a.shots, per: med(a.per_shot), v0: med(F.map(q => q.speed0)), v1: med(F.map(q => q.speed_last)), d: med(F.map(q => q.dist)), t: med(F.map(q => q.frames)) }, { n: at.length, per: med(at.map(q => q[1])), v0: med(T.map(t => v(t)[0])), v1: med(T.map(t => v(t).at(-1))), d: med(T.map(t => Math.hypot(t.p.at(-1)[0] - t.p[0][0], t.p.at(-1)[1] - t.p[0][1]))), t: med(T.map(t => t.p.length)) }]; }
  console.log(name.padEnd(10), Object.entries(cell).map(([k, [a, b]]) => `${k}: 原 ${col(a)} ／ 開 ${col(b)}`).join(' ｜ ')); }
