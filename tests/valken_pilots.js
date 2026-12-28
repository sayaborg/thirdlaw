// ヴァルケン 場面 12 の機体の考える処理（検証 13 章。試作 231）
// 66：自機の背中の側へ回りこみ、撃たれて点滅 ＋14 が 1 の f に跳ぶ。撃てる向き（vAim、検証 17 章）。68：画面の横 80〜175 の間だけ自機から離れ、外では立つ。6C：右から入って画面の横 96〜223 あたりで止まり、そのあと立ったまま。64：始めの 256 f は左へ進む
const S = require('../src/sim.js'), VS = require('../src/vscene.js');
const { play, frame } = require('./world.js');   // 画面と同じ道で世界を作る（設計の見直し 10）。敵の考えだけを見るので、僚機（src/wing.js）は出さない
function mkw() { const w = play('v:12', { enter: false, wing: false }), s = w.st; s.todo = []; return { w, s }; }
const go = (w, n) => { for (let f = 0; f < n; f++) { S.fullHp(w, 256); w.shots = w.shots.filter(o => o.own); frame(w, { mx: 0, aimX: w.m.x + 10, aimY: w.m.y }); } };   // 1 フレーム＝画面と同じ 1/240 秒 4 回（world.js の frame。見直し 46）
const out = []; let ok = true;
// 置き場は画面の外の帯でだけ出る（band）ので、画面の右の外 280 で出し、物理が始まる前に横を sx（画面の横）へ移す
const UP = { 0x66: 16, 0x68: 24, 0x6C: 8, 0x64: 24 };   // 物の中心の、地面からの高さ（物の ＋10。実。試作 603）：立って出る
const put = (s, w, k, sx) => { const y = s.my(S.groundAt(w.m.x, w.m.y)) - UP[k];
  s.todo.push({ k, x: s.camL + 280, y, sub: 0 }); go(w, 1); const e = s.act.find(q => q.k7 === k); e.x = s.X(s.camL + sx); return e; };
{ const { w, s } = mkw(), m = w.m; go(w, 60); const e = put(s, w, 0x66, 280); const face = m.facing; let lo = 1e9, hi = -1e9, sum = 0;
  go(w, 600); for (let f = 0; f < 300; f++) { go(w, 1); const d = (e.x - m.x) / S.PXM * face; lo = Math.min(lo, d); hi = Math.max(hi, d); sum += d; }
  const av = sum / 300, r = av < -20 && av > -90; ok = ok && r; out.push('66：自機の向き ' + face + '、600 f のあと 300 f の自機からの前後の差 平均 ' + av.toFixed(0) + '（' + lo.toFixed(0) + '〜' + hi.toFixed(0) + '）px（負＝背中の側。原作 58〜79 px 後ろ。目標 48 のまわりを行き来する幅は機体の止まり方で決まる）' + (r ? '' : '　NG')); }
{ const { w, s } = mkw(), m = w.m; go(w, 60); const e = put(s, w, 0x68, 200); const x0 = e.x; go(w, 300);
  const d = Math.abs(e.x - x0) / S.PXM, r = d < 4; ok = ok && r; out.push('68：画面の横 200 に出て 300 f で ' + d.toFixed(1) + ' px 動いた（立ったまま）' + (r ? '' : '　NG')); }
{ const { w, s } = mkw(), m = w.m; go(w, 60); const e = put(s, w, 0x68, 140), x0 = e.x, side = Math.sign(e.x - m.x); go(w, 240);   // 後ろ向きに歩き出すのは、足裏を平らに置ける所までしか足を前へ出せない分おそい（設計の見直し 89。前は 120 f）

  const d = (e.x - x0) / S.PXM * side, sx = s.mx(e.x) - s.camL, r = d > 8 && sx >= 170; ok = ok && r; out.push('68：画面の横 140 に出て 240 f で自機から ' + d.toFixed(0) + ' px 離れ、画面の横 ' + sx.toFixed(0) + ' で止まった' + (r ? '' : '　NG')); }
{ const { w, s } = mkw(), m = w.m; go(w, 60); const e = put(s, w, 0x6C, 280); go(w, 400); const x1 = e.x; go(w, 300);
  const sx = s.mx(e.x) - s.camL, d = Math.abs(e.x - x1) / S.PXM, r = e.halt && d < 2 && sx > 60 && sx < 250; ok = ok && r; out.push('6C：画面の横 280 から入り、止まる所 ' + e.stopX + '、止まった所 ' + sx.toFixed(0) + '、そのあと 300 f で ' + d.toFixed(1) + ' px' + (r ? '' : '　NG')); }
{ const { w, s } = mkw(), m = w.m; go(w, 60); const e = put(s, w, 0x64, 250), x0 = e.x; go(w, 200);
  const d = (e.x - x0) / S.PXM, r = d < -100; ok = ok && r; out.push('64：画面の横 250 に出て 200 f で ' + d.toFixed(0) + ' px（左へ進む）' + (r ? '' : '　NG')); }
{ const P = S.PXM, r = [S.vAim(100 * P, 121 * P), !S.vAim(100 * P, 122 * P), !S.vAim(-300 * P, 0), S.vAim(-255 * P, -10 * P), !S.vAim(0, 5 * P)].every(Boolean); ok = ok && r;
  out.push('撃てる向き vAim：横 100 に縦 121 は撃つ・122 は撃たない（50.5°）、横 300 は撃たない、真上は撃たない' + (r ? '' : '　NG')); }
{ const { w, s } = mkw(), m = w.m; go(w, 60); const e = put(s, w, 0x66, 280); go(w, 120); const air = () => e.w.m.feet.every(f => f.st === 'AIR');
  let before = 0; for (let f = 0; f < 60; f++) { go(w, 1); if (air()) before++; } e.hp -= 10; let at = null, b1 = null; for (let f = 1; f <= 60 && at === null; f++) { go(w, 1); if (e.b14 === 1) b1 = f; if (air()) at = f; }
  const r = before === 0 && b1 !== null && at !== null && at > b1; ok = ok && r; out.push('66：撃たれる前の 60 f に浮いた f ' + before + '、撃たれて ' + at + ' f で浮いた（点滅 ＋14 が 1 になったのは ' + b1 + ' f 目。そこで跳ぶを押す）' + (r ? '' : '　NG')); }
console.log(out.join('\n')); console.log(ok ? 'ok' : 'NG'); process.exit(ok ? 0 : 1);
