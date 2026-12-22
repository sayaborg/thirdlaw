// 押し出す物（knockMe。設計の見直し 54）：近づいている時だけ、物の決まった速さまで押す。離れていく時は何もしない。力積は箱の重なりの中で重心に近い所にかかる。無敵は押されない
const S = require('../src/sim.js'), { play, GM } = require('./world.js'); let ng = 0; const ok = (n, c, t) => { console.log((c ? 'ok  ' : 'NG  ') + n + '：' + t); if (!c) ng++; };
const w = play('t:flat'), m = w.m, v0 = [m.vx, m.vy], q = S.bodyBox(m, m.P), set = (vx, vy) => { m.vx = vx; m.vy = vy; m.om = 0; }, cy = m.y;
const low = [q[2] - 0.2, q[1], q[2] + 1, q[1] + 0.4], mid = [q[2] - 0.2, cy - 0.3, q[2] + 1, cy + 0.6];   // 右から当たる物：胴の下の端・重心の高さを含む（中心は重心より上）
set(3, 0); S.knockMe(w, mid, -1, 0, 5); ok('向かう', Math.abs(m.vx + 5) < 1e-9 && Math.abs(m.om) < 1e-9, '3 → ' + m.vx.toFixed(2) + ' m/s、回り ' + m.om.toFixed(3));
set(-8, 0); S.knockMe(w, mid, -1, 0, 5); ok('離れていく', m.vx === -8 && m.om === 0, '−8 のまま ' + m.vx);
const pv = b => m.vx - m.om * (Math.min(b[3], q[3]) - m.y);   // 当たった点の横の速さ
set(3, 2); S.knockMe(w, low, -1, 0, 5); const om1 = m.om; ok('下の端', Math.abs(pv(low) + 5) < 1e-9 && m.vx > -5 && m.vy === 2 && m.om < 0, '当たった点 ' + pv(low).toFixed(2) + ' m/s、胴の中心 ' + m.vx.toFixed(2) + ' m/s、回り ' + m.om.toFixed(2) + ' rad/s（胴の下を左へ払われて右回り）');
for (let k = 0; k < 50; k++) S.knockMe(w, low, -1, 0, 5); ok('続けて当たる', m.om === om1, '51 回でも回りは増えない ' + m.om.toFixed(2));
w.ghost = 1; set(3, 0); S.knockMe(w, mid, -1, 0, 5); ok('無敵', m.vx === 3, '3 のまま ' + m.vx);
if (ng) process.exit(1);
