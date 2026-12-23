// 倒した数で落ちる箱（検証 362。面の表の欄 drops、sim.js の dropCount）。node tests/drops.js
const S = require('../src/sim.js'), { play, frame, GM } = require('./world.js'); let bad = 0;
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) { bad++; process.exitCode = 1; } };
// 種類 k の物を 1 つ、自機から離れた床の上で倒す
const kill = (w, k, o) => { const x = w.m.x + 12, y = S.groundAt(x, w.m.y + 1) + 3; S.felled(w, Object.assign({ type: 'turret', x, y, hp: 0, hp0: 1 }, S.vKind(k), o)); };
const run = (id, n, k = 0x10) => { const w = play(id), out = []; w.ghost = 1; for (let i = 1; i <= n; i++) { w.items.length = 0; kill(w, k); w.items.forEach(q => out.push(i + q.kind)); } return out.join(' '); };
for (const [id, n, want] of [['v:0', 80, '12P 24H 36H 48H'], ['v:1', 90, '36H 48P 60H 72P'], ['v:3', 60, '12H 24P 36H'], ['v:5', 4, '1P 2P 3P 4P'], ['v:12', 20, '6P 12P 18P'], ['v:9', 30, ''], ['v:17', 5, '1H'], ['l:1', 40, ''], ['t:flat', 40, '']]) if (GM.STAGES[id].has !== false) { const q = run(id, n); say(q === want, id + '：' + n + ' 機倒す → ' + (q || '出ない') + '（原作 ' + (want || '出ない') + '）'); }
say(run('v:0', 40, 0x2A) === '', '数に入らない種類（2A）では落ちない');
{ const w = play('v:0'); w.ghost = 1; for (let i = 0; i < 11; i++) kill(w, 0x10); kill(w, 0x10, { stages: [5] }); say(!w.items.length, '段の残る物は数えない'); kill(w, 0x10); const it = w.items[0], y0 = it.y; let top = y0, f = 0; while (it.vy != null && f++ < 300) { w.enemies.length = 0; frame(w, {}); top = Math.max(top, it.y); }
  const up = (top - y0) / S.PXM, g = S.groundAt(it.x, it.y + 0.1); say(Math.abs(up - 30.3) < 1 && Math.abs(it.y - g) < 1e-6 && it.t < 0.1, '落ちた箱：' + up.toFixed(1) + ' px 跳ねて（原作の速さと重さから 30.3 px）床に止まり、時間を数え直す');
  let n = 0; while (w.items.length && n < 400) { w.enemies.length = 0; frame(w, {}); n++; } say(Math.abs(n - 320) <= 2, '床に着いてから ' + n + ' f で消える（原作 320）'); }
if (GM.STAGES['v:1'].has !== false) { const w = play('v:1'); w.ghost = 1; w.m.fuel = 1; S.felled(w, { type: 'box', x: w.m.x + 12, y: w.m.y, hp: 0, hp0: 1, sub: 0 }); const it = w.items[0], y = it.y; for (let i = 0; i < 30; i++) frame(w, {}); say(it.y === y && it.kind === 'H', '無重力では、出た所にいる'); }
{ const got = (t, vy) => { const w = play('v:0'), m = w.m; w.ghost = 1; w.items.push({ x: m.x, y: m.y - 0.5, kind: 'H', t: t / 60, vy: vy == null ? null : vy }); w.enemies.length = 0; frame(w, {}); return w.items.length ? 0 : 1; }, r = [10, 126, 129, 133, 137, 141].map(t => got(t)), up = [got(10, 5), got(10, -1)];
  say(r.join('') === '110101' && up.join('') === '01', '取れる f：10・126・129・133・137・141 f → ' + r.join('') + '（原作 110101。128 f からは 4 f おきに見え、見えない間は取れない）、上へ跳ねる間・落ちる間 → ' + up.join('') + '（原作 01）'); }
console.log(bad ? 'NG' : 'ok');
