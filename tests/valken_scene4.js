// ヴァルケン 場面 4（アーク・ノバの外壁）の進行：エンジンの柱の当たり、時計、成功と失敗、大型機の攻撃が、書いたとおりに起きるか
//   node tests/valken_scene4.js
// 自機の動かし方は見ない（歩きと跳びは暫定値：ユーザーの決定）。自機は置いたままか、無敵で運ぶ
const S = require('../src/sim.js'); const VS = require('../src/vscene.js'); const dt = 1 / 240;
const { play } = require('./world.js');   // 画面と同じ道で世界を作る（設計の見直し 10）
function run(name, plan, T, ghost) { const w = play('v:4'), m = w.m; const s = w.st; w.ghost = !!ghost; const log = []; let st = {}, hp0 = m.hp, last = '';
  for (let t = 0; t < T && !s.next; t += dt) { plan(t, w, s, st); S.step(w, { mx: 0, aimX: m.x + 30, aimY: m.y }, dt); VS.step(w, dt); if (s.msg && s.msg !== last) { last = s.msg; log.push(s.f + ' ' + s.msg); } }
  console.log(name + '：' + (s.result === 'win' ? '成功' : s.result === 'fail' ? '失敗' : '終わらず') + '、次の場面 ' + s.next + '、' + s.f + ' フレーム、エンジン ' + s.count + '/4、自機の耐久 ' + Math.round(hp0 / w.dmgJ) + ' → ' + Math.round(S.hpN(w)) + '\n  ' + log.join('／')); return { w, s }; }
// 1. 柱の当たり：壊す前は柱の中が当たり、壊したあとは空き
{ const w = play('v:4'), s = w.st, q = s.d.engines[0], x = s.X((q.col[0] + q.col[2]) / 2), y = s.Y(200);
  const at = (px, py) => S.solidAt(s.X(px), s.Y(py)) ? 1 : 0, a = at(1090, 200); s.eng[0].hp = 0; S.felled(w, s.eng[0]); let f0 = s.f, gone = 0, done = 0; while (s.f - f0 < 400) { S.step(w, { mx: 0 }, dt); VS.step(w, dt); if (!gone && !at(1090, 200)) gone = s.f - f0; if (!done && !s.jobs.length) done = s.f - f0; }
  // 跡の形（検証 407.4。プ＋実）：柱とエンジンの上は空き、下に高さ 48 px の台（すそ 1040〜1136・上の面 1056〜1120、縦 560〜608）が残る
  const shape = [[1090, 200], [1090, 470], [1090, 550], [1090, 565], [1069, 572], [1060, 562], [1090, 600], [1050, 604], [1042, 594], [1132, 606]].map(q => at(...q)).join(''), ok = a && shape === '0001101101' && gone > 90 && done < 200;
  console.log((ok ? 'ok  ' : 'NG  ') + '1 基目：噴射の柱（地図の縦 200）は壊して ' + gone + ' f で空く。全部で ' + done + ' f。跡の形 ' + shape + '、数え ' + s.count); if (!ok) process.exitCode = 1; }
run('何もしない（無敵）', () => {}, 110, true);
run('30 秒目から 2 秒ごとにエンジンを 1 基ずつ壊す（無敵）', (t, w, s, st) => { const k = Math.floor((t - 30) / 2); if (k >= 0 && k < 4 && s.eng[k].hp > 0) { s.eng[k].hp = 0; S.felled(w, s.eng[k]); } }, 60, true);
run('3 基だけ壊す（無敵）', (t, w, s, st) => { if (t > 5) for (let k = 0; k < 3; k++) s.eng[k].hp = 0; }, 110, true);
{ const r = run('置いたまま 40 秒（被弾あり。大型機の腕）', () => {}, 40, false); }
{ const r = run('腕を壊してから 40 秒（被弾あり。本体の体当たり）', (t, w, s) => { if (s.arm && s.arm.hp > 0) s.arm.hp = 0; }, 40, false); }
{ const r = run('大型機を倒す（無敵）', (t, w, s) => { if (s.boss && s.boss.hp > 0 && t > 10) s.boss.hp = 0; }, 20, true); console.log('  倒したあと：場面は' + (r.s.next ? '終わった' : '続く') + '、敵の数 ' + r.w.enemies.filter(e => e.hp > 0).length + '（エンジン 4 基のはず）'); }
// 原作の寄せ方（検証 101 章。試作 275）：E70F は同じ位置で 0 ≦ v ＜ 1 だけ止め、−1 ＜ v ＜ 0 は負の向きへ進める。寄るは E6AF（半分ずつ）
{ const VM = require('../src/vmove.js'), T = VM.TOW.B0B4.x, r = [VM.towAxis(-0.611, 100.2, 100.7, T), VM.towAxis(0.5, 100.2, 100.7, T), VM.towAxis(0, 100, 140, T), VM.towAxis(-1, 100, 140, T), VM.seekAxis(1, 64), VM.towAxis(0, 140, 100, T), VM.towAxis(0, 100, 100, T)];
  const ok = Math.abs(r[0] + 0.705) < 0.001 && r[1] === 0 && Math.abs(r[2] - 0x1800 / 65536) < 1e-9 && Math.abs(r[3] + 1 - 0x3800 / 65536) < 1e-9 && r[4] === 1.5 && Math.abs(r[5] + 0x3800 / 65536) < 1e-9 && r[6] === 0;
  console.log((ok ? 'ok  ' : 'NG  ') + '寄せ方：同じ位置 v −0.611 → ' + r[0].toFixed(3) + '（実 −0.705）、v 0.5 → ' + r[1] + '、近づく ' + r[2].toFixed(4) + '、逆向き −1 → ' + r[3].toFixed(4) + '、寄る（差 64、v 1）→ ' + r[4] + '、速さ 0 で目標より右 → ' + r[5].toFixed(4) + '（戻す。検証 105.4）'); if (!ok) process.exitCode = 1; }
