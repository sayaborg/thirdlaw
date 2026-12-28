// 「落ちる 1 機」（src/l2fall.js・src/orbit.js）：軌道の計算、3 機で斜め上へ引けば助かる、1 機では足りない、向きを誤るか何もしないと助からない、僚機は合図のあとに綱を掛ける
const { play, frame, GM } = require('./world.js'), O = require('../src/orbit.js'), T = require('../src/tow.js'), S = require('../src/sim.js'), { FALL, PULL } = require('../src/vscene.js').kit.fall;
let bad = 0; const ok = (name, c, v = '') => { console.log((c ? 'ok  ' : 'NG  ') + name + '　' + v); if (!c) bad = 1; };
{ const o = O.retro(400e3, 0); let hi = -Infinity, lo = Infinity, t = 0; for (; t < 5550; t += 0.1) { O.step(o, 0.1); hi = Math.max(hi, O.alt(o)); lo = Math.min(lo, O.alt(o)); } ok('丸い軌道は、1 周しても高さが変わらない', hi - lo < 100, (hi - lo).toFixed(1) + ' m');
  const p = O.retro(300e3, 60), want = O.peri(p); let min = Infinity; for (t = 0; t < 5400; t += 0.1) { O.step(p, 0.1); min = Math.min(min, O.alt(p)); } ok('近地点の式は、実際に落ちて着く高さと合う', Math.abs(min - want) < 200, (min / 1e3).toFixed(1) + '・' + (want / 1e3).toFixed(1) + ' km'); }
// カイル機へ寄り、綱を掛け、dir の向きへ引く。solo：僚機の綱を外し続ける。idle：掛けた後、何もしない
function run(dir, { solo, idle } = {}) { const w = play('l2:fall'), s = w.st, m = w.m, r = { early: 0, f: 0 };
  for (; r.f < 60 * 480 && !s.ending && !s.lost; r.f++) { m.hp = m.hpMax; const L = s.load.w && s.load.w.m, inp = { mx: 0, my: 0, aimX: m.x + 9, aimY: m.y };
    if (L && s.ph !== 'pull') { const go = (d, v) => Math.sign(Math.trunc(1.2 * d - v)); inp.mx = go(L.x - 4 - m.x, m.vx - L.vx); inp.my = go(L.y - m.y, m.vy - L.vy); if (s.ph === 'hook' && T.near(s.me, s.load) && !T.tied(s.load, s.me)) inp.crouch = r.f % 20 < 5; }
    else if (L && !idle) [inp.mx, inp.my] = dir;
    if (solo) for (const e of s.mates) if (s.ph === 'pull') T.free(s.load, e);
    frame(w, inp); if (s.mates.some(e => T.tied(s.load, e)) && s.ph === 'hook' && !T.tied(s.load, s.me)) r.early++; }
  return { s, ...r, go: GM.STAGES['l2:fall'].go(w) }; }
const a = run([1, 1]); ok('斜め上へ 3 機で引けば助かり、結末へ進む', a.s.result === 'win' && a.go === GM.FIN && O.peri(a.s.orb) >= FALL.safe - 500, (a.f / 60).toFixed(0) + ' 秒、残り ' + a.s.me.kg.toFixed(0) + ' kg');
ok('僚機は、自機が掛けるまで掛けない', a.early === 0);
const b = run([1, 1], { solo: 1 }); ok('1 機の推進剤では足りない', b.s.result === 'fail', b.s.lost + '、近地点 ' + (O.peri(b.s.orb) / 1e3).toFixed(0) + ' km');
const c = run([1, 0]); ok('進む向きだけへ引くと、足りない', c.s.result === 'fail', '近地点 ' + (O.peri(c.s.orb) / 1e3).toFixed(0) + ' km');
const d = run(null, { idle: 1 }); ok('引かなければ、7 分ほどで機体が焼ける', d.s.result === 'fail' && O.alt(d.s.orb) <= FALL.burn && d.f / 60 > 360 && d.f / 60 < 480, (d.f / 60).toFixed(0) + ' 秒、' + d.s.lost);
process.exitCode = bad;
