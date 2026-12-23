// 試作：配置表（置き場）の行を 1 つずつ訪ねて、行ごとに「出た・出たが何も生まれない・訪ねても出ない」を分ける（検証 387 章）。
//  自機は無敵で、SP px／f で行の横へ運ぶ（画面は自分で追う）。着いたら左右 ±80 px を STAY f 行き来する。済んだ敵は倒して枠を空ける。訪ねても出ない行は、最後にもう 1 周だけ訪ねる。
//  「生まれない」＝済みの印が立った f に、敵・飾り・面の物のどれも増えない。命令の行（L2 の L・M・S）は除く。
// 使い方：node … 面 [面 …]   場面をまたいで次へ進む物は見ない（その面の配置表だけ）
const { play, frame, put, GM } = require('../../../tests/world.js'), { gameUnits } = require('../../../src/sim.js'), SP = 6, STAY = 200, MAX = 200000;
for (const id of process.argv.slice(2)) { const w = play(id, { enter: false }), PX = gameUnits(id.split(':')[0]).px, s = w.st; w.ghost = 1; for (let f = 0; f < 5; f++) frame(w, {});
  const l2 = id.startsWith('l2'), ob = !s.todo && s.d.objs, T = ob ? ob.map((o, i) => ({ k: o[0].toString(16), x: o[1], y: o[2], ok: () => s.done.has(i) })) : (s.todo || []).map(t => t.o ? { k: t.o[7] || t.o[2], cmd: 'LMS'.includes(t.o[2]), x: t.o[0], y: t.o[1], ok: () => !!t.done, need: t.o[9] } : { k: t.k.toString(16), x: t.x, y: t.y, ok: () => !!t.done });
  const seen = new WeakSet(), cnt = () => { let n = 0; for (const e of [...w.enemies, ...(w.deco || []), ...(s.act || []), ...(s.gens || [])]) if (!seen.has(e)) { seen.add(e); n++; } return n; }; cnt();
  let f = 0, tgt = null, t0 = 0, note = '';
  for (const r of T) r.v = 0, r.was = r.ok(), r.n = r.was ? '始めから' : null;
  const step = () => { w.m.hp = 1e9; w.m.vx = w.m.vy = 0; frame(w, {}); f++; const born = cnt(), now = T.filter(r => !r.was && r.ok()); for (const r of now) { r.was = 1; r.n = born ? '出た' : '生まれない'; r.f = f; } };
  while (f < MAX) { if (!tgt) { tgt = T.filter(r => !r.was && r.v < 2 && !r.cmd).sort((a, b) => a.v - b.v || Math.hypot(a.x - s.mx(w.m.x), a.y - s.my(w.m.y)) - Math.hypot(b.x - s.mx(w.m.x), b.y - s.my(w.m.y)))[0]; if (!tgt) break; t0 = 0; }
    const px = s.mx(w.m.x), py = s.my(w.m.y), gx = tgt.x + (t0 ? 80 * Math.sin(t0 / 30) : 0), dx = Math.max(-SP, Math.min(SP, gx - px)), dy = Math.max(-SP, Math.min(SP, tgt.y - py)); put(w, w.m.x + dx * PX, w.m.y - dy * PX); step();
    if (t0 || Math.abs(gx - px) < SP + 1 && Math.abs(tgt.y - py) < SP + 1) t0++; else if (++tgt.far > 4000) { tgt.v = 9; tgt = null; continue; } tgt.far = tgt.far || 0;
    if (t0 > STAY || tgt.was && t0 > 5) { if (!tgt.was) { tgt.v++; tgt.cam = [s.camL | 0, s.camT | 0]; } tgt = null; for (const e of [...w.enemies, ...(s.act || [])]) if (e.hp > 0 && !e.ally && !e.inv) e.hp = 0; }
    if (s.clear || s.lost) { note = s.clear ? 'クリア' : '失敗：' + s.lost; s.lost = null; if (s.clear) { s.clear = 0; if (++s.cl9 > 99) break; s.cl9 = s.cl9 || 0; } } }
  const C = {}; for (const r of T) if (!r.cmd) { const k = r.n || '出ない'; (C[k] = C[k] || {})[r.k] = (C[k][r.k] || 0) + 1; }
  console.log('#', id, '行', T.length, 'f', f, note, JSON.stringify(C)); for (const r of T) if (!r.cmd && (!r.n || r.n === '生まれない')) console.log('  ', r.n || '出ない', r.k, r.x, r.y, r.need ? '条件 ' + JSON.stringify(r.need) : '', '着いた時の画面', r.cam ? r.cam.join(',') : '着けない'); }
