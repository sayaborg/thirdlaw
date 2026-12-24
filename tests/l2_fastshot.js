// レイノス2 の、1 f に何度も進む敵の弾（試作 649。検証 627 章）：速さ・届く距離・威力の境の距離、速い弾が自機を飛びこさないこと、地形をすり抜ける弾
const S = require('../src/sim.js'), { play, frame, put } = require('./world.js'), GM = require('../src/game.js'), V = require('../src/vscene.js').kit.l2t, PX = S.L2_PX, FPS = 60; let bad = 0;
const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok  ' : 'NG  ') + t); }, near = (a, b, d) => Math.abs(a - b) <= d;
const w = play('l2:2', { enter: false }); frame(w, {}); w.ghost = 1;
// 記録 → 原作の [速さ px／f, 長さ f, 近の境 px, 中の境 px]（実。境は 回数 × 16）
for (const [rec, v, len, a, b, name] of [['06039164', 64, 10, 96, 144, '任務 1 のボスの光線'], ['060391C8', 272, 5.65, 80, 272, '任務 2 の門の銃'], ['06039218', 32, 10, 80, 176, '任務 4 の強い機体'], ['06039434', 32, 12.5, 48, 128, 'QZ の機関砲'], ['060390EC', 16, 40, 32, 64, '（回数の無い記録）']]) {
  w.shots = []; V.l2shot(w, rec, w.m.x, w.m.y + 200 * PX, 0); const q = w.shots[0], sp = Math.hypot(q.vx, q.vy) / PX / FPS;
  ok(near(sp, v, 0.01) && near(q.life * FPS, len, 0.05) && near(q.wdB[0] * sp, a, 0.5) && near(q.wdB[1] * sp, b, 0.5), name + '：' + sp.toFixed(0) + ' px／f・' + (q.life * FPS).toFixed(1) + ' f・境 ' + q.wdB.map(k => Math.round(k * sp)) + ' px（原作 ' + v + '・' + len + '・' + a + ',' + b + '）'); }
// 自機のまん中へ、離す距離を 1 px ずつ変えて門の弾を撃つ：どの距離でも 1 度は当たる
{ let miss = 0, n = 0; for (let d = 80; d < 352; d += 7) { w.shots = []; w.ghost = 0; w.m.hp = w.m.hpMax; w.m.iframe = 0; const y = w.m.y; V.l2shot(w, '060391C8', w.m.x - d * PX, y, 0, { solidFrom: Infinity }); let hit = false;
    for (let f = 0; f < 6; f++) { frame(w, {}); if (w.shots.some(q => q.hit)) hit = true; } n++; if (!hit) miss++; } w.ghost = 1; ok(!miss, '門の弾は、' + n + ' とおりの距離のどれでも自機を飛びこさない（外れ ' + miss + '）'); }
// 地形：skim の弾は地面を抜けて進み、入る所と出る所で火花。ふつうの弾は地面で止まる
{ const fly = o => { w.shots = []; let sp = 0; V.l2shot(w, '060391C8', w.m.x + 60 * PX, w.m.y + 20 * PX, -Math.PI / 2, o); const q = w.shots[0]; for (let k = 0; k < 4; k++) { GM.tick(w, {}); sp += w.m.ev.filter(e => e[0] === 'spark' && e[3] === 'wall').length; } return [w.shots.includes(q), sp]; };
  const [a, n] = fly({ solidFrom: Infinity, skim: 1 }), [b] = fly({}); ok(a && n >= 1 && !b, '門の弾は地形をすり抜け、出入りで火花（' + n + ' 個）。すり抜けの欄が無ければ地形で止まる'); }
// 画面の外でも消えない（検証 628.1）：横 984・縦 960 px 離れた門からの弾が自機に届く
{ const far = o => { w.shots = []; w.ghost = 0; w.m.hp = w.m.hpMax; w.m.iframe = 0; const dx = 984 * PX, dy = 960 * PX; V.l2shot(w, '060391C8', w.m.x - dx, w.m.y + dy, -Math.atan2(dy, dx), { solidFrom: Infinity, ...o }); let hit = false; for (let f = 0; f < 7; f++) { frame(w, {}); if (w.m.hp < w.m.hpMax) hit = true; } w.ghost = 1; return hit; };
  const a = far({ box: null }), b = far({}); ok(a && !b, '遠くの門（横 984・縦 960 px）からの弾：' + (a ? '届く' : '届かない') + '（画面の外で消える弾なら ' + (b ? '届く' : '届かない') + '）'); }
process.exit(bad ? 1 : 0);
