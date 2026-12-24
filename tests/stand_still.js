// 着地したあと、入力が無ければ止まるか（設計の見直し 89。sim.js の footMax・standX）。逆関節は、足を前へ置くと足首が範囲を超え、かかとだけで立って前へ押される。待つ 10 秒は、いちばん速く歩く v104（1.5 px／f）が跳んで着いてから止まるまで（約 9 秒）より長い。node tests/stand_still.js
const S = require('../src/sim.js'), { play, frame } = require('./world.js');
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
const FEET = m => m.feet.filter(f => f.st === 'ST');
for (const n of ['valken', 'leynos', 'l2', 'suit', 'v104', 'walker']) { let drift = 0, out = 0, all = 0;
  for (let k = 0; k < 8; k++) { const w = play('t:flat', { enter: false }), c = { mx: k % 2 ? 1 : -1, jump: false }; w.ghost = true;
    const e = { ext: 1, type: 'suit', pset: n, cen: 1, hp: 9e9, hp0: 9e9, x: w.m.x + 60, y: 0, vx: 0, vy: 0, pilot: () => c }; w.enemies = [e];
    for (let f = 0; f < 100 + k * 23; f++) { c.jump = f > 60 && f < 75; frame(w, {}); }   // 歩いて跳ぶ。放す時をずらす（空中・着地・歩きの途中）
    c.mx = 0; c.jump = false; const m = e.w.m;
    for (let f = 0; f < 600; f++) { frame(w, {}); for (const q of FEET(m)) { const a = S.legPose(m, q).ankle; all++; if (a < m.P.jAnkle[0] - 0.02 || a > m.P.jAnkle[1] + 0.02) out++; } }
    const x = m.x; for (let f = 0; f < 240; f++) frame(w, {}); drift = Math.max(drift, Math.abs(m.x - x)); }
  say(drift < 0.1 && out / all < 0.1, n + '：放して 10 秒たったあとの 4 秒で動いた長さの最大 ' + drift.toFixed(2) + ' m、立つ足の足首が範囲を超えた割合 ' + (100 * out / all).toFixed(1) + '%'); }
