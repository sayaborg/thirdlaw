// ヴァルケン 場面 4（アーク・ノバの外壁）の進行：エンジンの柱の当たり、時計、成功と失敗、大型機の攻撃が、書いたとおりに起きるか
//   node tests/valken_scene4.js
// 自機の動かし方は見ない（歩きと跳びは暫定値：ユーザーの決定）。自機は置いたままか、無敵で運ぶ
const S = require('../src/sim.js'); const VS = require('../src/vscene.js'); const dt = 1 / 240;
function run(name, plan, T, ghost) { S.setWorld(S.G0); S.setEnemies([]); const w = S.newWorld(), m = w.m; const s = VS.init(w, 4); w.ghost = !!ghost; const log = []; let st = {}, hp0 = m.hp, last = '';
  for (let t = 0; t < T && !s.next; t += dt) { plan(t, w, s, st); S.step(w, { mx: 0, aimX: m.x + 30, aimY: m.y }, dt); VS.step(w, dt); if (s.msg && s.msg !== last) { last = s.msg; log.push(s.f + ' ' + s.msg); } }
  console.log(name + '：' + (s.result === 'win' ? '成功' : s.result === 'fail' ? '失敗' : '終わらず') + '、次の場面 ' + s.next + '、' + s.f + ' フレーム、エンジン ' + s.count + '/4、自機の耐久 ' + Math.round(hp0 / w.dmgJ) + ' → ' + Math.round(S.hpN(w)) + '\n  ' + log.join('／')); return { w, s }; }
// 1. 柱の当たり：壊す前は柱の中が当たり、壊したあとは空き
{ S.setWorld(S.G0); S.setEnemies([]); const w = S.newWorld(), s = VS.init(w, 4), q = s.d.engines[0], x = s.X((q.col[0] + q.col[2]) / 2), y = s.Y(200);
  const a = !!S.solidAt(x, y); s.eng[0].hp = 0; for (let i = 0; i < 8; i++) { S.step(w, { mx: 0 }, dt); VS.step(w, dt); } const b = !!S.solidAt(x, y);
  console.log('1 基目の噴射の柱（地図の縦 200）：壊す前 ' + (a ? '当たり' : '空き') + ' → 壊したあと ' + (b ? '当たり' : '空き') + '、数え ' + s.count); }
run('何もしない（無敵）', () => {}, 110, true);
run('30 秒目から 2 秒ごとにエンジンを 1 基ずつ壊す（無敵）', (t, w, s, st) => { const k = Math.floor((t - 30) / 2); if (k >= 0 && k < 4 && s.eng[k].hp > 0) s.eng[k].hp = 0; }, 60, true);
run('3 基だけ壊す（無敵）', (t, w, s, st) => { if (t > 5) for (let k = 0; k < 3; k++) s.eng[k].hp = 0; }, 110, true);
{ const r = run('置いたまま 40 秒（被弾あり。大型機の腕）', () => {}, 40, false); }
{ const r = run('腕を壊してから 40 秒（被弾あり。本体の体当たり）', (t, w, s) => { if (s.arm && s.arm.hp > 0) s.arm.hp = 0; }, 40, false); }
{ const r = run('大型機を倒す（無敵）', (t, w, s) => { if (s.boss && s.boss.hp > 0 && t > 10) s.boss.hp = 0; }, 20, true); console.log('  倒したあと：場面は' + (r.s.next ? '終わった' : '続く') + '、敵の数 ' + r.w.enemies.filter(e => e.hp > 0).length + '（エンジン 4 基のはず）'); }
