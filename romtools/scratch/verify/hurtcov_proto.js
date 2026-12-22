// 試作：自機へ傷を入れる行（A.hurt・A.loseJ・hurt）のうち、台本で一度も働かなかった行を出す（検証 383 章）。NODE_V8_COVERAGE の出力（フォルダ）を読む。
// 使い方：NODE_V8_COVERAGE=/tmp/cov node 台本…　のあと  node romtools/scratch/verify/hurtcov_proto.js /tmp/cov
const fs = require('fs'), path = require('path'), dir = process.argv[2], ROOT = path.resolve(__dirname, '../../..') + '/src/', hit = {}, all = {};
for (const f of fs.readdirSync(ROOT).filter(f => f.endsWith('.js') && !/data|sim/.test(f))) { const t = fs.readFileSync(ROOT + f, 'utf8'); all[f] = [...t.matchAll(/A\.(hurt|loseJ)\(/g)].filter(m => !t.slice(t.lastIndexOf('\n', m.index), m.index).includes('// ')).map(m => m.index); all[f].t = t; }
for (const j of fs.readdirSync(dir)) for (const r of JSON.parse(fs.readFileSync(path.join(dir, j))).result) { const f = path.basename(r.url); if (!r.url.includes('/src/') || !all[f]) continue;
  for (const p of all[f]) { let best = null; for (const F of r.functions) for (const g of F.ranges) if (g.startOffset <= p && p < g.endOffset && (!best || g.endOffset - g.startOffset < best.endOffset - best.startOffset)) best = g; if (best) hit[f + p] = (hit[f + p] || 0) + best.count; } }
for (const f in all) for (const p of all[f]) { const n = hit[f + p] || 0, t = all[f].t; console.log(n ? '働いた' : '★一度も', n, f + ':' + t.slice(0, p).split('\n').length, t.slice(Math.max(0, p - 60), p + 40).replace(/\n/g, ' ')); }
