// 試作：全部の敵の耐久を毎 f 始めの値に戻し（倒れない）、自機は撃たず、無敵で右へ進み続ける（つかえたら跳ぶ・噴く。無重力の面は上下にも動く）。成功・次の面・失敗になるかを見る（検証 400 章）
//  使い方：node romtools/scratch/verify/nokill_proto.js f数 面…
const { play, frame } = require('../../../tests/world.js'), N = +process.argv[2];
for (const st of process.argv.slice(3)) { let w; try { w = play(st, {}); } catch (e) { console.log(st, '作れない', e.message); continue; } const s = w.st, m = w.m, hp = new Map(); let hi = -1e9, last = -1e9, stuck = 0, end = null, f = 0, kills = 0;
  for (; f < N && !end; f++) { m.hp = m.hpMax; for (const e of w.enemies) { if (!hp.has(e)) hp.set(e, e.hp); else if (e.hp > hp.get(e)) hp.set(e, e.hp); else if (e.hp > 0 && e.hp < hp.get(e)) e.hp = hp.get(e); }
    const x = s.mx ? s.mx(m.x) : m.x / 0.14; stuck = x > last + 0.3 ? 0 : stuck + 1; last = Math.max(last, x); hi = Math.max(hi, x); const j = stuck > 30 && stuck % 90 < 60;
    frame(w, { mx: stuck > 400 && stuck % 400 < 80 ? -1 : 1, my: Math.sin(f / 90) > 0 ? 1 : -1, jump: j, jumpPressed: stuck > 30 && stuck % 90 === 0 });
    if (s.clear) end = '成功'; else if (s.next) end = '次の面へ ' + s.next; else if (s.result) end = '結果 ' + s.result; else if (s.lost) end = '失敗：' + s.lost; }
  console.log(st, end || '終わらない', 'f', f, 'いちばん右 px', Math.round(hi), '地図の幅', s.W, '生きている敵', w.enemies.filter(e => e.hp > 0).length); }
