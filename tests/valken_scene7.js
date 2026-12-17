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
// 3. 種類 52（歩く機体。検証 112。試作 279）：96 f 歩いて 80 f 止まり、止まって 16 f 目から 8 f おきに 4 発（32 方向、2.5 px／f、傷 8）
{ const w = play('v:7'), s = w.st, m = w.m; w.ghost = true; const o = s.todo.find(o => o.k === 52); m.x = s.X(o.x - 150); m.y = s.Y(o.y - 10); let e = null; const fr = [], dirs = new Set(), sp = [];
  for (let f = 0; f < 400; f++) { frame(w); if (!e) e = s.act.find(q => q.k7 === 52);
    for (const q of w.shots) if (!q.seen52 && q.dmg === 8 && !q.own && q.vy !== -q.vx) { q.seen52 = 1; if (e) { fr.push(e.st52); const a = Math.atan2(q.vy, q.vx) / (Math.PI / 16); dirs.add(Math.abs(a - Math.round(a)) < 1e-9); sp.push(Math.hypot(q.vx, q.vy)); } } }
  const ok = !!e && fr.length >= 4 && fr.slice(0, 4).join() === '112,120,128,136' && [...dirs].every(Boolean);
  console.log((ok ? 'ok  ' : 'NG  ') + '種類 52：撃った時の数え ' + fr.join('・') + '（歩く 96 のあと 16・24・32・40 f 目）、32 方向 ' + [...dirs].every(Boolean) + '、耐久 ' + (e && e.hp0)); }
