// ヴァルケン 場面 16 の種類 70・72・76（解析 81。試作 211）
// 70：通路の塊。横からは壁、上に乗れる。画面に押されて塊と画面の左の端に挟まれる（自機が画面の左 32 px）と、傷 8 で砕ける。72・76：触れると砕ける。傷は無い
const S = require('../src/sim.js'), VS = require('../src/vscene.js');
const { play } = require('./world.js');   // 画面と同じ道で世界を作る（設計の見直し 10）
function mkw() { const w = play('v:16'), s = w.st; s.todo = []; return { w, s }; }
const go = (w, n) => { for (let f = 0; f < n; f++) { S.step(w, VS.input ? VS.input(w, { mx: 0, aimX: w.m.x + 10, aimY: w.m.y }) : { mx: 0, aimX: w.m.x + 10, aimY: w.m.y }, 1 / 60); VS.step(w, 1 / 60); } };
const out = []; let ok = true;
{ const { w, s } = mkw(), m = w.m; go(w, 60); const px = s.mx(m.x), gy = s.my(S.groundAt(m.x, m.y));
  s.todo.push({ k: 0x70, x: s.camL + 290, y: gy - 16 }); const hp0 = S.hpN(w); go(w, 2);
  const b = s.act.find(e => e.k === 0x70); let minGap = 1e9, crushAt = null;
  for (let f = 0; f < 60 * 20 && b.hp > 0; f++) { go(w, 1); const gap = (b.x - m.x) / S.PXM; minGap = Math.min(minGap, gap); if (b.hp <= 0) crushAt = s.mx(m.x) - s.camL; }
  const dmg = +(hp0 - S.hpN(w)).toFixed(3), r = b.hp <= 0 && dmg === 8 && minGap > 20;
  ok = ok && r; out.push('70：走って当たると塊の手前で止まり（中心との差の最小 ' + minGap.toFixed(1) + ' px）、画面に押されて ' + (crushAt === null ? '砕けない' : '画面の横 ' + crushAt.toFixed(1) + ' で砕けた') + '、傷 ' + dmg + (r ? '' : '　NG')); }
{ const { w, s } = mkw(), m = w.m; go(w, 60); const px = s.mx(m.x), gy = s.my(S.groundAt(m.x, m.y));
  s.todo.push({ k: 0x70, x: s.camL + 290, y: gy - 16 }); go(w, 1); const b = s.act.find(e => e.k === 0x70);
  const top = S.groundAt(b.x, s.Y(gy - 80)); const onTop = top > -1e8 ? s.my(top) : null;
  const r = onTop !== null && Math.abs(onTop - (gy - 40)) < 1; ok = ok && r; out.push('70：上の面の縦 ' + (onTop === null ? 'なし' : onTop.toFixed(1)) + '（床 ' + gy.toFixed(1) + ' から 40 px 上なら乗れる）' + (r ? '' : '　NG')); }
for (const k of [0x72, 0x76]) { const { w, s } = mkw(), m = w.m; go(w, 60); const px = s.mx(m.x), py = s.my(m.y);
  s.todo.push({ k, x: s.camL + 290, y: py }); const hp0 = S.hpN(w); let gone = null, e = null; for (let f = 0; f < 900 && gone === null; f++) { go(w, 1); e = e || s.act.find(q => q.k === k); w.shots = w.shots.filter(o => o.own); /* 72 の弾は除いて、触れたときだけを見る */ if (e && e.hp <= 0) gone = f; }
  const dmg = +(hp0 - S.hpN(w)).toFixed(3), r = gone !== null && dmg === 0; ok = ok && r;
  out.push(k.toString(16) + '：触れて ' + (gone === null ? '砕けない' : gone + ' f で砕けた') + '、傷 ' + dmg + (r ? '' : '　NG')); }
console.log(out.join('\n')); console.log(ok ? 'ok' : 'NG'); process.exit(ok ? 0 : 1);
