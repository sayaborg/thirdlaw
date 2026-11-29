// レイノスの面の進行（src/leynos.js の SC）：時刻表・位置の表・くじ・面ごとの物・成功と失敗が、書いたとおりに起きるか
// 自機の歩きは暫定値なので（ユーザーの決定：3 作品そろってから合わせる）、ここでは自機を「運んで」確かめる（move）。歩いて通れるかは見ない
const S = require('../src/sim.js'); const LS = require('../src/leynos.js'); const dt = 1 / 240;
function move(w, s, x, y) { const m = w.m, tx = s.X(x), g = S.groundAt(tx, s.Y(y === undefined ? 0 : y)), dx = tx - m.x, dy = (g + (m.y - Math.min(m.feet[0].y, m.feet[1].y))) - m.y; m.x += dx; m.y += dy; m.vx = m.vy = 0; for (const f of m.feet) { f.x += dx; f.y += dy; } }
function run(sc, name, plan, T) { S.setWorld(S.G0); S.setEnemies([]); const w = S.newWorld(), s = LS.init(w, sc), m = w.m; w.ghost = true; const seen = new Set(), cnt = {}, log = []; let end = null, st = {};
  for (let t = 0; t < T && !end; t += dt) { const i = plan(t, w, s, st, log) || {}; S.step(w, Object.assign({ mx: 0, aimX: m.x + 30, aimY: m.y }, i), dt); LS.step(w, dt); m.hp = m.hpMax;
    for (const e of w.enemies) if (!seen.has(e)) { seen.add(e); cnt[e.type] = (cnt[e.type] || 0) + 1; }
    if (s.msg && s.msg !== st.msg) { st.msg = s.msg; log.push(s.f + ' ' + s.msg); }
    if (s.clear) end = '成功（' + s.f + ' フレーム）'; else if (s.lost) end = '失敗（' + s.f + ' フレーム）'; }
  console.log(sc + '　' + name + '：' + (end || '終わらず') + '\n  出た物 ' + JSON.stringify(cnt) + '\n  ' + log.join('／')); }
// 画面を右へ送る：2 秒ごとに 60 px ずつ運ぶ（歩きの最高速 1 px／フレームの半分ほど）
const carry = (to) => (t, w, s, st) => { const k = Math.floor(t / 2); if (k !== st.k) { st.k = k; const x = Math.min(to, 160 + k * 60); if (x !== st.x) { st.x = x; move(w, s, x); } } };
run('2', '右へ進まない（時刻表だけ）', () => ({}), 345);
run('2', '着陸地点まで運び、扉の左で跳ぶ', (t, w, s, st) => { const ld = s.land; if (!ld || ld.ph < 2 || ld.door !== 2) return carry(4780)(t, w, s, st);
  if (!st.at) { st.at = 1; move(w, s, 4904 - 93); return {}; } return { jump: true, jumpPressed: st.at++ === 1 }; }, 400);
