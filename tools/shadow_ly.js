// 段階 4 の物差し：物理にしたレイノスの物と、原作の決まりで動く「影」との離れ方（px）を測る（docs/handoff/stage4-5-design.md 2.4）。
//  影は、物が出たときの位置と速さから、原作の決まり（LS.RULES[種類]：次のフレームの速さ px／f を返す）だけで 1 フレームずつ動く。
//  物理の機体は同じ決まりの速さを目標に噴く（chasePad）。地形と自機は同じ物を見る。
//  使い方：node tools/shadow_ly.js 種類 面 [秒] [自機を置く地図の横 px]   例：node tools/shadow_ly.js lyfloat l:4b 120、node tools/shadow_ly.js lyflyally l:5 120 808
//  自機を置く所：面の進み方が自機の位置で決まる面（5 面目は味方に触れるとくじが始まる）で、右へ歩くだけでは届かないときに使う
const { play } = require('../tests/world.js'), S = require('../src/sim.js'), LS = require('../src/leynos.js');
const [kind, stage, sec = 120, at] = process.argv.slice(2), rule = LS.RULES[kind], PX = LS.PX, dt = 1 / 240;
if (!rule) { console.log('種類の決まりが無い：' + kind + '（ある物：' + Object.keys(LS.RULES).join('・') + '）'); process.exit(1); }
const w = play(stage); w.ghost = 1;
if (at != null) { const m = w.m, X = w.st.X(+at), dx = X - m.x, dy = S.groundAt(X, m.y + 50) - Math.min(m.feet[0].y, m.feet[1].y); m.x += dx; m.y += dy; for (const f of m.feet) { f.x += dx; f.y += dy; } } const sh = new Map(), out = [];
for (let i = 0; i < sec / dt; i++) {
  S.step(w, { mx: 0.6, my: 0, jump: false, fire: false, aimX: null, aimY: null }, dt); LS.step(w, dt); w.m.hp = w.m.hpMax;   // 自機は右へ歩くだけ（無敵）
  const tick = i % 4 === 3;   // 原作の 1 フレーム（60 Hz）ごとに影を進める
  for (const e of w.enemies) { if (e.type !== kind) continue;
    if (!sh.has(e)) sh.set(e, { x: e.x, y: e.y, vx: e.vx, vy: e.vy, d: [], born: i });
    const q = sh.get(e); if (e.hp <= 0) continue;
    if (tick) { const r = rule(q, w.m, q.vx, q.vy); q.vx = r[0]; q.vy = r[1]; q.x += q.vx * PX; q.y += q.vy * PX; q.d.push(Math.hypot(e.x - q.x, e.y - q.y) / PX); } } }
const med = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[b.length >> 1] : NaN; };
console.log(`# ${kind} ${stage} ${sec} 秒：機体ごとの影との離れ方（px。最大・中央）と見えていたフレーム数`);
let all = [];
for (const [, q] of sh) { if (!q.d.length) continue; all = all.concat(q.d); console.log(`出たのは ${(q.born * dt).toFixed(1)} 秒  最大 ${Math.max(...q.d).toFixed(1)}  中央 ${med(q.d).toFixed(1)}  ${q.d.length} f`); }
console.log(`全部：${sh.size} 機  最大 ${all.length ? Math.max(...all).toFixed(1) : '—'}  中央 ${med(all).toFixed(1)}`);
