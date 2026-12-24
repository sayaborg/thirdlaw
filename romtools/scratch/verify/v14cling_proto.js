// 試作：場面 14 のエースが自機のそばに居る f・跳び・突進・体当たり・57 度をこえて傾いた回数・自機の傷（検証 604 章）。自機の動きは 4 通り（置いたまま・左右に歩いて跳ぶ・地図の横 256・480 に固定）
// 使い方：[R=src の写しの場所] node romtools/scratch/verify/v14cling_proto.js
const R = process.env.R || require('path').join(__dirname, '../../..'), A = require(R + '/src/sim.js'), { play, frame, put } = require(R + '/tests/world.js');
const tip = m => Math.abs(Math.atan2(Math.sin(m.th), Math.cos(m.th))) > 1;
for (const q of ['idle', 'lr', 'mid', 'right']) { const w = play('v:14', { enter: false }), s = w.st, m = w.m; let J = 0, dash = 0, hits = 0, tum = 0, down = 0, near = 0, hurt = 0, pa = 0, pd = 0, pt = 0, pb = 0; const X = [], after = []; for (let i = 0; i < 90; i++) { m.hp = m.hpMax; frame(w, {}); } const Y0 = m.y; /* 自分の足で立った高さに置く（605 章で直した。前は原作の縦 931 を体のまん中として置き、床へ 33 px 沈めていた） */ let hf = -999;
  for (let f = 0; f < 6060; f++) { m.hp = m.hpMax; if (q === 'mid' || q === 'right') { put(w, s.X(q === 'mid' ? 256 : 480), Y0); m.vx = m.vy = 0; }
    frame(w, q === 'lr' ? { mx: Math.floor(f / 240) % 2 ? -1 : 1, jump: f % 90 < 20 } : {}); hurt += (m.hpMax - m.hp) / w.dmgJ; if (f < 60) continue;
    const e = s.ace, g = e.w.m, a = A.inAir(g), d = e.dashT > 0, t = tip(g), b = e.back || 0; if (b > pb) { hits++; hf = f; } J += a && !pa; dash += d && !pd; if (t && !pt) { tum++; if (f - hf < 12) after.push(f - hf); } down += t; pa = a; pd = d; pt = t; pb = b; const x = Math.abs(g.x - m.x) / A.gameUnits('v').px; X.push(x); near += x < 48; }
  X.sort((a, b) => a - b); console.log(q, '横の差の中央', X[X.length >> 1] | 0, '48 px 以内', near, '跳び', J, '突進', dash, '体当たり', hits, '傾いた回数', tum, '（体当たりの 12 f のうち', after.length + '）', '傾いていた f', down, '傷', Math.round(hurt)); }
