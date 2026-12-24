// レイノスの面の始め：1 面目に降ってくるミサイル（原作の係 $62BA・降る物 $6368）と、始めにいる味方（1 面 $ABE6、2・6a $AD0E、7a・8a $ACF0）。試作 640。node tests/ly_open.js
const { play, frame } = require('./world.js'), S = require('../src/sim.js'), { px: PX, vpf: V } = S.gameUnits('l');
let bad = 0; const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) bad++; };
{ const w = play('l:1'), s = w.st, seen = new Map(), end = []; w.ghost = 1;
  for (let f = 0; f < 760; f++) { const was = w.loose.filter(o => o.pic === 'lmeteor'), n = w.blasts.length; frame(w, {});
    for (const o of w.loose) if (o.pic === 'lmeteor' && !seen.has(o)) seen.set(o, [s.f, s.mx(o.x) - s.camL, o.vx / V, o.vy / V]);
    for (const o of was) if (!w.loose.includes(o)) end.push([w.blasts.some(b => Math.hypot(b.x - o.x, b.y - o.y) < 12 * PX), s.my(o.y) - s.camT]); }
  const D = [...seen.values()]; say(D.length >= 16 && D.length <= 19 && D.every(q => q[0] >= 304 && q[0] <= 592 && q[0] % 16 === 0 && q[1] >= 124 && q[1] <= 368 && Math.abs(q[2] + 3.5) < 0.01), '数え 304〜592 の 16 f ごとに 19 個まで（横 368 より右に出た物は、範囲の外ですぐ消える。$BBC4。プ）、画面の横 128〜368 から左へ 3.5 px／f：' + D.length + ' 個、' + D[0][0] + '〜' + D[D.length - 1][0]);
  say(end.length === D.length && end.filter(q => q[0]).length >= end.length - 2, '地形に当たって爆発：' + end.filter(q => q[0]).length + '／' + end.length + '（残りは画面の左の外へ出た）'); }
{ const w = play('l:1'), s = w.st; for (let f = 0; f < 60; f++) frame(w, {}); const hp = w.m.hp, x = w.m.x; w.loose.push({ pic: 'lmeteor', fr: 0, face: -1, th: 0, hb: S.pxBoxes([8, 8], 1), x, y: w.m.y + 4 * PX, vx: 0, vy: -V, lo: 0, fly: [0, 0], burst: 'ly1' }); for (let f = 0; f < 60; f++) frame(w, {}); say(w.m.hp < hp, '爆発は、そばの自機を傷つける：耐久 ' + (hp / w.dmgJ).toFixed(1) + ' → ' + (w.m.hp / w.dmgJ).toFixed(1)); }
{ const at = { 'l:1': [48, 224, 256, 336], 'l:2': [128, 192, 256], 'l:6a': [128, 192, 256], 'l:7a': [112, 112, 208], 'l:8a': [112, 112, 208] };
  for (const id in at) { const w = play(id, { enter: false }), s = w.st; frame(w, {}); const X = w.enemies.filter(e => e.ally && e.pset && !e.fix).map(e => Math.round(s.mx(e.x) - s.camL)).sort((a, b) => a - b);
    say(X.length === at[id].length && X.every((x, i) => Math.abs(x - at[id][i]) <= 2), id + ' の始めにいる味方：画面の横 ' + X.join('・')); } }
process.exit(bad ? 1 : 0);
