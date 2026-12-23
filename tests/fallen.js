// 倒れた機体の操縦（検証 435.4。試作 472）：敵と味方の機体は、倒れて体が地形に触れている間、起きるまで操縦の入力を出さない（噴かない・撃たない）。宙で傾いただけの間は操縦が続く
//  前：場面 14 の相手が、寝たまま噴き続けて起き上がれなかった
const S = require('../src/sim.js');
let bad = 0; const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) bad++; };
const trial = up => { S.setSolids([[-1e4, 1e4, 0, -50]]); const w = S.newWorld(), IN = { aimX: 400, aimY: 5 }; w.m.x = -100; for (const f of w.m.feet) f.x -= 100; let calls = 0;
  const e = { type: 'suit', pset: 'suit', x: 0, y: 0, hp: 1e9, ext: 1, pilot: (w2, q, em) => { calls++; return S.flyPad(em, { mx: 0, jump: true }); } }; w.enemies = [e];
  S.step(w, IN, 1 / 240); const m = e.w.m; m.y += up; m.th = 1.6; m.om = m.vx = m.vy = 0; let lie = 0, lieCall = 0, air = 0, stood = false;
  for (let i = 0; i < 960; i++) { const f = m.fallen, c = calls; S.step(w, IN, 1 / 240); if (f) { lie++; lieCall += calls - c; } else if (!lie) air += calls - c; if (m.getup > 0) stood = true; }
  return { lie, lieCall, air, stood }; };
const a = trial(0), b = trial(40);
say(a.lie > 0 && a.lieCall === 0 && a.stood, '床で倒れた機体：倒れている ' + a.lie + ' 刻みの間に操縦を呼んだ回数 ' + a.lieCall + '、起き上がった ' + (a.stood ? 'はい' : 'いいえ'));
say(b.air > 20, '宙で傾いた機体：床に着く前に操縦を呼んだ回数 ' + b.air);
// 胴が立ったまま床に座りこんだ機体も、起き上がる（設計の見直し 120）：足を前か後ろへ投げ出して、腰を床に置く
for (const set of ['valken', 'suit', 'lysuit', 'l2']) for (const d of [1, -1]) { S.setSolids([[-1e4, 1e4, 0, -50]]); const w = S.newWorld(S.PSETS[set]), m = w.m; m.y = -m.P.box[1]; m.vx = m.vy = m.om = m.th = 0;
  for (const f of m.feet) Object.assign(f, { st: 'AIR', x: m.x + d * 1.2, y: 0, mass: true, px: m.x + d * 1.2, py: 0, pvx: 0, pvy: 0, L: m.P.lAir, phi: d * 0.8, om: 0 });
  let up = 0; for (let i = 1; i <= 960 && !up; i++) { S.step(w, { aimX: 400, aimY: 5 }, 1 / 240); if (!(m.getup > 0) && m.feet.every(f => f.st === 'ST')) up = i; }
  say(up > 0, set + '：床に座りこんだ形（足は' + (d > 0 ? '前' : '後ろ') + '）から立つまで ' + (up / 240).toFixed(2) + ' 秒'); }
process.exit(bad ? 1 : 0);
