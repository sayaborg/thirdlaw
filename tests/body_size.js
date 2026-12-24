// 体の大きさが絵と合うか（検証 559.3）：物理の体（値の組）を持つ敵と味方の、弾の当たる高さ（立った姿勢。足の裏か箱の下の端から、頭か箱の上の端まで）と、絵の高さの差が 8 px 以内。
//  体 1 つを大きさの違う敵に使い回す誤りを見つける。全部の面を、自機を右・左へ動かして、出た物を見る（絵の画像を持つ物だけ）
const S = require('../src/sim.js'), { play, frame } = require('./world.js'), { STAGES } = require('../src/game.js'), fs = require('fs');
const art = JSON.parse(fs.readFileSync(__dirname + '/../assets/original/art.json')), pics = {};
(function walk(o) { for (const k in o) { const v = o[k]; if (typeof v === 'string' && v.startsWith('data:image')) pics[k] = v; else if (v && typeof v === 'object') walk(v); } })(art);
const tall = n => { const v = pics[n]; return v ? Buffer.from(v.split(',')[1].slice(0, 64), 'base64').readUInt32BE(20) : 0; };
// 差があってよい物：わけを書く
const WHY = { lyu_mech: '絵は箱（48 px）の上に肩と砲が 17 px 出る。原作の弾もそこは抜ける（検証 559.2）' };
const seen = new Map(), ids = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(STAGES).filter(n => STAGES[n].game && STAGES[n].has !== false && !STAGES[n].test);
for (const id of ids) for (const mx of [1, -1]) { const w = play(id, { enter: false }), px = S.GAME_U[id.split(':')[0]].px; w.ghost = 1;
  for (let f = 0; f < 1200; f++) { frame(w, { mx, jump: f % 90 < 30 }); if (f % 10) continue; for (const e of w.enemies) { const P = e.w && S.PSETS[e.pset || e.type], k = (e.pset || e.type) + '/' + e.art; if (!P || seen.has(k) || !tall(e.art)) continue;
    const low = Math.max(P.hStand - P.hip[1], -P.box[1]); seen.set(k, [id, (low + Math.max(P.box[3], P.head)) / px, tall(e.art), e.art]); } } }
let bad = 0; for (const [k, [id, h, a, n]] of seen) { const ng = Math.abs(h - a) > 8 && !WHY[n]; if (ng) bad++; console.log((ng ? 'NG  ' : 'ok  ') + k + '（' + id + '）：体 ' + h.toFixed(0) + ' px・絵 ' + a + ' px' + (WHY[n] ? '　' + WHY[n] : '')); }
console.log(seen.size + ' 種類、合わない物 ' + bad); process.exit(bad ? 1 : 0);
