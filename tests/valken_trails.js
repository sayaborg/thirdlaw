// 煙・尾・火の粉（検証 504.2・505.3。試作 553）：決まった間ごとに置く飾りが、持ち主の動く間だけ、行の間で出る
const { play, frame, put } = require('./world.js'), S = require('../src/sim.js');
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok  ' : 'NG  ') + t); if (!c) bad++; };
// n f 進めて、その間に置かれた飾りを絵の名前ごとに数える（every f：その拍に見る物 each を呼ぶ）
function count(w, n, inp, each) { const seen = new Set(w.loose), c = {}; for (let f = 0; f < n; f++) { w.m.hp = w.m.hpMax; frame(w, inp); each && each(f); for (const o of w.loose) if (!seen.has(o)) { seen.add(o); if (o.pic) c[o.pic] = (c[o.pic] || 0) + 1; } } return c; }
{ const w = play('v:1', { enter: false }); frame(w); const q = o => { const s = S.foeShot(w, w.m.x + 3, w.m.y + 6, 0, 0, 1, { life: Infinity, solidFrom: 1e9, ...o }); return s; }; q({ art: 'v1' }); q({ art: 'v1aim' });
  const c = count(w, 64); ok(c.v1tail === 16 && c.v1aimtail >= 16, 'ステージ2：弾の尾 64 f に 紫 ' + c.v1tail + '・青 ' + c.v1aimtail + '（原作 4 f に 1 つ）'); }
{ const w = play('v:7', { enter: false }); frame(w); S.foeShot(w, w.m.x + 5, w.m.y + 8, 0, 0, 1, { life: Infinity, mv: 'mis7', t: -1e9, solidFrom: 1e9 }); const c = count(w, 64); ok(c.vlaunch >= 8, '場面 7：ミサイルの煙 64 f に ' + c.vlaunch + '（原作 8 f に 1 つ）'); }
{ const w = play('v:8', { enter: false }); const c = count(w, 64); ok(c.vlaunch === 16, '場面 8：背負う噴射器の煙 64 f に ' + c.vlaunch + '（原作 4 f に 1 つ）'); }
{ const w = play('v:5', { enter: false }), s = w.st; frame(w); s.clock = 100; const n = t => { s.clock = t; const c = count(w, 64); return [c.v05emberA || 0, c.v05emberB || 0]; }, a = n(100), b = n(255), c = n(1215);
  ok(b[0] - a[0] === 16, '場面 5：突入の炎、始めは足もとから 64 f に ' + (b[0] - a[0]) + '（原作 4 f に 1 つ）'); ok(c[0] - a[0] === 8 && c[1] - a[1] === 8, '場面 5：後は、前と後ろから 64 f に ' + (c[0] - a[0]) + '・' + (c[1] - a[1]) + '（原作 8 f に 1 つずつ）'); }
{ const w = play('v:9', { enter: false }), s = w.st; let sn = 0, air = 0, low = 0; const c = count(w, 600, {}, () => { if (s.boss) (s.boss.grounded ? sn += s.f % 2 : air++); if (s.my(w.m.y) >= 176) low++; });
  ok(Math.abs(c.v9snow - low / 4 - sn) <= 3, '場面 9：雪しぶき ' + c.v9snow + '（自機が雪の中 ' + low + ' f・敵が、時計の奇数の f に地に着いた ' + sn + ' 回。原作 4 f・2 f に 1 つ）'); ok(Math.abs(c.vlaunch - air / 4) <= 5, '場面 9：飛ぶ敵の後ろの煙 ' + c.vlaunch + '（飛ぶ ' + air + ' f。原作 4 f に 1 つ）'); }
{ const w = play('v:12', { enter: false }), s = w.st; let e = null, gr = 0; const c = count(w, 3000, { mx: 1, jump: true }, () => { e = w.enemies.find(q => q.type === 'v12hover' && q.hp > 0); if (e) { e.hy = -1e9; if (e.uv === 0 && s.f % 8 === 3) gr++; if (s.f % 97 === 0) e.y += 0.1; } }); ok(c.silofrost > 4 && c.silofrost <= gr, '場面 12：種類 64 が地面にいる間の煙 ' + c.silofrost + '（地に着いて、時計が 8 で割って 3 の f は、画面の外も入れて ' + gr + ' 回）'); }
const s3 = (x, y) => { const w = play('v:3', { enter: false }), s = w.st; put(w, s.X(x), s.Y(y)); return w; };
{ const w = s3(250, 120); let n = 0; const c = count(w, 240, { mx: 1 }, () => { const e = w.enemies.find(q => q.type === 'wall'); if (e && e.run) n++; }); ok(n > 0 && Math.abs((c.v3spark || 0) - n / 8) <= 1, 'ステージ3：隔壁が下りる間の火花 ' + c.v3spark + '（' + n + ' f。原作 8 f に 1 つ）'); }
{ const w = s3(300, 1264), s = w.st; s.lane.ph = 'run'; s.lane.t = 1e9; s.lane.band = 1264; frame(w); s.lane.ms = { x: s.X(s.camL + 464), y: s.Y(1264) }; const c = count(w, 172); ok(c.silofrost > 15 && c.vnaptail > 5, 'ステージ3：通路のミサイルが通る間の煙 ' + c.silofrost + '・炎 ' + c.vnaptail + '（画面の近くに出た分。原作 2 f に 1 つずつ）'); }
{ const w = s3(1640, 2880); let n = 0; const c = count(w, 600, {}, () => { const e = w.enemies.find(q => q.type === 'carrier'); if (e && e.ph === 0) e.ph = 1; if (e && e.ph === 1) n++; }); ok(n > 0 && Math.abs((c.vnaptail || 0) - n / 4) <= 5, 'ステージ3：大型機の後ろの炎 ' + c.vnaptail + '（' + n + ' f。原作 4 f に 1 つ）'); }
{ const w = play('v:2'), s = w.st, L = []; for (let f = 0; f < 400 && L.length < 200; f++) { const g = s.gust || 0; frame(w, {}); if ((s.gust || 0) > g) L.push(s.gust - g); }   // 星の風（検証 508.4）：艦の床が上がり始めてから 85 f
  ok(Math.abs(L.length - 85) <= 1 && s.gust === 255, '場面 2：艦から離れる間、星が左へ流れる ' + L.length + ' f で合わせて ' + s.gust + ' px（原作 85 f・255 px）'); }
process.exit(bad ? 1 : 0);
