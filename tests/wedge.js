// 天井と床の坂にはさまれた機体が、抜け出せるか（ガンハザード面 2-5 の外、右の細いすき間）：いろいろな傾きですき間に置き、5 秒待ってから、左右へ交ぜて噴射する。node tests/wedge.js
//  起き上がりの手足が天井へ体を押しつけ続けると、操縦が戻らず、面を進められなくなる
const S = require('../src/sim.js'), { play, frame, put, GM } = require('./world.js'), PX = S.gameUnits('g').px, HOLD = 300, END = 1800; if (!GM.STAGES['g:2-5a'].has) { console.log('skip 面 2-5 の地図が無い'); process.exit(0); }
const stuck = []; let n = 0; for (const face of [1, -1]) for (const dx of [-24, -8, 8, 22]) for (const th of [0, 0.8, 1.57, 2.36, 3.14, -2.36, -1.57, -0.8]) { const w = play('g:2-5a', { mech: 'g', ghost: 1 }), s = w.st, m = w.m; let held = false, from = null, far = 0;
  w.enemies = []; s.todo = []; m.facing = face; m.x = s.X(3925 + dx); m.y += (s.my(m.y) - (676 - dx)) * PX; m.vx = m.vy = 0; m.th = th; for (const f of m.feet) f.st = 'AIR';
  for (let f = 0; f < END && far < 40; f++) { const go = f > HOLD, jump = go && f % 100 < 60; frame(w, { mx: go ? (f % 400 < 200 ? -1 : 1) : 0, jump, jumpPressed: jump && !held, aimX: m.x + 9 * face, aimY: m.y }); held = jump; if (f === HOLD) from = [m.x, m.y]; if (from) far = Math.max(far, Math.hypot(m.x - from[0], m.y - from[1]) / PX); }
  n++; if (far < 40) stuck.push([face, dx, th, far.toFixed(0)].join('/')); }
// 坂と壁の間に頭から倒れた機体が、起き上がれるか（ガンハザード面 2-3 の外、横 2933）：頭が坂の中に残り、坂の下の継ぎ目へ押されて起きられなかった
const lain = []; let l = 0; for (const mech of ['g', 'v', 'l2']) for (const x of [2927, 2929, 2931, 2933]) for (const th of [-1.87, 1.87]) { const w = play('g:2-3a', { enter: false, wing: false, mech }), s = w.st, m = w.m; let up = false;
  w.enemies = []; s.todo = []; put(w, s.X(x), s.Y(441)); m.th = th; m.vx = m.vy = 0; for (const f of m.feet) f.st = 'AIR';
  for (let f = 0; f < 300 && !up; f++) { m.hp = m.hpMax; frame(w, { aimX: m.x + 30, aimY: m.y }); up = !m.fallen && Math.abs(m.th) < 0.5; }
  l++; if (!up) lain.push([mech, x, th].join('/')); }
console.log((lain.length ? 'NG  ' : 'ok  ') + `坂と壁の間で起き上がれなかった ${lain.length} / ${l} ${lain.join(' ')}`);
console.log((stuck.length ? 'NG  ' : 'ok  ') + `坂と坂のすき間で動けなくなった ${stuck.length} / ${n} ${stuck.join(' ')}`); process.exit(stuck.length || lain.length ? 1 : 0);
