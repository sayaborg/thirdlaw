// 試作：レイノスの番人・障壁を生かしたまま、右へ押し続けて通り抜けられるかを見る（検証 400 章）。床では歩き、つかえたら跳ぶ・噴く。縦は固定しない
//  使い方：node romtools/scratch/verify/lyblock_proto.js
const { play, frame, put } = require('../../../tests/world.js'), S = require('../../../src/sim.js');
const CASES = [['l:6a', w => w.st.boss, -220, -40], ['l:6a', w => w.st.boss, -220, -160], ['l:8c', w => w.enemies.find(e => e.kind === 'barrier' || e.lk === 'barrier' || e.pk === 'barrier' || e.type === 'lybarrier'), -160, 0]];
for (const [st, find, dx, dy] of CASES) { const w = play(st, { enter: false }), s = w.st, m = w.m; w.ghost = 0; let e = find(w);
  if (!e && st === 'l:8c') { const D = s.d.placed || []; const i = D.findIndex(q => /AB5E/i.test(JSON.stringify(q))); console.log('障壁の置き場', JSON.stringify(D[i]), '全部', D.length); if (i >= 0) { const q = D[i], n = q.filter(v => typeof v === 'number'); put(w, s.X(n[0] - 160), s.Y(n[1])); for (let f = 0; f < 60 && !e; f++) { m.hp = m.hpMax; frame(w, {}); e = w.enemies.find(k => /barrier/.test([k.kind, k.type, k.pk, k.lk].join())); } } }
  if (!e) { console.log(st, '相手が見つからない', Object.keys(s).join(',').slice(0, 200), w.enemies.slice(0, 5).map(q => [q.type, q.kind].join('/')).join(' ')); continue; }
  const ex = s.mx(e.x), ey = s.my(e.y), hp = e.hp; put(w, e.x + dx * S.GAME_U.l.px, s.Y(ey + dy)); let hi = -1e9, last = 0, stuck = 0;
  for (let f = 0; f < 1500; f++) { m.hp = m.hpMax; if (e.hp > 0) e.hp = hp; const x = s.mx(m.x); stuck = x > last + 0.3 ? 0 : stuck + 1; last = Math.max(last, x); frame(w, { mx: 1, jump: stuck > 30 && stuck % 60 < 30, jumpPressed: stuck > 30 && stuck % 60 === 31, boost: stuck > 30 && stuck % 60 < 50 }); hi = Math.max(hi, s.mx(m.x)); if (s.next) { console.log('  次の面へ', s.next, 'f', f); break; } }
  console.log(st, '相手の横', Math.round(ex), '縦', Math.round(ey), '自機の始め', Math.round(ex + dx), Math.round(ey + dy), '→ いちばん右', Math.round(hi), '終わり', Math.round(s.mx(m.x)), Math.round(s.my(m.y)), 'カメラ左', Math.round(s.camL), '相手の耐久', e.hp); }
