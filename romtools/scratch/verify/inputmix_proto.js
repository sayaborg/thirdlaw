// 試作：inputmix.py と同じ重ね押しを、画面の入力の欄（inp）で動かす（検証 424 章）。使い方：node romtools/scratch/verify/inputmix_proto.js [v|l|l2 …]
const { play, GM } = require('../../../tests/world.js');
const PSET = { v: ['valken', 'v:0'], l: ['leynos', 'l:1'], l2: ['l2', 'l2:1'] }, air = m => m.feet.every(f => f.st === 'AIR');
function run(g, ev, N) { const w = play('t:flat', { mech: g }), m = w.m, G = [], S = [], V = []; w.ghost = true; let land = null, was = false, top = 0, pj = false, shots = 0;
  for (let i = 0; i < 240; i++) GM.tick(w, {});
  const ids = new Set(w.shots), y0 = m.y; let up = false, jumps = [], sh = [];
  for (let f = 0; f < N; f++) { const on = n => ev.some(([a, z, b]) => b === n && a <= f && f < z), jump = on('跳');
    for (let k = 0; k < 4; k++) { GM.tick(w, { mx: on('右') ? 1 : 0, dash: on('走'), jump, jumpPressed: jump && !pj && k === 0, crouch: on('下'), fire: on('撃'), shield: on('盾') }); for (const s of w.shots) if (s.own && !ids.has(s)) { ids.add(s); if (S[S.length - 1] !== f) S.push(f); } }
    pj = jump; const a = air(m); if (a && !up && m.vy > 1) jumps.push(f); if (up && !a && land === null) land = f; up = a; if (m.shield) sh.push(f); V.push(+m.vx.toFixed(1)); }
  return { S, V, jumps, land, sh }; }
const T = { '撃つ': [[0, 90, '撃']], '盾＋撃つ': [[0, 90, '盾'], [20, 90, '撃']], '盾を持ったまま撃ち、盾を離す': [[0, 40, '盾'], [20, 90, '撃']], '撃つ→盾も': [[0, 90, '撃'], [30, 90, '盾']], '歩く＋盾': [[0, 90, '右'], [30, 90, '盾']], '走る＋撃つ': [[0, 90, '右'], [10, 90, '走'], [10, 90, '撃']], '盾＋跳ぶ': [[0, 90, '盾'], [20, 40, '跳']], '下＋跳ぶ': [[0, 90, '下'], [20, 40, '跳']],
  '跳ぶ押しっぱなし': [[0, 420, '跳']], '着く前に跳ぶを 3 f': 'pre', '着いて 3 f 後に跳ぶを 3 f': 'post', '宙で走る': [[0, 200, '右'], [0, 8, '跳'], [20, 200, '走']], '宙で盾＋撃つ': [[0, 8, '跳'], [20, 90, '盾'], [25, 90, '撃']] };
for (const g of process.argv.length > 2 ? process.argv.slice(2) : ['v', 'l', 'l2']) for (let [n, ev] of Object.entries(T)) { let N = 90, note = '';
  if (typeof ev === 'string') { const t = run(g, [[0, 8, '跳']], 300).land, a = ev === 'pre' ? t - 5 : t + 3; note = '着く f ' + t; ev = [[0, 8, '跳'], [a, a + 3, '跳']]; N = 330; }
  N = Math.max(N, ...ev.map(q => q[1])); const r = run(g, ev, N); console.log(g, n, note, '| 撃った f', r.S.slice(0, 12).join(','), '| 横 m/s', r.V.filter((_, i) => i % 20 === 9).slice(0, 10).join(' '), '| 浮いた f', r.jumps.join(','), '| 盾の f', r.sh.length ? r.sh[0] + '〜' + r.sh[r.sh.length - 1] : 'なし'); }
