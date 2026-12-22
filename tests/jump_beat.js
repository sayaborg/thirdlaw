// 種類 52 は撃つ段の間は跳ばず、場所の天井も低いので、回数は 1 回以上・高さは見るだけ。
// ヴァルケンの機体が跳ぶ拍子（検証 367。試作 389）：着地から 256 f たつまで跳ばず、たてば自機がどこにいても跳ぶ。node tests/jump_beat.js
const A = require('../src/sim.js'), { play, frame } = require('./world.js'), PX = A.PXM;
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
for (const [name, st, pick] of [['種類 10', 'v:0', e => e.type === 'suit'], ['種類 1A', 'v:0', e => e.type === 'walker'], ['種類 52', 'v:3', e => e.pset === 's3walk']]) for (const side of [['上', 20], ['下', -20]]) {
  const w = play(st, { enter: false }), hop = []; w.ghost = true; let e = null, air = true, push = null;
  for (let f = 0; f < 40 * 60; f++) { e = e || w.enemies.find(pick); const q = e && e.w ? e.w.m : e;
    if (q) { w.m.x = q.x - 6; w.m.y = q.y + side[1]; w.m.vx = w.m.vy = 0; } w.m.hp = w.m.hpMax; frame(w, { mx: 0 }); if (!e || !e.w || e.hp <= 0) continue;
    if (A.jumpBeat(e) && push === null) push = A.landF(e);
    const a = A.inAir(e.w.m); if (a && !air) { hop.push({ push, y0: e.w.m.y, h: 0 }); push = null; } if (a && hop.length) { const r = hop[hop.length - 1]; r.h = Math.max(r.h, (e.w.m.y - r.y0) / PX); } air = a; }
  const jump = hop.filter(r => r.push !== null && r.h > 20);
  say(jump.length >= (name === '種類 52' ? 1 : 2) && jump.every(r => r.push >= 256), name + '、自機は ' + side[0] + '：40 秒に跳んだ ' + jump.length + ' 回、着地から押すまで ' + jump.map(r => r.push).join('・') + ' f（原作 256 の倍数）、高さ ' + jump.map(r => r.h.toFixed(0)).join('・') + ' px'); }
{ const v = [0, 1, 2, 3].map(A.vOff); say(v.join() === '-33,-1,-33,-1', '物ごとのずれ（配置の番号 0〜3）：' + v.join('・') + ' px（原作 −33・−1）'); }
