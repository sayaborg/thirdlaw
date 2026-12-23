// ステージ3 の外のレールの発射機のミサイル（検証 383.3）：出る所・待ち・速さと、レールの中から出ても消えないこと
const A = require('../src/sim.js'), { play, frame, put } = require('./world.js'), PX = A.gameUnits('v').px, FPS = A.gameUnits('v').fps;
let ng = 0; const say = (ok, t) => { console.log((ok ? 'ok ' : 'NG ') + t); if (!ok) ng++; };
const w = play('v:2', { enter: false }), s = w.st, m = w.m; w.ghost = true;
let e = null; for (let f = 0; f < 1500 && !e; f++) { m.vx = m.vy = 0; put(w, m.x + 1 * PX, m.y + (s.Y(881) - m.y) * Math.min(1, f / 400)); frame(w, {}); e = w.enemies.find(q => q.type === 'rail'); }
const hold = () => { w.enemies = [e]; put(w, e.x + 100 * PX, e.y + 90 * PX); m.vx = m.vy = 0; };
let q = null; for (let f = 0; f < 60 && !q; f++) { hold(); frame(w, {}); q = w.shots.find(o => o.art === 's3mis'); }
say(!!q, '自機が上に来ると 1 発撃つ');
if (q) { const at = [(q.x - e.x) / PX, (q.y - e.y) / PX]; say(Math.abs(at[0] - 24) < 1 && Math.abs(at[1] - 32) < 1, `出る所：横 ${at[0].toFixed(1)}・上 ${at[1].toFixed(1)} px（原作 24・32）`);
  const x0 = q.x, y0 = q.y; let wait = 0, d = 0, n = 0, px = q.x, py = q.y; for (let f = 0; f < 90 && w.shots.includes(q); f++) { hold(); frame(w, {}); if (q.x === x0 && q.y === y0) wait++; else { d += Math.hypot(q.x - px, q.y - py) / PX; n++; } px = q.x; py = q.y; }
  say(Math.abs(wait - 28) <= 1, `待つ ${wait} f（原作 28）`); say(n > 20 && Math.abs(d / n - 1.75) < 0.05, `速さ ${(d / n).toFixed(2)} px/f（原作 1.75）、${n} f 飛んだ`); }
// 段（$82:BC72〜。試作 479）：せり上がり 15 f・待ち 113 f・下り 16 f・休み 33 f。当たるのは、せり上がりはじめから下りきるまで。自機が上に居なければ動かない
{ const T = { rise: 15, hold: 113, sink: 16, rest: 33 }, n = {}, hit = {}; let last = e.ph, k = 0; for (let f = 0; f < 800; f++) { hold(); w.shots.length = 0; frame(w, {}); if (e.ph !== last) { if (k > 1) n[last] = f - (n['_' + last] ?? f); n['_' + e.ph] = f; last = e.ph; k++; } hit[e.ph] = e.hb.length > 0; }
  say(Object.keys(T).every(p => Math.abs(n[p] - T[p]) <= 1), '段の長さ：' + Object.keys(T).map(p => p + ' ' + n[p] + '（原作 ' + T[p] + '）').join('、')); say(hit.rise && hit.hold && hit.sink && !hit.rest && !hit.watch, '当たる段：' + Object.keys(hit).filter(p => hit[p]).join('・'));
  let moved = 0; for (let f = 0; f < 400; f++) { w.enemies = [e]; put(w, e.x + 60 * PX, e.y - 30 * PX); m.vx = m.vy = 0; frame(w, {}); if (f > 200 && e.ph !== 'watch') moved++; } say(moved === 0, '自機が下に居る間は動かない'); }
process.exit(ng ? 1 : 0);
