// レイノス自機（19 cm／px の値の組）を平地で動かして測る：立つ、歩く、止まる、跳ぶ、乱れた入力
const S = require('../src/sim.js');
// 値の組は環境変数 TL_PSET で選ぶ（初めは leynos。試作 193 で l2 にも使えるようにした）
const KEY = process.env.TL_PSET || 'leynos'; const dt = 1 / 240;
function mk() { S.setWorld(S.G0); S.setSolids([[-4000, 4000, 0, -10, 0]]); S.setEnemies([]); S.PSETS.player = S.PSETS[KEY]; S.useP(S.PSETS.player); const w = S.newWorld(); w.turret.on = false; w.turret.dead = 1e9; return w; }
function run(name, inp, T) { const w = mk(), m = w.m; let tilt = 0, down = 0, vmax = 0, ymax = 0, y0 = 0, bad = 0;
  for (let t = 0; t < T; t += dt) { const i = inp(t, m); S.step(w, Object.assign({ mx: 0, aimX: m.x + 30 * m.facing, aimY: m.y }, i), dt); if (t < 1.9) y0 = m.y;
    if (!isFinite(m.x) || !isFinite(m.th)) { bad++; break; } tilt = Math.max(tilt, Math.abs(S.wrap(m.th))); if (m.downT > 0) down += dt; vmax = Math.max(vmax, Math.abs(m.vx)); ymax = Math.max(ymax, m.y); }
  console.log(name + '：重心の高さ ' + y0.toFixed(2) + ' m、最後の位置 ' + m.x.toFixed(1) + ' m、速さの最大 ' + vmax.toFixed(1) + ' m/s、上がり ' + (ymax - y0).toFixed(2) + ' m、傾きの最大 ' + (tilt * 57.3).toFixed(0) + '°、倒れていた時間 ' + down.toFixed(2) + ' 秒' + (bad ? '、異常あり' : '')); return m; }
const P = S.PSETS;
S.setWorld(S.G0); const L = S.PSETS[KEY]; console.log('寸法：大腿 ' + L.thigh.toFixed(2) + '、すね ' + L.shin.toFixed(2) + '、足首 ' + L.ankle.toFixed(2) + '、立つ腰の高さ ' + L.hStand.toFixed(2) + '、つま先／かかと ' + L.toe.toFixed(2) + '／' + L.heel.toFixed(2) + ' m');
run('立つ 4 秒', () => ({}), 4);
run('歩く 6 秒', t => ({ mx: t > 2 ? 1 : 0, walk: true }), 8);
run('歩いて止まる', t => ({ mx: t > 2 && t < 5 ? 1 : 0, walk: true }), 8);
run('歩いて戻る', t => ({ mx: t > 2 && t < 5 ? 1 : t > 5 && t < 8 ? -1 : 0, walk: true }), 10);
let ph = 0; run('その場で跳ぶ', t => { const j = t > 2 && t < 2.5; const o = { jump: j, jumpPressed: j && ph === 0 }; if (j) ph = 1; return o; }, 7);
let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; let cur = {}, pj = false;
run('乱れた入力 120 秒', (t) => { if (Math.floor(t * 240) % 120 === 0) cur = { mx: [-1, 0, 1][Math.floor(rnd() * 3)], walk: true, jump: rnd() < 0.2, crouch: rnd() < 0.1 }; const o = Object.assign({}, cur, { jumpPressed: cur.jump && !pj }); pj = cur.jump; return o; }, 122);
