// 撃たれる箱（試作 367。検証 339〜341 章）：原作の箱の行から作る箱 1 つの仕組み（sim.js の pxBoxes・enBoxes・hitEn）。node tests/boxes.js
const S = require('../src/sim.js'), VS = require('../src/vscene.js'); require('../src/l2scene.js'); const { play, frame } = require('./world.js');
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
{ const e = { type: 'x', x: 5, y: 7, hb: S.pxBoxes([[-40, 80, -112, 112], [-80, 160, -88, 48]], 1) }, h = (x, y) => (S.hitEn(e, 5 + x, 7 - y) ? 1 : 0);   // 原作の縦（下が＋）で見る
  const got = [h(0, -100), h(60, -100), h(60, -60), h(60, -20), h(0, -20), h(0, 5)].join('');
  say(got === '101010', '2 つの箱（門の行）：真ん中の上・横の上・横の中ほど・横の下・真ん中の下・足もとの下 ＝ ' + got + '（原作 101010）'); }
{ const e = { type: 'x', x: 0, y: 0, mirB: 1, face: 1, hb: S.pxBoxes([4, 32, -16, 32], 1) }, h = x => (S.hitEn(e, x, 0) ? 1 : 0), a = [h(20), h(-20)].join(''); e.face = -1; const b = [h(20), h(-20)].join(''); e.mirB = 0; const c = [h(20), h(-20)].join('');
  say(a === '10' && b === '01' && c === '10', '向きで返す箱（レイノス2）：右向き ' + a + '・左向き ' + b + '、返さない物（ヴァルケン） ' + c); }
{ const e = { type: 'x', x: 0, y: 0, hb: S.pxBoxes([], 1) }; say(!S.hitEn(e, 0, 0) && S.enBox(e).every(v => v === 0), '箱の無い物（出る前の部品）には当たらない'); }
{ const T = VS.kit.l2t, w = play('l2:3'), e = { x: 0, y: 0 }, H = T.HUM.r26; T.humMk(e, H); const b = S.enBox(e), P = w.st.X(1) - w.st.X(0);
  say(Math.abs(e.y + b[1] - P) < 1e-6 && Math.abs(e.y + b[3] - 39 * P) < 1e-6, '人型の箱：位置（胴の中心）が足もとの ' + (e.y / P).toFixed(1) + ' px 上にあっても、箱は足もとの ' + ((e.y + b[1]) / P).toFixed(0) + '〜' + ((e.y + b[3]) / P).toFixed(0) + ' px 上（原作 1〜39）'); }
// 面を進めて出た物の箱が、どれも数（抜けや NaN が無い）か
for (const st of ['v:1', 'v:2', 'v:5', 'v:7', 'v:9', 'v:10', 'v:11', 'v:16', 'v:17', 'l:3', 'l:4b', 'l:8c', 'l2:1', 'l2:4', 'l2:5', 'l2:6', 'l2:7']) {
  const w = play(st), seen = {}; w.ghost = 1; let bad = 0; for (let i = 0; i < 400; i++) { frame(w, { mx: 1, aimX: w.m.x + 10, aimY: w.m.y }); w.m.hp = w.m.hpMax; for (const e of w.enemies) { seen[e.type + (e.h ? ':' + e.h : '')] = 1; if (!S.enBoxes(e).every(b => b.length === 4 && b.every(Number.isFinite) && b[0] <= b[2] && b[1] <= b[3])) bad++; } }
  say(!bad, st + '：' + Object.keys(seen).length + ' 種類の箱がそろっている' + (bad ? '（おかしい箱 ' + bad + '）' : '')); }
