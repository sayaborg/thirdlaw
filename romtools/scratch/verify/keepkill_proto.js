// 試作：自機を置いたまま、出て 60 f たった、画面のそばの敵を倒し続け、新しく出た敵の数と時刻を種類ごとに書く（検証 456 章。実機は vkeepkill.py・lykeepkill.py）。使い方：node keepkill_proto.js f数 回数 面…
const { play, GM } = require('../../../tests/world.js'), A = require('../../../src/sim.js'), [N, K, ...ids] = process.argv.slice(2);
for (const id of ids) { const T = {}, first = {}; let cam;
  for (let k = 0; k < +K; k++) { const w = play(id, { enter: false }), s = w.st, on = new Map(); w.ghost = 1; if (s.seed != null) s.seed += k * 7919;
    for (let f = 0; f < +N && !s.next && !w.over; f++) { for (let i = 0; i < 4; i++) GM.tick(w, {}); w.m.hp = w.m.hpMax;
      for (const e of w.enemies.slice()) { if (e.hp <= 0) continue; if (!on.has(e)) { on.set(e, f); if (f) { const n = e.type + (e.art && e.art !== e.type ? '/' + e.art : ''); (T[n] = T[n] || Array(+K).fill(0))[k]++; (first[n] = first[n] || []).push(f); } } else if (f - on.get(e) >= 60 && !e.inv && !e.ally && Math.abs(s.mx(e.x) - s.camL - 160) < 260 && Math.abs(s.my(e.y) - s.camT - 120) < 220) A.harmEn(w, e, 1e12); } cam = [Math.round(s.camL), Math.round(s.camT)]; } }
  console.log(id, 'カメラ', cam, Object.entries(T).map(([n, q]) => n + ' ' + q.join('・') + ' 回（始め ' + first[n].slice(0, 3) + '）').join('  ')); }
