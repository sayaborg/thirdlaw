// 試作：立った所から、操作 1 つだけ（と、撃つを足した組）を 240 f 押し続け、体が動くかを見る（検証 620 章。実機は onehold.py）。武器は一式の全部で見る。使い方：node onehold_proto.js 面
const A = require('../../../src/sim.js'), { play, frame, put } = require('../../../tests/world.js'), id = process.argv[2];
const K = [['何も押さない', {}], ['しゃがむ', { crouch: true }], ['下', { my: -1 }], ['上', { my: 1 }], ['ダッシュ', { dash: true }], ['盾', { shield: true }]];
const go = (nm, k, fire, cur, ang = 0) => { const w = play(id, { enter: false }), s = w.st, m = w.m; if (cur) m.wv && (m.wv.cur = cur); const step = i => { for (const e of w.enemies) if (!e.ally) e.hp = 0; m.hp = m.hpMax; m.wv && m.wv.ammo && process.env.INF; frame(w, { aimX: m.x + 30 * Math.cos(ang), aimY: m.y + 30 * Math.sin(ang), ...i }); };
  for (let f = 0; f < 120; f++) step({}); const a = [s.mx(m.x), s.my(m.y)], T = []; let th = 0; for (let f = 0; f < 300; f++) { step(f < 240 ? { ...k, fire, firePressed: fire && f === 0, cannon: false } : {}); T.push(s.mx(m.x) - a[0]); th = Math.max(th, Math.abs(m.th) * 57.3); }
  console.log(id, nm + (fire ? '＋撃つ' : ''), cur ? '武器 ' + cur : '', '横', [9, 29, 59, 119, 239, 299].map(f => T[f].toFixed(1)).join(' '), '縦', (s.my(m.y) - a[1]).toFixed(1), '傾きの最大', th.toFixed(0), m.down ? '倒れた' : ''); };
for (const [n, k] of K) { go(n, k, false); go(n, k, true); }
if (process.argv[3]) for (const c of process.argv[3].split(',')) for (const [n, a] of [['', 0], ['斜め上', 0.78], ['斜め下', -0.6]]) go('角 ' + n, {}, true, isNaN(c) ? c : +c, a);
