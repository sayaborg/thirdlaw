// ヴァルケン 場面 7 の飛ぶ機体とミサイル（検証 107〜109。試作 278）
//   node tests/valken_scene7.js
// 飛ぶ機体は場面の係が「カメラの縦が 240 以上になったあと 192 より上へ戻る」たびに 1 機出す。ミサイルは 1 機 2 発、32 f 漂ってから左へ速め、自機の縦へ寄る。当たると自身の耐久（12）の傷
const S = require('../src/sim.js'); const VS = require('../src/vscene.js'); const dt = 1 / 240;
const { play } = require('./world.js');
const frame = w => { const f = w.st.f; while (w.st.f === f) { S.step(w, { mx: 0, aimX: w.m.x + 30, aimY: w.m.y }, dt); VS.step(w, dt); } };   // 原作の 1 フレーム
// 1. 出る拍子と飛ぶ機体・ミサイルの動き（無敵）
{ const w = play('v:7'), s = w.st, m = w.m; w.ghost = true; const log = []; let fly = null, mis = null, f0 = 0, armF = -1, outF = -1; const mv = [];
  for (let f = 0; f < 900; f++) { frame(w);
    if (armF < 0 && s.flyArm) armF = s.f;
    if (armF >= 0 && !fly && s.f === armF + 30) { m.y = s.Y(s.my(m.y) - 300); m.vy = 0; }   // 自機を上へ運んで、カメラを上げる
    if (!fly && s.fly.length) { fly = s.fly[0]; f0 = s.f; log.push('出た ' + s.f + ' f（カメラの縦 ' + Math.round(s.camT) + '）、画面の横 ' + Math.round(s.mx(fly.x) - s.camL) + '、横の速さ ' + fly.vxp.toFixed(2)); }
    if (fly && !mis && s.mis.length) { mis = s.mis[0]; log.push('ミサイル 1 発目 ' + (s.f - f0) + ' f 後'); }
    if (mis && mis.hp > 0) mv.push([mis.t, mis.vxp, mis.vyp]);
    if (fly && fly.hp <= 0 && outF < 0) outF = s.f - f0; }
  const sp = fly ? fly.vxp : 0, wait = mv.filter(q => q[0] <= 32), acc = mv.filter(q => q[0] > 33);
  const okW = wait.length > 0 && wait.every(q => q[1] === -0.25 && q[2] === 0), okA = acc.length > 1 && acc.every((q, i) => i === 0 || Math.abs(acc[i - 1][1] - q[1] - 0x2020 / 65536) < 1e-9);
  const ok = !!fly && Math.abs(sp + 3.5) < 0.07 && fly.n === 0 && okW && okA;
  console.log((ok ? 'ok  ' : 'NG  ') + '飛ぶ機体：' + log.join('、') + '、終わりの横の速さ ' + sp.toFixed(3) + '（−3.5 まで速める）、残りのミサイル ' + (fly && fly.n) + '、消えた ' + outF + ' f 後');
  console.log((okW && okA ? 'ok  ' : 'NG  ') + 'ミサイル：32 f は横 −0.25・縦 0 のまま（' + wait.length + ' f）、そのあと毎 f 横 −0.1255 ずつ速める（' + acc.length + ' f、最後 横 ' + (acc.length ? acc[acc.length - 1][1].toFixed(2) + '・縦 ' + acc[acc.length - 1][2].toFixed(2) : '-') + ' px／f）'); }
// 2. 当たり：自機の箱に入ると、ミサイルの残りの耐久だけ傷
{ const r = [];
  for (const hp of [12, 5]) { const w = play('v:7'), s = w.st, m = w.m; frame(w); const h0 = m.hp; s.fly.push({ hp: 1, n: 0, vxp: 0, vyp: 0, x: m.x, y: m.y - 9999, type: 'v7fly' });
    const q = { type: 'v7missile', ext: 1, hp, hp0: 12, hr: [8, 8], x: m.x, y: m.y, vxp: 0, vyp: 0, t: 0 }; s.mis.push(q); w.enemies.push(q); frame(w);
    r.push([hp, Math.round((h0 - m.hp) / w.dmgJ), q.hp <= 0]); }
  const ok = r[0][1] === 12 && r[1][1] === 5 && r.every(q => q[2]);
  console.log((ok ? 'ok  ' : 'NG  ') + '当たり：耐久 12 のミサイル → 傷 ' + r[0][1] + '、撃たれて 5 残り → 傷 ' + r[1][1] + '（どちらも爆発して消える）'); }
// 3. 配置の 52（0x34）の飛ぶ機体（$82:B7E3。検証 113.2。試作 280）：横 −1.5 一定、自機より左にいる間 29 f おきに爆弾 3 発（横 ＋14・＋2・−10）、爆弾は出た f から落ちる、傷 20
{ const w = play('v:7'), s = w.st, m = w.m; w.ghost = true; const o = s.todo.find(o => o.k === 52 && o.x > 600); s.todo = [o]; m.x = s.X(o.x + 100); let e = null, x0 = 0; const fr = [], dx = [], vx = [], fall = [];
  for (let f = 0; f < 600 && fr.length < 3; f++) { frame(w); if (!e) { e = s.act.find(q => q.k7 === 52); if (!e) continue; x0 = e.x; } else if (e.hp > 0) vx.push(+(s.mx(e.x) - s.mx(x0)).toFixed(4)); x0 = e.x;
    for (const b of s.bombs.filter(b => !b.seen)) { b.seen = 1; fr.push(s.f); dx.push(Math.round(s.mx(b.x) - s.mx(e.x))); b.y0 = b.y; fall.push(b); } }
  for (let k = 0; k < 2; k++) frame(w); const drop = fall.length && fall[0].y < fall[0].y0, gap = fr.slice(1).map((f, i) => f - fr[i]), b = fall[0];
  const ok = !!e && gap.join() === '29,29' && dx.join() === '14,2,-10' && vx.every(v => Math.abs(v + 1.5) < 0.01) && drop && b.dmg === 20;
  console.log((ok ? 'ok  ' : 'NG  ') + '配置の 52：爆弾の間 ' + gap.join('・') + ' f、出る所 ' + dx.join('・') + ' px、横の速さ ' + [...new Set(vx)].join('・') + '、爆弾はすぐ落ちる ' + drop + '、傷 ' + (b && b.dmg) + '、耐久 ' + (e && e.hp0)); }
