// 選べる機体（game.js の表 MECHS。段階 6-3）：どの機体も、遊びと同じ道で乗れて、値の組どおりに歩き、跳び、撃てるか。node tests/mechs.js
const S = require('../src/sim.js'), { play, frame, GM } = require('./world.js'), fs = require('fs'), path = require('path'); let bad = 0, n = 0;
const art = path.join(__dirname, '../assets/original/art.json'), ART = fs.existsSync(art) ? JSON.parse(fs.readFileSync(art, 'utf8')) : null, seen = {};
for (const k in GM.MECHS) { const M = GM.MECHS[k], err = []; n++;
  if (!M.name || seen[M.game + M.name]) err.push('名前が無いか重なる'); seen[M.game + M.name] = 1;
  if (M.pic && ART && !ART[M.pic]) err.push('絵 ' + M.pic + ' が無い');
  if (!S.PSETS[M.pset]) { console.log('NG  ' + k + '：値の組 ' + M.pset + ' が無い'); bad++; continue; }
  // 耐久力 [J] は、どの作品の面でも機体の値 × 始めの装備の倍（レイノス2 の装置 G-UNIT は +300）のまま（面の始めの耐久力が違うヴァルケンのステージ1 は別）
  for (const st of ['v:3', 'l:1', 'l2:1']) { if (GM.STAGES[st].has === false) continue; const m = play(st, { mech: k }).m, q = m.hpMax, to = GM.mechJ(k) * (m.wv && m.wv.fit ? m.wv.fit.hp : 1); if (Math.abs(q / to - 1) > 1e-9) err.push(st + ' の耐久力 ' + q + '（機体と装備からは ' + to + '）'); }
  const w = play('t:flat', { mech: k }), m = w.m; w.enemies.length = 0;   // 地形と重力は全部の世界で 1 つなので、ほかの面を作った後で作る
  const go = (f, o) => { let top = -1e9, v = 0; for (let i = 0; i < f; i++) { frame(w, Object.assign({ mx: 0, aimX: m.x + 50, aimY: m.y }, o)); w.enemies.length = 0; top = Math.max(top, m.y); v = Math.max(v, m.vx); } return [top, v]; };
  go(60); const y0 = m.y, [, v] = go(360, { mx: 1 }); go(240); const x = m.y; go(1, { jump: true, jumpPressed: true }); go(25, { jump: true }); const [top] = go(600); const s0 = w.shots.length; let shot = 0; for (let i = 0; i < 60 && !shot; i++) { go(1, { fire: true }); shot = w.shots.some(q => q.own); }
  if (!(v > 0.9 * m.P.vWalk)) err.push('歩き ' + v.toFixed(1) + '／' + m.P.vWalk.toFixed(1) + ' m/s'); if (!(top - x > 2)) err.push('跳び ' + (top - x).toFixed(1) + ' m'); if (!shot) err.push('撃てない'); if (!isFinite(m.x) || Math.abs(m.y - y0) > 1.5) err.push('立っていない（' + (m.y - y0).toFixed(2) + ' m）');
  if (err.length) { bad++; console.log('NG  ' + k + '（' + M.name + '）：' + err.join('、')); } }
console.log((bad ? 'NG  ' : 'ok  ') + '選べる機体 ' + n + ' 機：歩く・跳ぶ・撃つ・立つ、耐久力の J がどの作品の面でも同じ' + (bad ? '（' + bad + ' 機がだめ）' : '')); if (bad) process.exitCode = 1;
