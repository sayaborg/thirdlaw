// 試作：面のあちこちから、押したまま走る（またはダッシュする）だけで倒れる所を探す（検証 644 章）
//  使い方：node slopefall_proto.js 面 walk|dash [置く間 px 40] [置く縦（地図の px。無ければ始めの高さ）] [写しの場所]。置いて 60 f 立ち、360 f 走る。倒れた所（足もとの地図の px）と、倒れる前の傾きの向きを出す
const R = process.argv[6] || '../../..', A = require(R + '/src/sim.js'), { play, frame, put } = require(R + '/tests/world.js'), [, , id, how, GAP, Y0] = process.argv, G = +GAP || 40;
const w0 = play(id, { enter: false }), s0 = w0.st, W = (s0.map && s0.map.w || 0), out = {}; let n = 0, bad = 0;
const x0 = s0.mx(w0.m.x), y0 = Y0 && Y0 !== '-' ? +Y0 : s0.my(w0.m.y), X1 = +process.env.X1 || 4096, XA = +process.env.X0 || 60;
for (let X = XA; X < X1; X += G) for (const d of [1, -1]) {
  const w = play(id, { enter: false }), s = w.st, m = w.m, up = m.y - A.groundAt(m.x, m.y), g = A.groundAt(s.X(X), s.Y(y0));
  if (!isFinite(g) || g < s.Y(y0) - 60) continue;
  const step = i => { for (const e of w.enemies) if (!e.ally) e.hp = 0; m.hp = m.hpMax; frame(w, { aimX: m.x + 30 * d, aimY: m.y, ...i }); };
  put(w, s.X(X), g + up + 0.1); m.vx = m.vy = 0; for (let f = 0; f < 60; f++) step({}); if (m.fallen || Math.abs(m.th) > 0.8 || Math.abs(s.mx(m.x) - X) > 30 || A.inAir(m)) continue;
  n++; for (let f = 0; f < 360; f++) { step({ mx: d, dash: how === 'dash' }); if (m.fallen) { bad++; const k = Math.round(s.mx(m.x) / 20) * 20 + ',' + Math.round(s.my(m.y - up) / 20) * 20 + (d > 0 ? ' 右' : ' 左'); (out[k] = out[k] || []).push(X); break; } }
}
console.log(id, how, '始めの縦', y0.toFixed(0), '走らせた', n, '倒れた', bad, Object.entries(out).map(([k, v]) => k + '（始め ' + v.join(',') + '）').join(' | '));
