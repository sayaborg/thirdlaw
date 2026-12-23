// 試作：面の状態の欄と、敵・物の欄のうち、少ない面だけが持つ物を並べる（検証 527 章。「共通の決まりなのに 1 つの面だけ」の候補を拾う）。使い方：node rarefields_proto.js 作品 [最大の面の数 2] [f 1500]
const { play, frame } = require('../../../tests/world.js'), { STAGES } = require('../../../src/game.js');
const g = process.argv[2], K = +process.argv[3] || 2, N = +process.argv[4] || 1500, S = {}, E = {}; let n = 0;
for (const id of Object.keys(STAGES).filter(i => i.startsWith(g + ':'))) { let w; try { w = play(id, { enter: false }); } catch (e) { console.log('動かない', id, e.message); continue; } n++;
  for (let f = 0; f < N; f++) { w.m.hp = 1e9; try { frame(w, { mx: 1 }); } catch (e) { break; } if (f % 10) continue;
    for (const k in w.st || {}) if (w.st[k] != null) (S[k] = S[k] || new Set()).add(id);
    for (const e of w.enemies) for (const k in e) if (e[k] != null) (E[k] = E[k] || {})[e.type] = 1; } }
console.log(g, '面', n, '\n面の状態の欄（' + K + ' 面以下）', Object.entries(S).filter(([k, v]) => v.size <= K).map(([k, v]) => k + '：' + [...v].map(i => i.split(':')[1]).join(',')).join(' / '));
console.log('物の欄（1 種類だけ）', Object.entries(E).filter(([k, v]) => Object.keys(v).length === 1).map(([k, v]) => k + '：' + Object.keys(v)[0]).join(' / '));
