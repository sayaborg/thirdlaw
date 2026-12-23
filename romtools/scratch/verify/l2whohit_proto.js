// 試作：レイノス2 の敵の誘導弾と敵の弾が、味方・自機の誘導弾・自機の盾に当たるか（検証 414 章）
// 使い方：node romtools/scratch/verify/l2whohit_proto.js   （誘導弾は l2msl と同じ欄の物を的の所へ置く）
const { play, frame, put } = require('../../../tests/world.js'), A = require('../../../src/sim.js'), PX = A.PXM;
const mid = t => { const b = A.enBox(t); return b ? [t.x + (b[0] + b[2]) / 2, t.y + (b[1] + b[3]) / 2] : [t.x, t.y]; }, foot = m => Math.min(...m.feet.map(t => t.y));
const msl = (w, x, y) => { const e = { type: 'l2fly', ext: 1, h: 'msl', par: 0, hp: 1, hp0: 1, hb: A.pxBoxes([4 * PX, 4 * PX], 1), x, y, vx: 0, vy: 0, ly: 1, age: 0, pts: 0, glw: 0, k7: 100, turn: 9, face: 1, pw: [528, 42, "s8", "2e"], ph: 'free', col: '#fff' }; w.st.act.push(e); w.enemies.push(e); return e; };
for (const st of ['l2:2']) { const w = play(st), s = w.st; let T = [];
  for (let f = 0; f < 1500 && !T.length; f++) { w.m.hp = 1e9; frame(w, { mx: 1 }); T = [...(s.mine || []), ...(s.cars || [])].filter(e => e.hp > 0); }
  if (!T.length) { console.log(st, '味方が出なかった'); continue; }
  for (const t of T.filter((e, i) => T.findIndex(q => q.h === e.h) === i)) { for (let f = 0; f < 90; f++) { put(w, t.x + 60 * PX, t.y + 40 * PX); w.m.hp = 1e9; frame(w, {}); }   // 遠いと画面の外で消えるので、自機をそばへ置く。撃ち落とされないように誘導弾の耐久は毎 f 戻す
  const [x, y] = mid(t), q = msl(w, x, y), h0 = t.hp; let n = 0;
  for (; n < 40 && q.hp > 0; n++) { if (q.ph !== 'blast') { [q.x, q.y] = mid(t); q.vx = q.vy = 0; } q.hp = 1e9; w.m.hp = 1e9; w.shots.length = 0; frame(w, {}); }
  console.log(st, '味方', t.h || t.role, 'に誘導弾を', n, 'f 重ねた：耐久', h0, '→', t.hp, q.ph === 'blast' ? '爆発に変わった' : q.hp > 0 ? '通りぬけた' : '消えた'); } }
for (const sh of [true, false]) { const w = play('l2:1'), m = w.m, s = w.st, inp = () => ({ shield: sh, aimX: m.x + m.facing * 14, aimY: m.y }); s.todo.forEach(t => { t.done = 1; });
  for (let f = 0; f < 120; f++) { s.act = []; w.enemies.length = 0; w.shots.length = 0; frame(w, inp()); }
  const q = msl(w, m.x + m.facing * 60 * PX, foot(m) + 25 * PX), h0 = m.hp, s0 = m.wv.sh.hp; q.vx = -m.facing * 3; let r = 0; const y0 = q.y;   // 前から水平に 3 px／f で飛んで来る
  for (let f = 0; f < 60; f++) { if (q.ph !== 'blast') { q.y = y0; q.vy = 0; } const a = m.hp; frame(w, inp()); if (m.hp < a) r++; }
  console.log('盾を', sh ? '構える' : '構えない', '、前から高さ 25 px に誘導弾：自機の減り', +((h0 - m.hp) / A.kitJ(m)).toFixed(1), '（', r, 'f ）盾の減り', s0 - m.wv.sh.hp, q.ph); }
{ const w = play('l2:1'), m = w.m; for (let f = 0; f < 90; f++) frame(w, {}); m.wv = A.l2Arms(['MSL.45-A']); w.shots.length = 0; frame(w, { fire: true, aimX: m.x + 30, aimY: m.y + 30 }); const b = w.shots.find(q => q.own); let n = 0;
  for (; n < 30 && w.shots.includes(b); n++) { w.shots.push({ x: b.x, y: b.y, vx: b.vx, vy: b.vy, life: .05, big: 0, own: 0, dmg: 10 }); frame(w, {}); } console.log('自機の誘導弾に敵の弾を', n, 'f 重ねた：', w.shots.includes(b) ? '残っている' : '消えた'); }
