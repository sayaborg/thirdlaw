// レイノス2 の地図の点滅する灯り（試作 534）：場面の表の欄 lamps。1 周りの長さは実機の測り（64・128・256 f）、置く所は地図の中、同じ所に 2 つの灯りは無い
const D = require('../src/data.js').VSCENES; let ok = 1, n = 0; const say = (good, t) => { ok &= good; console.log(t + (good ? '' : '　NG')); };
for (const d of Object.values(D)) for (const [key, L] of Object.entries(d.lamps || {})) { const len = L.map(q => q.cyc.reduce((a, c) => a + c[1], 0)), at = L.flatMap(q => q.at), seen = new Set(); let over = 0, out = 0;
  for (const [x, y, w, h] of at) { out += x < 0 || y < 0 || x + w > d.W || y + h > d.H; for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) { const k = j * d.W + i; over += seen.has(k); seen.add(k); } }
  n++; say(len.every(f => [64, 128, 256].includes(f)) && L.every(q => q.at.length && q.cyc.every(c => /^#[0-9a-f]{6}$/.test(c[0]) && c[1] > 0)) && !out && !over, key + '：灯り ' + L.length + ' 種類、1 周り ' + len.join('・') + ' f、' + seen.size + ' 点'); }
say(n > 0, '灯りのある地図 ' + n + ' 枚'); process.exit(ok ? 0 : 1);
