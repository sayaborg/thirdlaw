// 試作：面の敵と味方の種類ごとに、出てから居なくなるまでの f（中央）と去った側・倒れた回数を、種を替えて数える。2 つの版を並べる（検証 650 章）。撃たれず、自機は動かない
// 使い方：SRC=版の置き場 node foelifeall_proto.js 面 種の数 f
const R = process.env.SRC || require('path').resolve(__dirname, '../../..'), { play, frame } = require(R + '/tests/world.js'), [, , id, Z, N] = process.argv, C = {};
for (let z = 1; z <= +Z; z++) { const w = play(id, { enter: false }), s = w.st; s.seed = z * 7919; if (s.luck) s.luck.seed = z * 7919; const B = new Map();
  for (let f = 0; f < +N; f++) { w.m.hp = w.m.hpMax; frame(w, {}); const now = new Set(w.enemies);
    for (const e of now) { if (!e.w) continue; if (!B.has(e)) B.set(e, [f, 0, 0]); const q = B.get(e); if (e.hp > 0) e.hp = Math.max(e.hp, e.hp0 || 0); q[1] = Math.round(s.mx(e.x) - s.camL); if (e.w.m.fallen && !q[3]) q[2]++; q[3] = e.w.m.fallen; }
    for (const [e, q] of B) if (!now.has(e)) { B.delete(e); const c = C[e.type + (e.ally ? '味方' : '')] || (C[e.type + (e.ally ? '味方' : '')] = { t: [], l: 0, r: 0, fall: 0 }); c.t.push(f - q[0]); q[1] < 160 ? c.l++ : c.r++; c.fall += q[2]; } } }
for (const k in C) { const c = C[k], t = c.t.sort((a, b) => a - b); console.log(id, k, '数', t.length, '中央', t[t.length >> 1], '左', c.l, '右', c.r, '転倒', c.fall); }
