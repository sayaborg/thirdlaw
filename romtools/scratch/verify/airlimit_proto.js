// 試作：全部の面で、宙にいる自機の脚が関節の限り（股・膝）に張りついている割合を数える（検証 485 章）。使い方：node airlimit_proto.js [f の数 900] [面…]
// 始まりの演出を通す。入力 3 通り：なし／左右に 90 f ずつ・跳ぶ（飛ぶ）を 60 f ごとに押して離す／横に押し続ける。敵は毎 f 消す。限り＝角が jHip・jKnee の端から 0.03 rad 以内（膝は伸びきりを数えず、曲げきりだけ）
const path = require('path'), { play, frame, GM } = require(path.join(__dirname, '../../../tests/world.js')), A = require(path.join(__dirname, '../../../src/sim.js'));
const N = +process.argv[2] || 900, ids = process.argv.length > 3 ? process.argv.slice(3) : Object.keys(GM.STAGES);
const IN = { なし: () => ({}), 往復: f => ({ mx: f % 180 < 90 ? 1 : -1, jump: f % 120 < 60, jumpPressed: f % 120 === 0, my: f % 120 < 60 ? 1 : 0 }), 横: () => ({ mx: 1 }) };
for (const id of ids) { const o = [id];
  for (const k in IN) { let w; try { w = play(id, { enter: true }); } catch (e) { o.push(k + ' ' + e.message.slice(0, 40)); continue; } w.god = true; let air = 0, lim = 0, run = 0, best = 0, at = 0;
    for (let f = 0; f < N; f++) { w.enemies.length = 0; try { frame(w, IN[k](f)); } catch (e) { o.push(e.message.slice(0, 40)); break; } const m = w.m; if (!m || w.over) break;
      if (m.feet.every(q => q.st === 'AIR')) { air++; const P = m.P, L = m.feet.map(q => A.legPose(m, q)), hit = L.some(q => { const h = q.hip, n = P.knee * q.knee; return h < P.jHip[0] + .03 || h > P.jHip[1] - .03 || n > P.jKnee[1] - .03; }); if (hit) { lim++; if (++run > best) { best = run; at = f - run + 1; } } else run = 0; } else run = 0; }
    o.push(k + '：宙 ' + air + ' f、限り ' + lim + '、いちばん長く ' + best + (best ? '（f ' + at + ' から）' : '')); }
  console.log(o.join(' | ')); }
