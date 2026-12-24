// 試作：自機と敵の機体の主な動きを、平らな面で同じ入力で測り、版ごとに 1 行ずつの表（TSV）にする（検証 653 章）。使い方：node motionhist_proto.js 版の置き場 [機体 …]
//  出す値（秒・m・m/s）：歩き 90 % まで／最高／止まるまでの秒・m／歩きから逆へ向き直すまで（逆向き 50 %）・行き過ぎ m、ダッシュ 1・2 秒の m／5 秒の速さ／離して止まるまでの秒・m／逆へ、
//  その場の跳び（軽く・長く）の高さ m・押してから離れるまで・着いてから歩き 50 % まで、前へ押しながらの跳びの進み、走り跳びの進み、撃ちながら 3 秒歩く m、後ろを撃ちながら歩く m、起き上がりの秒
const R = require('path').resolve(process.argv[2]), S = require(R + '/src/sim.js'), { play, frame } = require(R + '/tests/world.js');
const N = process.argv.length > 3 ? process.argv.slice(3) : ['v', 'l', 'l2', 'suit', 'l_suit', 'l2d1'];
const up = m => m.feet.some(f => f.st === 'ST' || f.st === 'RL');
for (const mech of N) { const o = {}; const put = (k, v) => o[k] = v == null ? '-' : +v.toFixed(2);
  const go = () => { const w = play('t:flat', { enter: false, mech }), m = w.m; const st = (i, n = 1) => { for (let k = 0; k < n; k++) { m.hp = m.hpMax; const b = i.back; frame(w, { aimX: m.x + (b ? -30 : i.mx < 0 ? -30 : 30), aimY: m.y, ...i }); } }; st({}, 120); return [m, st, w]; };
  // f が真になるまでの秒（無ければ null）
  const till = (st, i, f, lim = 600) => { for (let k = 1; k <= lim; k++) { st(i); if (f()) return k / 60; } return null; };
  const halt = (m, st) => { const x = m.x; let q = 0, k = 0, t = null, xx = x; for (k = 1; k <= 900; k++) { st({}); if (Math.abs(m.vx) < 0.3) { if (!q++) { t = k; xx = m.x; } if (q > 20) break; } else q = 0; } return [q > 20 ? t / 60 : null, xx - x]; };
  try { let [m, st] = go(), vs = [], x0; for (let k = 0; k < 300; k++) { st({ mx: 1 }); vs.push(m.vx); } const top = vs.slice(-120).reduce((a, b) => a + b) / 120; put('歩90%', (vs.findIndex(v => v >= 0.9 * top) + 1) / 60); put('歩m/s', top);
    let [t, d] = halt(m, st); put('歩止秒', t); put('歩止m', d);
    [m, st] = go(); st({ mx: 1 }, 180); x0 = m.x; let far = x0; put('歩逆秒', till(st, { mx: -1 }, () => { far = Math.max(far, m.x); return m.vx <= -0.5 * top; })); put('歩逆m', far - x0);
    [m, st] = go(); x0 = m.x; st({ mx: 1, dash: true }, 60); put('ダ1秒m', m.x - x0); st({ mx: 1, dash: true }, 60); put('ダ2秒m', m.x - x0); st({ mx: 1, dash: true }, 180); put('ダ5秒m/s', m.vx);
    [t, d] = halt(m, st); put('ダ止秒', t); put('ダ止m', d);
    [m, st] = go(); st({ mx: 1, dash: true }, 180); x0 = far = m.x; put('ダ逆秒', till(st, { mx: -1, dash: true }, () => { far = Math.max(far, m.x); return m.vx <= -5; })); put('ダ逆m', far - x0);
    // 跳ぶ：押す f、横の入力
    const jump = (hold, inp, pre) => { [m, st] = go(); st(inp, pre); const y0 = m.y, x1 = m.x; let off = null, land = null, h = 0, xo = 0; for (let k = 1; k <= 900 && land == null; k++) { st({ ...inp, jump: k <= hold, jumpPressed: k === 1 }); h = Math.max(h, m.y - y0); if (off == null && !up(m)) { off = k; } else if (off != null && k > off + 6 && up(m)) land = k; } return { h, off: off && off / 60, air: land && (land - off) / 60, dx: m.x - x1 }; };
    let j = jump(4, {}, 1); put('短跳m', j.h); put('離れ秒', j.off); put('着後歩秒', till(st, { mx: 1 }, () => m.vx >= 0.5 * top && up(m)));
    j = jump(40, {}, 1); put('長跳m', j.h); put('長滞空', j.air); j = jump(4, { mx: 1 }, 0); put('前跳進m', j.dx); j = jump(4, { mx: 1 }, 120); put('走跳進m', j.dx); put('走跳m', j.h);
    [m, st] = go(); x0 = m.x; st({ mx: 1, fire: true }, 180); put('撃歩3秒m', m.x - x0); [m, st] = go(); st({ mx: 1 }, 120); x0 = m.x; st({ mx: 1, fire: true, back: 1 }, 180); put('後撃歩3秒m', m.x - x0);
    if (S.topple) { [m, st] = go(); m.vx = 6; S.topple(m, 1); S.topple(m, 1); let g = false; put('起秒', till(st, {}, () => { g = g || !!m.getup; return g && !m.getup && Math.abs(S.wrap(m.th)) < 0.2 && up(m); }, 900)); }
  } catch (e) { o.err = String(e.message).slice(0, 60); }
  for (const k in o) console.log([R.split('/').pop(), mech, k, o[k]].join('\t')); }
