// 試作：敵と味方の機体が、1 刻み（1/240 秒）で 3 m/s をこえて上へはじかれる所（着地で止まるだけの物は数えない）を、全部の面で数える（検証 431 章）
// 使い方：node romtools/scratch/verify/kick_proto.js v|l|l2（か面の名前 l:4b） [f数]   自機は毎 f 1 px ずつ右へ運ぶ（hopall_proto.js と同じ）
const { play, GM } = require('../../../tests/world.js'), A = require('../../../src/sim.js');
const G = process.argv[2], N = +process.argv[3] || 5000;
for (const n of Object.keys(GM.STAGES).filter(k => k.startsWith(G.includes(':') ? G : G + ':'))) {
  const P = G[0] === 'l' && G[1] !== '2' ? A.LY_PX : A.PXM; let w; try { w = play(n); } catch (e) { console.log(n, '始まらない'); continue; }
  const s = w.st, m = w.m; w.ghost = 1; if (!s.X || A.world && A.world.G === 0) { console.log(n, '地図の形がちがう'); continue; }
  const x0 = m.x, V = new Map(), S = [], K = []; let x = 0, born = 0;
  for (let f = 0; f < N && !w.over; f++) { const ux = Math.min(x0 + x++ * P, s.X(s.W) - 60 * P), g = A.groundAt(ux, m.y + 40 * P); m.x = ux; if (g > -1e8) m.y = g + (f >> 8 & 1 ? 130 : 34) * P; m.vx = m.vy = 0; m.hp = m.hpMax;
    for (let i = 0; i < 4; i++) { GM.tick(w, {}); for (const e of w.enemies) { const em = e.w && e.w.m; if (!em) continue; const q = V.get(e), d = em.vy - (q ? q.vy : e.vy0 || 0), foot = em.feet[0].y;
      if (d > 3 && em.vy > 3 && !(q && q.k > 0)) (q ? K : S).push([e.pset || e.type, '地図の横', Math.round(s.mx(em.x)), '足の下の床との差 px', ((A.groundAt(em.x, em.y) - Math.min(em.feet[0].y, em.feet[1].y)) / P).toFixed(1), '1 刻みで', d.toFixed(1), 'm/s → 上へ', em.vy.toFixed(1), em.jump ? '跳ぶ中' : '', '足の 2 px 上が地形の中', em.feet.map(q => A.solidAt(q.x, q.y + 2 * P) ? 1 : 0).join('/'), '着いた足', em.feet.map(q => q.st).join('/')].join(' '));
      if (!q) born++; V.set(e, { vy: em.vy, k: d > 3 ? 60 : q ? q.k - 1 : 0 }); } } }
  console.log(n, '出た機体', born, '出た時にはじかれた', S.length, S.slice(0, 5).join('／'), '着いた時など', K.length, K.slice(0, 5).join('／')); }
