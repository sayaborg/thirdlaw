// 試作：敵の操縦者が見込む止まる位置 haltX と、実際に止まった位置を、条件ごとに比べる（検証 614 章）。使い方：node haltcond_proto.js [組 …]
//  数は 実際÷見込み（かっこは 見込み m → 実際 m）。向きは進む向きのまま（逆を向く時は 613 章）。離す：方向を離す、逆：逆を押して速さが 0 になるまで
const S = require('../../../src/sim.js'), { GM } = require('../../../tests/world.js'), DT = GM.DT, W = 1e4;
const FLAT = [[-W, W, 0, -50]], SLOPE = k => [[-W, W, k > 0 ? -W * k : W * -k, -W, 0, -W * k, W * k]];
const sets = process.argv.length > 2 ? process.argv.slice(2) : ['s3walk', 'suit', 'v18', 'v48', 'v54', 'v88', 'v102', 'v104', 'v110', 'lysuit', 'lywalk', 'lyaim', 'lylob2', 'lyace5', 'lyace5b', 'lymech', 'l2r1', 'l2r2', 'l2hum', 'l2duel1', 'l2duel5'];
for (const n of sets) { const o = [];
  for (const [name, ground, jump, mx, sink] of [['床 離す', FLAT, 0, 0], ['床 逆', FLAT, 0, -1], ['半分の速さ', FLAT, 0, 0, 0.5], ['跳んで離す', FLAT, 'tap', 0], ['跳んで逆', FLAT, 'tap', -1], ['噴射して逆', FLAT, 'hold', -1]]) {
    S.setWorld(S.G0); S.setSolids(ground); const w = S.newWorld(S.PSETS[n]), m = w.m; m.hp = 1e9; const st = i => { m.hp = 1e9; S.step(w, { aimX: m.x + 30, aimY: m.y, ...i }, DT); };
    for (let i = 0; i < 480; i++) st({ mx: 0 }); const vT = m.P.vWalk * (sink || 1); for (let i = 0; i < 2400 && !(sink && m.vx > vT); i++) st({ mx: 1 });
    if (jump) { let i = 0; for (; i < 480 && !S.inAir(m); i++) st({ mx: 1, jump: true, jumpPressed: i === 0 }); for (i = 0; i < 24; i++) st({ mx: 1, jump: jump === 'hold' }); if (!S.inAir(m)) { o.push(name + ' 浮かない'); continue; } }
    const x = m.x, v = m.vx, p = S.haltX(m) - x; let i = 0; for (; i < 7200 && m.vx > 0.05 * Math.abs(v); i++) st({ mx, jump: jump === 'hold' }); const d = m.x - x; o.push(name + ' ' + (i >= 7200 ? '止まらない' : (d / p).toFixed(1)) + '（' + p.toFixed(1) + '→' + d.toFixed(1) + '）'); }
  console.log(n.padEnd(8), o.join(' | ')); }
