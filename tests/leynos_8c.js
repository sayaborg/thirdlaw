// レイノス 8c の 2 回目の一騎打ちの相手と最後の相手、7b の艦の噴射（試作 368。検証 340.2・341.2・341.3・342.4）。node tests/leynos_8c.js
const S = require('../src/sim.js'), LS = require('../src/leynos.js'), { play, frame } = require('./world.js'), { px: PX, vpf: VPF } = S.gameUnits('l');
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
const at = (w, x, y) => { const m = w.m, dx = x - m.x, dy = y - m.y; m.x = x; m.y = y; m.vx = m.vy = m.om = m.th = 0; for (const f of m.feet) { f.x += dx; f.y += dy; f.st = 'AIR'; } };
const go = w => { const m = w.m, hp = S.hpN(w); frame(w, { mx: 0, aimX: m.x + 10, aimY: m.y }); const d = hp - S.hpN(w); m.hp = m.hpMax; return Math.round(d); };
{ const w = play('l:8c'), s = w.st, mk = s.mark.rival2; at(w, s.X(mk[0] - 120), s.Y(mk[1] - 40)); go(w); const e = s.rival, log = [], hits = {}; w.enemies = w.enemies.filter(q => q === e);   // 相手だけを残し、自機を相手から決まった所に置く
  let ph = null, len = {}, n = 0, v = 0, shots = [], reach = 0, pad = 40;
  for (let f = 0; f < 600; f++) { at(w, e.x + (ph === 'ring' ? 100 : pad) * PX, e.y + (ph === 'ring' ? -20 * PX : 0)); if (ph === 'near') at(w, e.x + 14 * PX, e.y); const old = new Set(w.shots), d = go(w), q = e.duel;
    if (d) (hits[ph] = hits[ph] || []).push(d); if (ph === 'near' && d) v = Math.max(v, Math.abs(w.m.vx / VPF)); for (const p of w.shots) if (!old.has(p) && !p.own) shots.push([s.f, p.vy / VPF, p.vx / VPF, p.dmg]);
    if (e.ring) for (const p of e.ring) if (p[2] >= 0) reach = Math.max(reach, Math.hypot(p[0] - e.x, p[1] - e.y) / PX);
    if (q.ph !== ph) { if (ph) log.push(ph + ' ' + n); ph = q.ph; n = 0; } n++; w.shots = w.shots.filter(p => !p.own && shots.length < 8 || p.keep); if (log.length >= 5) break; }
  say(e.hp0 === 65 && log[0] === 'near 128' && log[1] === 'ring 96' && /^shot (5[7-9]|6[0-4])$/.test(log[2]) && log[3] === 'near 65', '2 回目の相手の段：' + log.join('・') + '（原作 寄る 128 → 輪 96 → 弾 60 前後 → 寄る 65）、耐久力 ' + (e.hp0 - 1) + '（原作 64）');
  say((hits.near || []).length >= 8 && hits.near.every(d => d === 7) && v > 2.5, '殴り：自機を重ねて置くと ' + (hits.near || []).join('・') + '（原作 1 回りに 8 f とも 7）、押された速さ ' + v.toFixed(1) + ' px／f（原作 3.5）');
  say((hits.ring || []).length > 0 && hits.ring.every(d => d % 2 === 0) && reach > 110, '輪：100 px 離れた自機への傷 ' + [...new Set(hits.ring)].join('・') + '（原作 節ごとに 2）、節の届く所 ' + reach.toFixed(0) + ' px');
  const q = shots.slice(0, 8); say(q.length === 8 && q.every((p, i) => !i || p[0] - q[i - 1][0] === 8) && Math.abs(q[0][1] - 1.903) < 0.01 && Math.abs(q[7][1] + 1.903) < 0.01 && q.every(p => p[3] === 4), '弾：' + q.length + ' 発・8 f おき・縦の速さ ' + q.map(p => p[1].toFixed(2)).join('・') + '（原作 1.90〜−1.90）、威力 4'); }
{ const w = play('l:8c'), s = w.st, mk = s.mark.rival2; at(w, s.X(mk[0] - 120), s.Y(mk[1] - 40)); go(w); const e = s.rival, cnt = hp => { let n = 0; w.enemies = [e]; for (let f = 0; f < 64; f++) { e.hp = hp; w.shots = []; w.m.ev.length = 0; at(w, e.x - 200 * PX, e.y); go(w); n += w.m.ev.filter(q => q[0] === 'spark' && Math.abs(Math.abs(q[1] - e.x) / PX - 8) < 4).length; } return n; }, n = [25, 24].map(cnt);
  say(n[0] === 0 && n[1] === 16, '2 回目の相手の煙：残り 24 で 64 f に ' + n[0] + ' 回、23 で ' + n[1] + ' 回（原作 0・16）'); }
{ const rows = Array.from({ length: 48 }, (_, i) => LS.ringRow(i)); say(rows[0].length === 0 && rows[7].length === 7 && rows[9].join() === '15,0,15,0,15,0,15' && rows[10].every(k => k === 15) && rows[40].every(k => k === 0) && rows[47].length === 1, '輪のこま：9 番目 ' + rows[9].join('・') + '（原作の表 $B82C と同じ）'); }
{ const w = play('l:7b'), s = w.st, b = s.boss, out = []; w.ghost = false; go(w); b.guns = [];
  for (const [x, y] of [[-300, 40], [-510, 80], [-300, -40], [-215, 40], [-545, 40], [-300, 100]]) { let d = 0; for (let f = 0; f < 16; f++) { w.enemies = [b]; w.shots = []; at(w, b.x + x * PX, b.y - y * PX); d += go(w); } out.push(d); }
  say(out.join() === '4,4,0,0,0,0', '7b の噴射：中・左下の端・上・右・左の外・下の外に 16 f 置いた傷 ' + out.join('・') + '（原作 4・4・0・0・0・0）'); }
{ const w = play('l:8c'), s = w.st, F = w.enemies.find(e => e.kind === 'final'); s.rival = { hp: 1 }; const D = LS.DRIFT.drone, born = [], seen = new Set(), app = [], turn = [], sh = [], last = new Map(); let talk = null, near = null, max = 0, bad = 0; const sp = [];
  const X = F.x - 200 * PX, Y = F.y; w.enemies = [F]; at(w, X, Y); VSfix(w, s);
  for (let f = 0; f < 700; f++) { at(w, f < 300 ? X : F.x - 100 * PX, Y); if (f === 300) near = s.f; w.enemies = w.enemies.filter(e => e === F || e.dk); const old = new Set(w.shots); go(w); if (/最後の相手が話し/.test(s.msg || '') && talk == null) talk = s.f;
    const L = w.enemies.filter(e => e.dk === 'drone' && e.hp > 0); max = Math.max(max, L.length);
    for (const e of L) { if (!seen.has(e)) { seen.add(e); born.push(s.f); e.f0 = s.f - 1; } if (!Number.isFinite(e.x + e.y)) bad++; if (e.inv === 0 && e.f1 == null) { e.f1 = s.f; app.push(e.f1 - e.f0); } const q = e.plan; if (q && e.f1 != null) { sp.push(Math.hypot(q.vx, q.vy).toFixed(3)); if (last.has(e) && last.get(e)[0] !== q.dir) turn.push(q.n % D.beat); last.set(e, [q.dir]); } }
    for (const p of w.shots) if (!old.has(p) && !p.own && p.dmg === 3) sh.push(+(Math.hypot(p.vx, p.vy) / VPF).toFixed(2)); }
  say(born.length >= 4 && born.every(f => f % 32 === born[0] % 32) && max <= 8 && [...new Set(app)].every(n => n >= 45 && n <= 47) && turn.length && turn.every(n => n === 0) && sp.filter(v => v === '1.000').length > sp.length * 0.9 && !bad && sh.every(v => v === 2.5),
    '最後の相手の小さい敵：出た数 ' + born.length + '（32 f の時計ごと）、同時に ' + max + '（原作 8 まで）、現れるまで ' + [...new Set(app)].join('・') + ' f（原作 46）、向きを変えた回数 ' + turn.length + '（どれも 25 f の拍）、計画の速さが 1 px／f の割合 ' + Math.round(sp.filter(v => v === '1.000').length / sp.length * 100) + '%（ほかは、体が壁で離れて計画を置き直した f）、弾 ' + sh.length + ' 発 ' + [...new Set(sh)].join('・') + ' px／f（原作 2.5）');
  say(talk != null && talk - near >= 78 && talk - near <= 82, '最後の相手の文：左 144 px より近づいてから ' + (talk == null ? 'なし' : talk - near) + ' f（原作 80。200 px では出ない）'); }
function VSfix(w, s) { for (let i = 0; i < 400; i++) { s.camL = Math.max(0, Math.min(s.W - LS.VW, s.mx(w.m.x) - 100)); s.camT = Math.max(0, Math.min(s.H - LS.VH, s.my(w.m.y) - 110)); } }
