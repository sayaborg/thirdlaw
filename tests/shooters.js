// 撃つはずの物が 1 発も撃たなくなっていないかを、全部の面を動かして見る（検証 380・381。試作 405）。ステージ2 の射出機と場面 8 の護衛は、途中の版で撃たなくなったのに、どの試験にも出なかった
//  自機を物の左右 90 px へ順に運び（STAY f とどまって次へ）、弾を、出た f に NEAR px 以内にいる種類の物と数える。1 種類しかいなければ確か（sure）、何種類かいればどれかの物（may）。表に入れるのは確かな物だけ、NG にするのは may も 0 の物。もとは検証の道具 romtools/scratch/verify/census_proto.js
//  表 tests/shooters.txt の種類（面と種類の名前）が、どれも 1 発以上撃つこと。種類を足した・名前を変えた時は node tests/shooters.js 作品: --write で表の行を作り直す
//   node tests/shooters.js v:｜l:｜l2: [--write]
const fs = require('fs'), A = require('../src/sim.js'), { sow, play, frame, put, GM } = require('./world.js');
const P = process.argv[2], N = 5000, SP = 3, RG = 600, STAY = 420, NEAR = 60, SURE = 3, R = {}, FILE = __dirname + '/shooters.txt';   // SURE：表に入れる弾の数の下限（1〜2 発の種類は、偶然がありうる）
const L = fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8').split('\n').filter(Boolean) : [], mine = L.filter(k => k.startsWith(P));
// 弾の出方は、わずかな位置の違いで変わる（敵がねらう向き・味方の弾が当たる順）。1 回で撃たなかった種類が残る面は、近づく側とそばにいる長さを変えて、もう 11 回まで動かして数を足す
//  乱数の種も回ごとに替える（くじで出る種類は、1 通りの種では来ないことがある）
const WAYS = [0, 1, 2].flatMap(k => [[1, STAY], [-1, STAY], [1, STAY / 2], [1, STAY / 3]].map((q, i) => [...q, 4 * k + i]));
function census(id, [side0, stay, n]) { const w = play(id, { enter: false }); if (n && w.st) sow(w, 1000 + 7919 * n);
  const PX = A.gameUnits(GM.STAGES[id].game).px, st = new Map(), seen = new WeakSet(); let tgt = null, t0 = 0, side = side0, f = 0; w.ghost = true;
  const name = e => id + ' ' + e.type + (e.k7 != null ? ':' + (+e.k7).toString(16) : e.k != null && e.k !== e.type ? ':' + (typeof e.k === 'number' ? e.k.toString(16) : e.k) : '') + (e.kind && e.kind !== e.type ? ':' + e.kind : '') + (e.h ? ':' + e.h : '') + (e.ally ? '(味方)' : '');
  for (; f < N; f++) { w.m.hp = 1e9; const E = w.enemies.filter(e => isFinite(e.x));
    for (const e of E) { if (!st.has(e)) st.set(e, { n: name(e), done: 0 }); }
    if (tgt && (tgt.hp <= 0 || !w.enemies.includes(tgt) || f - t0 > stay)) { const q = st.get(tgt); if (q) q.done = 1; if (!tgt.ally && !tgt.hard && !A.isThru(tgt) && tgt.hp > 0) tgt.hp = 0; tgt = null; }
    if (!tgt) { const L = E.filter(e => e.hp > 0 && !st.get(e).done && Math.abs(e.x - w.m.x) < RG * PX).sort((a, b) => Math.abs(a.x - w.m.x) - Math.abs(b.x - w.m.x)); if (L[0]) { tgt = L[0]; t0 = f; side = -side; } }
    const gx = tgt ? tgt.x + (((f - t0) / 210 | 0) % 2 ? side : -side) * 90 * PX : w.m.x + 200 * PX, gy = tgt ? tgt.y : w.m.y, dx = A.clamp(gx - w.m.x, -SP * PX, SP * PX), dy = A.clamp(gy - w.m.y, -SP * PX, SP * PX);
    put(w, w.m.x + dx, w.m.y + dy); w.m.vx = 0; w.m.vy = 0;
    frame(w, {});
    for (const q of w.shots) { if (seen.has(q)) continue; seen.add(q); if (q.own && !q.ally && q.mine) continue; const by = new Set(w.enemies.filter(e => st.has(e) && Math.hypot(e.x - q.x, e.y - q.y) < NEAR * PX).map(e => st.get(e).n)); for (const k of by) { const r = R[k] = R[k] || { may: 0, sure: 0 }; r.may++; if (by.size === 1) r.sure++; } }
    if (w.st && (w.st.clear || w.st.lost)) { w.st.lost = null; if (w.st.clear) break; } } }
for (const id of Object.keys(GM.STAGES)) { if (!id.startsWith(P) || id[0] === 't' || GM.STAGES[id].has === false) continue; const want = mine.filter(k => k.startsWith(id + ' '));
  for (const way of WAYS) { census(id, way); if (want.every(k => R[k])) break; } }
const now = Object.keys(R).filter(k => R[k].sure >= SURE);
if (process.argv[3] === '--write') { fs.writeFileSync(FILE, [...L.filter(k => !k.startsWith(P)), ...now].sort().join('\n') + '\n'); console.log(P + ' ' + now.length + ' 種類を書いた'); process.exit(0); }
const dead = mine.filter(k => !R[k]), add = now.filter(k => !mine.includes(k));
console.log(P + ' 撃つ種類 ' + mine.length + '、1 発も撃たなかった種類 ' + dead.length + (dead.length ? '：' + dead.join('、') + '　NG' : '') + (add.length ? '（表に無い撃つ種類：' + add.join('、') + '）' : ''));
process.exitCode = dead.length || !mine.length ? 1 : 0;
