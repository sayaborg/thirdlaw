// 試作：物の種類ごとに、物理の体（e.w。地形に当たる）を持つかを全部の面で拾う（検証 386 章）。自機は右へ運ぶ（census_proto.js と同じ考え。ここは種類の一覧だけ）。
// 使い方：node … [面の頭] [f 数 7000]
const { play, frame, put, GM } = require('../../../tests/world.js'), { gameUnits } = require('../../../src/sim.js'), P = process.argv[2] || '', N = +process.argv[3] || 7000, R = {};
for (const id of Object.keys(GM.STAGES)) { if (!id.startsWith(P) || id[0] === 't') continue; const w = play(id, { enter: false }), PX = gameUnits(id.split(':')[0]).px; w.ghost = 1;
  for (let f = 0; f < N; f++) { w.m.hp = 1e9; if (f % 2) put(w, w.m.x + 3 * PX, w.m.y + Math.sin(f / 200) * PX); w.m.vx = w.m.vy = 0; try { frame(w, {}); } catch (e) { console.log(id, e.message); break; }
    for (const e of w.enemies) { const k = [e.type, e.kind, e.k7 != null ? 'k' + (+e.k7).toString(16) : '', e.pset !== e.type ? e.pset : ''].filter(Boolean).join('/') + (e.ally ? '(味方)' : ''); const r = R[k] = R[k] || { body: 0, plan: 0, s: new Set() }; r.s.add(id); if (e.w) r.body = 1; if (e.plan) r.plan = 1; }
    if (w.st && w.st.clear) break; if (w.st) w.st.lost = null; } }
for (const b of [1, 0]) { console.log(b ? '# 体あり' : '# 体なし'); for (const k of Object.keys(R)) if (R[k].body === b) console.log(k, R[k].plan ? '計画' : '', [...R[k].s].join(' ')); }
