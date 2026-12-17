// 段階 4 の物差し：物理にした物（計画を追う機体）と、その計画（原作の決まりで動く位置 e.plan）との離れ方（px）を測る（docs/handoff/stage4-5-design.md 2.4）。
//  計画は原作の決まりだけで動き、機体はそれを噴射と脚で追う（sim.js の chasePad）。離れ方は、機体が原作の動きにどれだけついて行けているか。
//  使い方：node tools/plan_gap.js 種類 面 [秒] [自機を置く地図の横 px]   例：node tools/plan_gap.js lyfloat l:4b 120、node tools/plan_gap.js lyflyally l:5 120 808
//  自機を置く所：面の進み方が自機の位置で決まる面（レイノス 5 面は味方に触れるとくじが始まる）で、右へ歩くだけでは届かないときに使う
//  〔2026-12-17〕前の名前は shadow_ly.js（影を道具の中で動かしていた）。計画を物が持つ形にしたので、物の e.plan を読むだけにした
const { play, GM } = require('../tests/world.js'), S = require('../src/sim.js');
const [kind, stage, sec = 120, at] = process.argv.slice(2), dt = 1 / 240, w = play(stage), PX = S.gameUnits(GM.STAGES[stage].view).px; w.ghost = 1;
if (at != null) { const m = w.m, X = w.st.X(+at), dx = X - m.x, dy = S.groundAt(X, m.y + 50) - Math.min(m.feet[0].y, m.feet[1].y); m.x += dx; m.y += dy; for (const f of m.feet) { f.x += dx; f.y += dy; } }
const mod = GM.STAGES[stage].mod, seen = new Map();
for (let i = 0; i < sec / dt; i++) {
  S.step(w, { mx: 0.6, my: 0, jump: false, fire: false, aimX: null, aimY: null }, dt); mod.step(w, dt); w.m.hp = w.m.hpMax;   // 自機は右へ押すだけ（無敵）
  if (i % 4 === 3) for (const e of w.enemies) if (e.type === kind && e.hp > 0 && e.plan && e.w) {   // 原作の 1 フレーム（60 Hz）ごと
    if (!seen.has(e)) seen.set(e, { born: i, d: [] }); seen.get(e).d.push(Math.hypot(e.x - e.plan.x, e.y - e.plan.y) / PX); } }
const med = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[b.length >> 1] : NaN; };
console.log(`# ${kind} ${stage} ${sec} 秒：機体ごとの計画との離れ方（px。最大・中央）と見えていたフレーム数`);
let all = [];
for (const [, q] of seen) { all = all.concat(q.d); console.log(`出たのは ${(q.born * dt).toFixed(1)} 秒  最大 ${Math.max(...q.d).toFixed(1)}  中央 ${med(q.d).toFixed(1)}  ${q.d.length} f`); }
console.log(`全部：${seen.size} 機  最大 ${all.length ? Math.max(...all).toFixed(1) : '—'}  中央 ${med(all).toFixed(1)}`);
