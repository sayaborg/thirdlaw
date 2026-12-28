// 立てない高さの所に倒れて入った機体が、手足で這うか噴射で抜け出せるか（ガンハザード面 2-3 の外、横 3056〜3280 px の高さ 16 px のすき間）。node tests/crawl.js
//  起き上がりの手足が天井へ体を押しつけ続けると、操縦が戻らず、面を進められなくなる
const S = require('../src/sim.js'), { play, frame, GM } = require('./world.js'), END = 1200; if (!GM.STAGES['g:2-3a'].has) { console.log('skip 面 2-3 の地図が無い'); process.exit(0); }
const PADS = { 操作なし: () => [0], 右: () => [1], 左: () => [-1], 右へ噴射: f => [1, f % 100 < 60], 左へ噴射: f => [-1, f % 100 < 60] }; let bad = 0;
for (const [name, pad] of Object.entries(PADS)) { const stuck = []; let n = 0, slow = 0;
  for (const face of [1, -1]) for (const th of [1.2, 1.57, 1.9, -1.2, -1.57, -1.9]) { const w = play('g:2-3a', { mech: 'g', ghost: 1 }), s = w.st, m = w.m; let held = false, f = 0;
    s.todo = []; m.facing = face; m.x = s.X(3240); m.y = s.Y(632); m.vx = m.vy = 0; m.th = th; for (const q of m.feet) q.st = 'AIR';
    const out = () => s.mx(m.x) < 3020 || s.my(m.y) < 600 || !m.getup && Math.abs(m.th) < 0.3;   // 左の広い所か右の坂の上へ出たか、立った（高さ 16 px の中では立てない）
    for (; f < END && !out(); f++) { w.enemies.length = 0; const [mx, j = false] = pad(f); frame(w, { mx, jump: j, jumpPressed: j && !held, aimX: m.x + 9 * (mx || face), aimY: m.y }); held = j; }
    n++; slow = Math.max(slow, f); if (!out()) stuck.push([face, th, s.mx(m.x).toFixed(0)].join('/')); }
  if (stuck.length) bad++; console.log((stuck.length ? 'NG  ' : 'ok  ') + `${name}：低いすき間から出られない ${stuck.length} / ${n}、出るまで長くて ${(slow / 60).toFixed(0)} 秒 ${stuck.join(' ')}`); }
process.exit(bad ? 1 : 0);
