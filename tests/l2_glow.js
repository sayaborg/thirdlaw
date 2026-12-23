// レイノス2 の銃口の光（試作 538）：撃った f に始めのコマ、次を撃つまで 1 f ずつ進む。光の絵のある武器は、弾を撃つ銃だけ（誘導弾・レーザー・拳には無い）
const S = require('../src/sim.js'), { play, GM } = require('./world.js'); let ok = 1; const say = (good, t) => { ok &= good; console.log(t + (good ? '' : '　NG')); };
if (!require('../src/data.js').VSCENES) process.exit(0);
const L = S.L2WPN, K = S.KITS.l2, go = (w, inp) => { for (let k = 0; k < 4; k++) GM.tick(w, inp); };
const bad = [], n = { lit: 0, dark: 0 };
for (const nm in L) { const w = play('l2:1', { enter: false }), m = w.m, a = m.wv = S.l2Arms([nm]); w.ghost = 1; let at = -1, f = 0;
  if (K.glow(a, S.clockOf(w))) bad.push(nm + '（撃つ前）');
  for (; f < 40 && at < 0; f++) { w.enemies.length = 0; go(w, { fire: true, aimX: m.x + 50, aimY: m.y }); if (a.ws[nm].shotF != null) at = f; }
  const g = K.glow(a, S.clockOf(w)); n[L[nm].lit ? 'lit' : 'dark']++;
  if (!L[nm].lit) { if (g) bad.push(nm + '（光らないはず）'); continue; }
  if (!g || g[0] !== L[nm].lit || g[1] > 1) { bad.push(nm + ' ' + g); continue; }
  w.enemies.length = 0; go(w, {}); const h = K.glow(a, S.clockOf(w)); if (!(h[1] > g[1]) || L[nm].k !== 'gun') bad.push(nm + ' 進まない ' + g + '→' + h); }
say(!bad.length, '銃口の光のある武器 ' + n.lit + '、無い武器 ' + n.dark + (bad.length ? '。違い：' + bad.join('、') : ''));
process.exit(ok ? 0 : 1);
