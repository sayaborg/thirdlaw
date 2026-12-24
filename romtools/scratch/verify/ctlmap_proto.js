// 試作：全部の面で、操作が効く f の区間を並べる（検証 557。実機は vctrl.py・lctrl.py・l2ctrl.py・clearctl.py）。何も押さない流れから S f おきに分かれ、ボタンを 1 つずつ 12 f 押し、押さない時と自機か弾が違えば「効く」とする。
//  同じ乱数・同じ流れにするため、面を毎回始めから作り直す。使い方：node ctlmap_proto.js 面,… [f 数 600] [S 40]
const { play, GM } = require('../../../tests/world.js'); const N = +(process.argv[3] || 600), S0 = +(process.argv[4] || 40), PER = Math.round(1 / 60 / GM.DT);
const B = { 右: { mx: 1 }, 左: { mx: -1 }, 上: { my: 1 }, 跳: { jump: true }, 撃: { fire: true }, 盾: { shield: true } };
const go = (id, at, inp) => { const w = play(id), m = w.m; w.ghost = 1; let n = 0; const seen = new Set(), H = []; for (let f = 0; f < at + 14; f++) { const on = inp && f >= at && f < at + 12; for (let i = 0; i < PER; i++) GM.tick(w, Object.assign({ mx: 0, aimX: m.x + 50, aimY: m.y }, on ? inp : {}, on && inp.jump ? { jumpPressed: f === at && i === 0 } : {})); for (const b of w.shots) if (b.own && !seen.has(b)) { seen.add(b); n++; } if (f === at + 13) H.push(m.x, m.y, n, m.shT || 0, m.th); } return H; };
for (const id of process.argv[2].split(',')) { const L = [];
  for (let at = 0; at < N; at += S0) { const z = go(id, at, null); L.push([at, Object.keys(B).filter(k => { const q = go(id, at, B[k]); return Math.abs(q[0] - z[0]) > 1e-6 || Math.abs(q[1] - z[1]) > 1e-6 || q[2] !== z[2] || Math.abs(q[3] - z[3]) > 1e-6; }).join('')]); }
  const o = []; for (const [f, k] of L) { if (o.length && o[o.length - 1][1] === k) continue; o.push([f, k]); } console.log(id, o.map(([f, k]) => f + '〜:' + (k || 'なし')).join(' ')); }
