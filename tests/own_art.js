// 面が描く絵と頼む音は、その作品の物だけ（検証 575。試作 617）：面を 1 つずつ動かし、地図を渡り歩き、撃ち、出た敵を倒して、描いた絵の名前と頼んだ音の番号を全部見る。絵が無くて当たりの箱で描いた物も数える（試作 617）。
//  3 作品で共通の表や、名前の引き方の抜けから、別の作品の値が届くと、ここで見つかる。node tests/own_art.js [面の名前…]
const fs = require('fs'), path = require('path'), { openPage } = require('./page_vm.js'), cases = require('./cases.js');
let html = fs.readFileSync(path.join(__dirname, '..', 'dist', 'thirdlaw_dev.html'), 'utf8'), im = {}, se = {}, box = {};
const sub = (a, b) => { if (html.split(a).length !== 2) throw new Error('見つからない：' + a); html = html.replace(a, () => b); };
sub('IMG[k].src = v; }', 'IMG[k].src = v; IMG[k].__n = k; }'); sub('const boxPut = en => {', 'const boxPut = en => { noPic(en.vart || en.type);'); sub('function seGet(id) {', "function seGet(id) { if (id) { const k = GM.seOf(w.game, id).join('_se'); seAsk(k, typeof BGMLIST !== 'undefined' && !!BGMLIST && BGMLIST.includes(k)); }");
const open = () => openPage(html, (name, a) => { const k = name === 'drawImage' && a[0] && a[0].__n; if (k) im[k] = (im[k] || 0) + 1; }, { noPic: k => { box[k] = (box[k] || 0) + 1; }, seAsk: (k, has) => { if (!has) se[k] = (se[k] || 0) + 1; } });
// 別の作品の絵か：名前から、置き場の頭（vx_・vx_shot_・far_・pri_ など）を除いた頭で見る。レイノス l・ly、レイノス2 l2、ガンハザード gh（顔は g_）。ヴァルケンの共通の場面の道具で描く地図 vs21〜vs27 は、レイノス2 の面の地図
const bare = k => k.replace(/^(vx_shot_|vx_|far_|pri_|face_|skin_)+/, ''), OWN = { v: k => !/^l(\d|y|2)/.test(bare(k)), l: k => /^(l(?!2)|\d)/.test(bare(k)), l2: k => /^(l2|vs2[1-7])/.test(bare(k)), g: k => /^g(h|_)/.test(bare(k)) };
let bad = 0; const want = process.argv.slice(2).filter(a => !a.startsWith('--')), N = 1500, tp = '(x, y) => { const w = TL_TEST.w(), s = w.st, m = w.m; const dx = s.X(x) - m.x, dy = s.Y(y) - m.y; m.x += dx; m.y += dy; for (const f of m.feet) { f.x += dx; f.y += dy; } }';
// 面ごとに画面を開き直す（結末の動画の後など、前の面の続きを持ちこまない）
const go = cases(st => { const pg = open(), T = pg.run('TL_TEST'), move = pg.run(tp); pg.go(st); pg.frames(20); for (const o of [im, se, box]) for (const k in o) delete o[k]; const age = new Map(); let killed = 0;
  for (let k = 0; k < N; k++) { const w = T.w(), s = w.st, m = w.m; m.hp = m.hpMax; s.lost = null; T.fire(k % 40 < 20); T.keys.d = k % 200 < 120;
    if (k % 100 === 99 && s.W) move((k / 100 * 640) % s.W, 200 + Math.floor(k / 100) % 5 * 80);
    for (const e of w.enemies) { if (!(e.hp > 0) || e.ally) continue; const n = (age.get(e) || 0) + 1; age.set(e, n); if (n === 45) { e.hp = 0; killed++; } }   // 出て 45 f 見てから倒す
    pg.frames(1); }
  const g = st.split(':')[0], no = Object.keys(im).filter(k => !OWN[g](k)), ng = no.length || Object.keys(box).length || Object.keys(se).length; if (ng) bad++;
  console.log((ng ? 'NG  ' : 'ok  ') + st + '：描いた絵 ' + Object.keys(im).length + ' 種類、倒した敵 ' + killed + (no.length ? '、別の作品の絵 ' + no.join(' ') : '') + (Object.keys(box).length ? '、絵が無くて箱で描いた物 ' + Object.keys(box).join(' ') : '') + (Object.keys(se).length ? '、ファイルの無い音 ' + Object.keys(se).join(' ') : '')); });
for (const st of open().sts) if (!st.startsWith('t:') && (!want.length || want.includes(st))) go(st);
process.exitCode = bad ? 1 : 0;
