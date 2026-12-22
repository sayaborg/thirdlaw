// 試作 ステージ2（勝手に進む画面）：地形だけを見て、画面に押し出されずに右の端まで通れる道があるか（検証 384 章）。
// 画面の送りを試作で実際に進めて取り、各 f の画面の中で、機体の大きさ（引数 幅 高さ px）が入るますのうち前の f から動ける所（横・縦の速さの上限 px/f は引数）を全部たどる。敵・隕石・砲は見ない。
// 使い方：node romtools/scratch/verify/s2reach_proto.js [幅 40] [高さ 48] [横 5] [縦 2]
const A = require('../../../src/sim.js'), { play, frame } = require('../../../tests/world.js');
const [bw, bh, vx, vy] = [40, 48, 5, 2].map((d, i) => +process.argv[2 + i] || d), C = 8, T = 8, w = play('v:1'), s = w.st, m = w.m; w.ghost = 1;
const W = Math.ceil(s.W / C) + 40, H = 27, memo = new Map(), sol = (i, j) => { const k = i * 64 + j; let v = memo.get(k); if (v === undefined) memo.set(k, v = !!A.solidAt(s.X(i * C + 4), s.Y(j * C + 4))); return v; };
const fm = new Map(), fits = (i, j) => { const k = i * 64 + j; let v = fm.get(k); if (v === undefined) { const a = bw / C / 2, b = bh / C / 2; v = true; for (let p = -a; p < a && v; p++) for (let q = -b; q < b; q++) if (sol(i + p, j + q)) { v = false; break; } fm.set(k, v); } return v; };
let R = new Set([Math.round(s.mx(m.x) / C) * 64 + Math.round(s.my(m.y) / C)]), f = 0, low = 1e9, lowAt = 0, camEnd = 0;
for (; f < 9000 && R.size; f++) { m.hp = m.hpMax; frame(w, {}); if (f % T) continue;
  const cam = s.camL, Q = [...R].map(k => [k, vx * T / C | 0, vy * T / C | 0]), best = new Map(Q.map(q => [q[0], q])), N = new Set();
  for (let h = 0; h < Q.length; h++) { const [k, a, b] = Q[h], i = k >> 6, j = k & 63; if (i * C >= cam + 8 && i * C <= cam + 248) N.add(k);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + di, y = j + dj, a1 = a - Math.abs(di), b1 = b - Math.abs(dj), z = x * 64 + y; if (a1 < 0 || b1 < 0 || y < 2 || y > H - 1 || x < 1 || x > W || !fits(x, y)) continue; const o = best.get(z); if (o && o[1] >= a1 && o[2] >= b1) continue; const q = [z, a1, b1]; best.set(z, q); Q.push(q); } }
  if (N.size && N.size < low) { low = N.size; lowAt = f; } if (!N.size) console.log('通れない f', f, '画面の左', cam | 0, 'px'); R = N; camEnd = cam; }
console.log('機体', bw, '×', bh, '速さの上限', vx, vy, '｜f', f, '画面の左の終わり', camEnd | 0, '／', s.W, '｜居られるますの最少', low, '（f', lowAt + '）', R.size ? '通れる' : '通れない');
