// 出す所が地形の中の機体は、体の入るすき間へ移って出る（設計の見直し 88。sim.js の stepSuit・wayTo）。めりこんだまま出すと、当たりのばねが体を弾き飛ばす。node tests/spawn_clear.js
const S = require('../src/sim.js'), { play, frame, GM } = require('./world.js'), PX = S.PXM;
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
// 1. 部品：厚い天井の中・床の中に出す（宙に出る物と、低い天井の下に立つ形になる物）。30 f の間の速さは、落ちる速さ（30 f で 4.9 m/s）くらいのまま
{ const out = [['天井の中', 170, 0], ['天井の下の方', 125, 0], ['床の中', -30, 0]].map(([n, up]) => { const w = play('t:flat', { enter: false }), m = w.m;
    S.setSolids([[-1e4, 1e4, 0, -50], [m.x + 100 * PX, m.x + 300 * PX, 260 * PX, 120 * PX]]);
    const e = { ext: 1, type: 'suit', cen: 1, hp: 9e9, hp0: 9e9, x: m.x + 200 * PX, y: up * PX, vx: 0, vy: 0, pilot: () => ({ mx: 0, jump: false }) }; w.enemies = [e]; let v = 0;
    for (let f = 0; f < 30; f++) { frame(w, {}); const b = e.w.m; v = Math.max(v, Math.hypot(b.vx, b.vy)); } return [n, v, S.solidAt(e.w.m.x, e.w.m.y)]; });
  say(out.every(([, v, r]) => v < 8 && !r), '地形の中に出した機体の、30 f の最大の速さ：' + out.map(q => q[0] + ' ' + q[1].toFixed(1) + ' m/s').join('・')); }
// 2. ステージ2 を通して（〔訂正 設計の見直し 93〕地形に当てない種類になり、原作の計画も地図の上の外へ 66 px ほど出るので、地図の端でなく計画からの離れで見る）：機体が上へ飛んでいかない（種類 28 は 18000 px 上まで行っていた）、弾き飛ばされない
if (GM.STAGES['v:1'].has !== false) { const w = play('v:1'), s = w.st, m = w.m; w.ghost = true; let up = 0, v = 0, n = new Set();
  for (let f = 0; f < 2400; f++) { m.hp = m.hpMax; frame(w, { mx: Math.sin(f / 300) > -0.3 ? 1 : -1, my: Math.sin(f / 90) }); s.lost = null;
    for (const e of w.enemies) if (e.w) { const b = e.w.m; n.add(e); up = Math.max(up, (b.y - e.plan.y) / PX); v = Math.max(v, Math.hypot(b.vx - (w.refVx || 0), b.vy)); } }
  say(up < 200 && v < 150, 'ステージ2 の機体 ' + n.size + '：計画より上へ離れた長さの最大 ' + up.toFixed(0) + ' px、画面に対する速さの最大 ' + v.toFixed(0) + ' m/s'); }
