// 試作：全部の面で、自機を敵に 1 つずつ重ね続け、敵の種類（段）ごとに自機の傷を集める。弾は出させない（出た f に重なった自機へ当たるため）（検証 479 章）。使い方：node romtools/scratch/verify/touchall_proto.js 作品の頭（v・l・l2） [f 数]
const { play, frame, put, GM } = require('../../../tests/world.js'); const g = process.argv[2], N = +process.argv[3] || 2400, A = require('../../../src/sim.js'), R = new Map();
class Mute extends Array { push() { return 0; } }
for (const id of Object.keys(GM.STAGES).filter(k => k.split(':')[0] === g)) { let w; try { w = play(id, { enter: false }); } catch (e) { console.log(id, String(e).slice(0, 80)); continue; } w.m.hp = w.m.hp0 = 1e12; A.hurt(w, 1); const U = 1e12 - w.m.hp;
  for (let f = 0; f < N; f++) { const s = w.st, on = e => { if (g !== 'v') return 1; const b = e.w ? e.w.m : e, x = s.mx(b.x) - s.camL, y = s.my(b.y) - (s.camT || 0); return x > 24 && x < 232 && y > 24 && y < 196; }, L = w.enemies.filter(e => e.hp > 0 && !e.ally && !e.hide && on(e)); if (!(w.shots instanceof Mute)) w.shots = new Mute(); w.m.hp = w.m.hp0 = 1e12; if (w.over || s && s.next) break;
    const e = L.length ? L[Math.floor(f / 40) % L.length] : null; if (e && f % 3 === 0) { const b = e.w ? e.w.m : e; put(w, b.x, b.y); } const h = w.m.hp;
    try { frame(w, { mx: L.length && f % 400 < 200 ? 0 : 1, jump: f % 90 < 20 }); } catch (x) { console.log(id, f, String(x).slice(0, 100)); break; }
    if (e) { const k = id.replace(/^(\w+:\d+).*/, '$1') + ' ' + e.type + (e.k7 !== undefined ? '/' + (+e.k7).toString(16) : '') + (e.ph !== undefined ? ' 段' + e.ph : ''); const q = R.get(k) || R.set(k, [0, {}]).get(k); q[0]++; const d = Math.round((h - w.m.hp) / U * 10) / 10; if (d > 0 && d < 1e5) q[1][d] = (q[1][d] || 0) + 1; } } }
for (const [k, q] of [...R].sort()) if (Object.keys(q[1]).length) console.log(k, 'f', q[0], JSON.stringify(q[1]));
console.log('傷の無い種類', [...R].filter(([k, q]) => !Object.keys(q[1]).length).map(([k, q]) => k).join('・'));
