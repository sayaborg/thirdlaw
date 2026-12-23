// 自動の操縦（playthrough.js）で 1 つの面を通し、自機が受けた傷を「攻撃 × 倍率」ごとに数える（設計の見直し 118）。原作の値と照らす時の入口。
//  使い方：node tools/hurt_table.js 面 [f]   例：node tools/hurt_table.js l2:6 36000
//  列：受けた傷の合計（耐久 何本分か）・回数・始めと終わりの f・1 回の傷（面の作品の単位）・傷を入れた所（関数@ファイル:行）
//  弾の行の番号 rec などの細かい中身は出さない。「傷を入れた所」が struck の行は弾・爆発で、1 回の傷の値から弾の表（L2B など）の行が分かる
const path = require('path'), W = require('../tests/world.js'), frame = W.frame, [, , id, len] = process.argv, K = new Map();
let n = 0;
const from = () => new Error().stack.split('\n').slice(3).map(l => /at (?:Object\.)?(\S+)? ?\(?.*?([\w]+\.js:\d+)/.exec(l)).filter(q => q && !/^(hurt|loseJ)$/.test(q[1])).slice(0, 3).map(q => (q[1] || '') + '@' + q[2]).join(' < ');
const watch = w => { let sum = w.hurtSum || 0; const seen = { get: () => sum, set: v => { const d = v - sum; sum = v; if (!(d > 0)) return;
  const k = (Math.round(d / w.dmgJ * 100) / 100) + '  ' + from(), q = K.get(k) || { full: 0, c: 0, a: n }; q.full += d / w.m.hpMax; q.c++; q.b = n; K.set(k, q); } }; Object.defineProperty(w, 'hurtSum', seen); };
const known = new WeakSet();
W.frame = (w, o) => { if (!known.has(w)) { known.add(w); watch(w); } n++; return frame(w, o); };
process.argv = [process.argv[0], path.join(__dirname, 'playthrough.js'), id, len || '36000'];
process.on('exit', () => { for (const [k, q] of [...K].sort((a, b) => b[1].full - a[1].full).slice(0, 12)) console.log('  ', q.full.toFixed(2), '本分', q.c, '回', q.a + '〜' + q.b, k); });
require('./playthrough.js');
