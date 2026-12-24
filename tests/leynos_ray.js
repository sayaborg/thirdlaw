// レイノスの光 $2E3A・横切る艦 $582A・浮く砲台 $5A6C・$5A34 を、原作の値（検証 313・314 章。プ＋実）と比べる。node tests/leynos_ray.js
const S = require('../src/sim.js'), GM = require('../src/game.js'), LS = require('../src/leynos.js'), { play, frame } = require('./world.js'), { px: PX, vpf: VPF } = S.gameUnits('l');
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
const pin = (w, x, y) => { const m = w.m, dx = x - m.x, dy = y - m.y; m.x += dx; m.y += dy; m.vx = m.vy = 0; for (const f of m.feet) { f.x += dx; f.y += dy; } m.hp = m.hpMax; };
{ // 8a の光の砲は味方。光は敵に 4 f ごとに 2、当たっても消えない。自機と味方には当たらない
  const w = play('l:8a'), s = w.st; w.ghost = true; const c = w.enemies.filter(e => e.kind === 'beam'), q = c[0], X = q.x + 60 * PX, Y = q.y; pin(w, X, Y); frame(w); pin(w, X, Y);
  const T = { type: 'lyzg', ly: 1, ext: true, x: q.x + 100 * PX, y: q.y, hp: 1000, hb: S.pxBoxes([11 * PX, 15 * PX], 1), keep: 1, t: 0, move: () => {} }; w.enemies = [q, T]; s.bonus = -1e9 /* くじを引かない（出やすさ rate は面の係が毎 f 書く） */; for (let f = 0; f < 200; f++) { frame(w); pin(w, X, Y); } w.enemies = [q, T]; w.shots = []; T.hp = 1000;   // 画面が自機に追いつくまで待つ（画面の外の光は消える。自機は砲と的の間：味方の光は自機に当たらない）
  const h = []; let ray = null, kept = false, own = true; for (let f = 0; f < 80; f++) { const h0 = T.hp; frame(w); pin(w, X, Y); if (T.hp < h0) { h.push([f, h0 - T.hp]); if (ray && w.shots.includes(ray)) kept = true; } if (!ray) ray = w.shots.find(p => p.per === 4); own = own && w.shots.every(p => p.own); }
  const g = h.slice(1).map((v, i) => v[0] - h[i][0]);
  say(c.length === 28 && c.every(e => e.ally) && own && h.length >= 2 && h.every(v => v[1] === 2) && g.every(v => v >= 4) && kept, '8a の光の砲：味方 ' + c.filter(e => e.ally).length + '/' + c.length + '、敵の減り ' + h.map(v => v.join(':')).join(' ') + '（f:威力。原作 威力 2）、当たったあとも残る ' + kept); }
{ // 横切る敵の艦：2 つの弾は中心から速さ 0、横 −0.125・縦 ±0.109 px/f²。前へ撃つのは 8 px/f の光。味方の艦も光を撃つ
  const w = play('l:8a'), s = w.st; w.ghost = true; frame(w); w.enemies = []; s.bonus = -1e9; const e = LS.cruiser(0)(w, s); w.shots = []; let b = [], r = null, v = null;
  for (let f = 0; f < 110 && (!v || !r); f++) { pin(w, w.m.x, e.y); frame(w); if (!b.length) { b = w.shots.filter(q => Array.isArray(q.acc)); if (b.length) b.t0 = f; } else if (f === b.t0 + 32) v = b.map(q => [q.vx / VPF, q.vy / VPF]); r = r || w.shots.find(q => q.per === 4 && !q.own); }
  const okB = v && v.length === 2 && Math.abs(v[0][0] + 33 * 0.125) < 0.01 && Math.abs(v[0][1] - 33 * 0.109375) < 0.01 && Math.abs(v[0][1] + v[1][1]) < 1e-9, vr = r ? r.vx / VPF : NaN;
  w.enemies = []; w.shots = []; LS.cruiser(1)(w, s); let ra = null; for (let f = 0; f < 80 && !ra; f++) { frame(w); ra = w.shots.find(q => q.per === 4 && q.own); }
  say(okB && Math.abs(vr + 8) < 0.01 && ra && Math.abs(ra.vx / VPF - 8) < 0.01, '横切る艦：33 f 目の弾の速さ ' + (v || []).map(q => q.map(z => z.toFixed(2)).join(',')).join(' ／ ') + '（原作 横 −4・縦 ±3.5）、敵の光 ' + vr.toFixed(1) + '、味方の光 ' + (ra ? (ra.vx / VPF).toFixed(1) : '-') + ' px／f'); }
{ // 光の砲が撃つ時の光の玉（検証 506。試作 552）：撃つ物の所に 1 つ。くじで画面の外から走る光には無い
  const w = play('l:8a'), n = { muz: 0, ray: 0, off: 0 }; w.ghost = true; const seen = new Set();
  for (let f = 0; f < 1500; f++) for (let k = 0; k < 4; k++) { GM.tick(w, {}); const M = w.m.ev.filter(e => e[0] === 'pic' && e[3] === 'lraymuz'); n.muz += M.length; for (const p of w.shots) if (p.art === 'lray' && !seen.has(p)) { seen.add(p); n.ray++; if (!M.some(e => Math.abs(e[2] - p.y) < 0.01)) n.off++; } }
  say(n.muz > 3 && n.ray - n.off === n.muz && n.off > 0, '8a の光 ' + n.ray + ' 本のうち、砲口に光の玉が出た ' + n.muz + '、画面の外から走る光で玉の無い ' + n.off); }
{ // 7b：128 f ごとに浮く砲台。右へ 49 f、そのあと 16 f ごとに 1 段向きを変えて 1 px/f で追う。撃つのは数え 0 と 16、4 px/f
  const w = play('l:7b'), s = w.st, b = s.boss; w.ghost = true; const born = [], X = b.x + 300 * PX, Y = b.y - 200 * PX, seen = new Set(), sh = [], turn = new Set(), sp = new Set(); let at = null, gap = 0, d0 = null, px = null;
  for (let f = 0; f < 520; f++) { pin(w, X, Y); const old = new Set(w.shots); frame(w); for (const e of w.enemies) if (e.type === 'lydrift' && !seen.has(e)) { seen.add(e); born.push(s.f); if (!at) at = [Math.round((e.x - b.x) / PX), Math.round((b.y - e.y) / PX)]; }
    const e = [...seen][0]; if (!e || !e.plan || e.hp <= 0) continue; const q = e.plan; gap = Math.max(gap, Math.hypot(q.x - e.x, q.y - e.y) / PX); sp.add(Math.hypot(q.vx, q.vy).toFixed(3)); if (d0 !== null && q.dir !== d0) turn.add(q.n % 16); d0 = q.dir;
    for (const p of w.shots) if (!old.has(p) && !p.own && Math.abs(Math.hypot(p.vx, p.vy) / VPF - 4) < 0.01 && Math.hypot(p.x - e.x, p.y - e.y) < 8 * PX) sh.push(q.n & 63); }
  const g = born.slice(1).map((v, i) => v - born[i]);
  say(g.length >= 3 && g.every(v => v === 128) && at[1] === 64 && [...sp].join() === '1.000' && [...turn].join() === '0' && sh.every(v => v === 0 || v === 16) && gap < 40, '7b の浮く砲台：間 ' + g.join('・') + ' f（原作 128）、出た所 ' + at.join(', ') + '（原作 1〜3, 64）、計画の速さ ' + [...sp].join('・') + '（原作 1）、向きを変えた数え & 15 ' + [...turn].join('・') + '、撃った数え ' + (sh.join('・') || 'なし') + '（原作 0・16）、体と計画の離れの最大 ' + gap.toFixed(1) + ' px'); }
