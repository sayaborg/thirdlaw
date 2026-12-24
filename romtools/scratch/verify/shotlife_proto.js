// 検証 589：試作で、敵の弾が「8 秒の限り（life）」で画面の中で消えることがあるか。全部の面を、自機を動かさず／左右に動かして回し、弾の一番長い年齢と、限りで消えた数を並べる。 node shotlife_proto.js [作品] [f]
const S = require('../../../src/sim.js'), GM = require('../../../src/game.js'), { play, frame } = require('../../../tests/world.js');
const g = process.argv[2] || '', N = +process.argv[3] || 3600;
for (const id of Object.keys(GM.STAGES)) { if (!id.startsWith(g + ':')) continue; let w; try { w = play(id, { enter: false }); } catch (x) { console.log(id, 'x', x.message); continue; }
  const T = new Map(); let mx = 0, art = '', cut = 0; const cutA = {};
  for (let f = 0; f < N; f++) { w.m.hp = w.m.hpMax; const was = w.shots.filter(s => !s.own); try { frame(w, f % 360 < 60 ? { right: 1 } : f % 360 > 180 && f % 360 < 240 ? { left: 1 } : {}); } catch (x) { console.log(id, f, x.message); break; }
    for (const s of w.shots) if (!s.own) { const a = (T.get(s) || 0) + 1; T.set(s, a); if (a > mx) { mx = a; art = s.art || s.mv || '-'; } }
    for (const s of was) if (!w.shots.includes(s) && s.life <= 1 / 60 && (T.get(s) || 0) >= 470) { cut++; cutA[s.art || s.mv || '-'] = 1; } }
  console.log(id, '弾の数', T.size, '一番長い年齢', mx, art, '限りで消えた', cut, Object.keys(cutA).join(',')); }
