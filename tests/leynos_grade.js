// レイノスの難しさ（NORMAL・HARD・HYPER。検証 332.4・403.2。試作 661）。node tests/leynos_grade.js
const { play, frame, sow } = require('./world.js'), A = require('../src/sim.js'), K = require('../src/leynos1.js').kit, GM = require('../src/game.js');
let ng = 0; const say = (ok, t) => { if (!ok) ng++; console.log((ok ? 'ok  ' : 'NG  ') + t); };
const names = GM.GAMES.l.grade, G = [0, 1, 2];
say(names.length === K.GRADE.length && !GM.GAMES.v.grade && !GM.GAMES.l2.grade, '難しさを選ぶのはレイノスだけ：' + names.join('・'));
{ // 出る敵の数：面の始めから 40 秒、何もしない（種 4 つの合計）
  const n = G.map(grade => { let c = 0; for (let i = 0; i < 4; i++) { const w = play('l:1', { enter: false, grade }), seen = new Set(); sow(w, i + 1); w.ghost = 1; for (let f = 0; f < 2400; f++) { frame(w, {}); for (const e of w.enemies) if (!e.ally) seen.add(e); } c += seen.size; } return c; });
  say(n[0] < n[1] && n[1] < n[2], '1 面目の 40 秒に出る敵（種 4 つの合計）：' + n.join(' → ')); }
{ // 撃つ拍子は面と段で決まる（$FB26）
  const b = G.map(grade => ['l:1', 'l:6a', 'l:8a'].map(id => play(id, { enter: false, grade }).st.beat));
  say(JSON.stringify(b) === '[[63,31,47],[63,47,31],[47,31,15]]', '撃つ拍子（1・6・8 面目）：' + JSON.stringify(b)); }
{ // 番人の耐久力。表に無い物（味方の艦など）は段で変わらない
  const hp = (id, grade) => { const e = play(id, { enter: false, grade }).st.boss; return Math.round(e.hp / A.needHp('l', 0)) - 1; };
  const t = ['l:3', 'l:4c', 'l:6a', 'l:7b'].map(id => G.map(g => hp(id, g)));
  say(JSON.stringify(t) === '[[33,33,49],[43,43,73],[64,64,80],[116,116,116]]', '番人の耐久力（3・4c・6a・7b）：' + JSON.stringify(t));
  const w = G.map(g => play('l:2', { enter: false, grade: g }).st.land.hp); say(new Set(w).size === 1, '味方の艦の耐久力は同じ'); }
process.exitCode = ng ? 1 : 0;
