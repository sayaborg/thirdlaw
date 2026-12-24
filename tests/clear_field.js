// 場を片づける係 clearField（検証 577.1。原作の 8 か所）と、飾りの数の限り（577.5）、場面 4 の腕（577.4）・場面 11 の飛ぶボス（577.2）の終わり
const S = require('../src/sim.js'), S2 = require('../src/stage2.js'), { play, frame, put, meet, GM } = require('./world.js'); let bad = 0;
const say = (ok, t) => { if (!ok) bad = 1; console.log((ok ? 'ok  ' : 'NG  ') + t); };
const org = S.clearField; let log = [];
S.clearField = (w, shots) => { w.enemies.push({ type: 'l2fly', x: w.m.x + 9, y: w.m.y, hp: 5, hp0: 5, pts: 100 }); w.shots.push({ x: w.m.x + 9, y: w.m.y, vx: 0, vy: 0, life: 1 }); const e = w.enemies.at(-1), q = w.shots.at(-1), n = w.carry.score.v, d = w.downs, b = w.blasts.length;
  org(w, shots); log.push((e.hp <= 0 ? '敵' : '') + (w.shots.includes(q) ? '' : '弾') + (w.carry.score.v === n && w.downs === d ? '' : '得点') + (w.blasts.length > b ? '' : '爆発なし')); };
const go = (w, n, at, until) => { const s = w.st; for (let f = 0; f < n && !(until && until(s)); f++) { w.m.hp = w.m.hpMax; if (at) put(w, s.X(at[0]), s.Y(at[1])); frame(w, {}); } return w.st; };
const T = [
  ['ステージ1 の最後の敵が出る', '敵弾', () => { const w = play('v:0', { enter: false }); w.ghost = 1; go(w, 9, [5270, 244], s => s.boss); }],
  ['ステージ2 のボスが出る・倒れる', '敵,敵', () => { const w = play('v:1', { enter: false }), s = w.st; w.ghost = 1; w.enemies = []; s.phase = 2; s.next = require('../src/data.js').STAGE2.objs.length - 1; s.camL = 11300; go(w, 30, [S2.OFF + 5520, 120], s => s.boss); s.boss.stages = []; s.boss.hp = 0; for (let f = 0; f < 9 && !s.clear; f++) S2.step(w, GM.DT); }],
  ['丸い部屋が出る', '敵弾', () => { const w = play('v:3', { enter: false }); w.ghost = 1; put(w, w.st.X(1611), w.st.Y(150)); go(w, 60, null, s => s.room); }],
  ['場面 7 の中ボスが出る・終わる', '敵弾,敵弾', () => { const w = play('v:7', { enter: false }); w.ghost = 1; const s = w.st; meet(w, s.todo.find(o => o.k === 0x30)); go(w, 9, [5470, 100], s => s.boss); go(w, 100); const b = s.boss; b.hp = 0; S.felled(w, b); go(w, 120); }],
  ['場面 10 の走る物が出る', '敵弾', () => { const w = play('v:10', { enter: false }); w.ghost = 1; meet(w, w.st.todo.find(o => o.k === 0x5C)); }],
  ['場面 14 の相手が倒れる', '敵', () => { const w = play('v:14', { enter: false }), s = w.st; w.ghost = 1; go(w, 60); s.ace.hp = 0; S.felled(w, s.ace); go(w, 20); }]];
for (const [n, want, run] of T) { log = []; run(); say(log.join() === want, n + '：' + (log.join() || '呼ばれない') + '（原作 ' + want + '）'); }
// 場面 4：腕は、本体が倒れて 64 f 後に倒れる
{ const w = play('v:4', { enter: false }), s = w.st; w.ghost = 1; go(w, 60); const a = s.arm; s.boss.hp = 0; S.felled(w, s.boss); let n = 0; for (; n < 200 && a.hp > 0; n++) go(w, 1); say(Math.abs(n - 65) <= 2, '場面 4 の腕：本体のあと ' + n + ' f（原作 66）'); }
// 場面 11：落ちる間は火に包まれ、輪も得点も出ない
{ const w = play('v:11', { enter: false }), s = w.st, b = s.boss; w.ghost = 1; go(w, 700); go(w, 200, null, () => b.ph === 0); const n0 = w.carry.score.v; b.hp = 0; S.felled(w, b); let fire = 0, ring = 0, n = 0; for (; n < 600 && b.hp > 0; n++) { go(w, 1); fire = Math.max(fire, w.loose.filter(o => o.pic === 'vnaptail').length); } go(w, 3); ring = w.blasts.filter(q => q.B.art === 'vcloud').length;
  say(fire >= 5 && !ring && w.carry.score.v === n0 && w.loose.some(o => o.shed), '場面 11 の飛ぶボス：' + n + ' f で落ち、炎は一度に ' + fire + '、輪 ' + ring + '、得点 ' + (w.carry.score.v - n0) + '（原作 198 f・輪なし・0）'); }
// 飾りの数：ヴァルケンだけ 33 まで
{ const most = id => { const w = play(id, { enter: false }); w.ghost = 1; w.enemies = []; for (let i = 0; i < 6; i++) S.blastAdd(w, 'v8', w.m.x + i, w.m.y); for (let i = 0; i < 40; i++) S.blastAdd(w, 'vmute', w.m.x, w.m.y); frame(w, {}); frame(w, {}); return w.blasts.filter(b => b.t).length; }; const a = most('v:4'), c = most('l2:1'); say(a === 5 && c === 46, 'いっぺんに輪 6 つと小さい爆発 40 を頼む：ヴァルケン ' + a + '（輪 4 つで 32、残り 1）、レイノス2 ' + c); }
process.exit(bad);
