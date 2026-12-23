// レイノス2 の任務 5・6 の大きい敵（R16・R20）の攻撃の段（検証 376.1）：攻撃の間は止まり、7 方向の銃も切れる。子の物体は腕の範囲で出る
const S = require('../src/sim.js'), VS = require('../src/vscene.js'), { play, frame, put } = require('./world.js'); let ng = 0; const say = (ok, t) => { console.log(t + (ok ? '' : '　NG')); if (!ok) ng++; };
const go = (n, back) => { /* 自機はその場に止める：敵は画面の外へ出るたびに自機の方を向いて戻る */ const w = play('l2:6', { enter: false }), s = w.st, m = w.m; w.ghost = 1; VS.kit.l2t.l2free(s, 1); const o = s.d.l2.sp.find(q => q[7] === 'r16'), log = [], kids = []; put(w, s.X(o[0] - 60), s.Y(o[1])); VS.cam(w, true); s.todo.forEach(q => { if (q.o !== o) q.done = 1; }); let mx = m.x; const my = m.y; let e = null, cur = null, flowAt = 0, first = [];
  for (let i = 0; i < n; i++) { frame(w, { mx: 0, aimX: m.x + 10, aimY: m.y }); m.hp = m.hpMax; e = e || s.act.find(q => q.h === 'r16'); if (!e) continue; e.hp = e.hp0 || e.hp;
    const sh = w.shots.filter(q => !q.own && q.rec === '06039308' && !q.seen); for (const q of sh) q.seen = 1; const fan = sh.filter(q => Math.hypot(q.x - e.x, q.y - e.y) < 90 * S.gameUnits('l2').px).length;
    if (e.ph === 'atk') { if (!cur) log.push(cur = { n: 0, x: e.x, y: e.y, moved: 0, fan: 0, kind: null, msl: 0 }); cur.n++; if (e.x !== cur.x || e.y !== cur.y) cur.moved = 1; cur.fan += fan; const ml = s.act.filter(q => q.h === 'msl').length; if (ml > (cur.ml || 0) && !cur.at) { cur.at = cur.n; cur.kind = 'msl'; } if (e.nA > 0) cur.kind = 'aim'; if (e.kid) { if (!cur.kid) { cur.kid = 1; kids.push([e.kid.vx * e.face, -e.kid.vy, e.kid]); } cur.kind = 'kid'; } cur.ml = ml; }
    else { cur = null; if (e.ph === 'flow' && e.was !== 'flow') { flowAt = i; e.gun1 = 0; } if (fan && !e.gun1) { e.gun1 = 1; first.push(i - flowAt); } }
    e.was = e.ph; if (back && e.ph === 'pause') mx = e.x - e.face * 100 * S.gameUnits('l2').px; m.x = mx; m.y = my; m.vx = m.vy = 0; w.shots = w.shots.filter(q => q.own || q.age < 2); }
  return { log, kids, first }; };
const A1 = go(60 * 90), by = k => A1.log.slice(0, -1).filter(q => q.kind === k), ns = k => [...new Set(by(k).map(q => q.n))];
say(by('msl').length > 0 && ns('msl').every(n => n >= 156 && n <= 157), 'R16 の誘導弾：' + by('msl').length + ' 回、止まっていた ' + ns('msl').join('・') + ' f（原作 構え 12 ＋ 144）、撃った f ' + [...new Set(by('msl').map(q => q.at))].join('・'));
say(by('aim').length > 0, 'R16 の狙い撃ち：' + by('aim').length + ' 回、止まっていた ' + ns('aim').join('・') + ' f（原作 3 発で約 102）');
say(by('kid').length > 0 && ns('kid').every(n => n >= 60), 'R16 の子の物体：' + by('kid').length + ' 回、止まっていた ' + ns('kid').join('・') + ' f（原作 腕を回す f ＋ 76〜93）');
say(A1.log.every(q => !q.moved && !q.fan), 'R16：攻撃 ' + A1.log.length + ' 回の間、' + (A1.log.some(q => q.moved) ? '動いた' : '動かない') + '、7 方向の銃 ' + A1.log.reduce((a, q) => a + q.fan, 0) + ' 発（原作 0）');
say(A1.first.length > 0 && A1.first.every(n => n >= 101), 'R16：流れ始めから最初の 7 方向の銃まで ' + Math.min(...A1.first) + ' f 以上（原作 待ち 101 f のあと、3 px／f 以下になった f）');
const B = go(60 * 90, 1), ab = B.kids.map(q => Math.round(Math.atan2(q[1], q[0]) * 1024 / (2 * Math.PI))), R = [-340, 284], ang = A1.kids.map(q => Math.round(Math.atan2(q[1], q[0]) * 1024 / (2 * Math.PI)));
say(ang.length > 0 && ang.every(a => a >= R[0] - 1 && a <= R[1] + 1) && A1.kids.every(q => Math.abs(Math.hypot(q[0], q[1]) - 16) < 0.01), 'R16 の子の物体の向き ' + ang.join('・') + '／1024 周（原作 −340〜284 に切る。速さ 16 px／f）');
say(ab.length > 0 && ab.every(a => a === R[0] || a === R[1]), '自機が真後ろにいる時の子の物体の向き ' + ab.join('・') + '／1024 周（範囲の端で出る。自機へまっすぐは飛ばない）');
process.exitCode = ng ? 1 : 0;
{ const done = A1.kids.filter(q => q[2].hp <= 0), bad = done.filter((q, i) => Math.abs(q[2].arm - Math.atan2(q[1], q[0]) * 1024 / (2 * Math.PI) - 512) > 1.5 || q[2].vart !== 'l2_6_r16b');   // 撃ち出した腕の絵は、飛ぶ向きを向き、止まっている間に半周して戻る（試作 440。$060A26B4）
  say(done.length > 0 && !bad.length, 'R16 の撃ち出した腕：' + done.length + ' 回、どれも半周して戻った（違う ' + bad.length + '）'); }
