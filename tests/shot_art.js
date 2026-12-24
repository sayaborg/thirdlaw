// 弾の絵（試作 422〜424。描き方は src/page.html の shotPic）：弾を出す所が名ざす絵 art と、場面の弾の飛び方 mv の絵が、原作の絵にも仮の絵の代わり（shotEn）にも行き先があるか。node tests/shot_art.js
const fs = require('fs'), path = require('path'), D = path.join(__dirname, '..'), art = JSON.parse(fs.readFileSync(D + '/assets/original/art.json', 'utf8'));
const src = ['vscene', 'stage2', 'stage3', 'stage1boss'].map(n => fs.readFileSync(`${D}/src/${n}.js`, 'utf8')).join('\n'); let ok = 1;
const has = n => art['vx_shot_' + n] || art['vx_shot_' + n + '_dir'] || art['vx_shot_' + n + '_rot'] || art[n], names = new Set();
for (const [, a] of src.matchAll(/(?:foeShot|shotH)\([^;]*?art: ('[^']+'|\[[^\]]+\]\[i\])/g)) for (const [, n] of a.matchAll(/'([^']+)'/g)) names.add(n);
for (const [, n] of src.matchAll(/q\.art = (?:[^;']*)'([^']+)'/g)) names.add(n);
const mv = [...src.slice(src.indexOf('const SHOTMV'), src.indexOf('const LOB30')).matchAll(/^ {4}([a-z]\w*): \{/gm)].map(q => q[1]); for (const n of mv) names.add(n);
// レイノス：弾を出す所（leynos.js・leynos1.js）の art と、自機の武器の表 LWPN の art（番号 1〜14 の全部）、無印の弾 l・味方と自機の l・lray
const ly = ['leynos', 'leynos1'].map(n => fs.readFileSync(`${D}/src/${n}.js`, 'utf8')).join('\n'), A = require('../src/sim.js'), lw = A.LWPN.art.slice(1), n0 = names.size;
for (const [, n] of ly.matchAll(/(?:\bart: |bl, art = |\], )'(l(?:gl|ray|hm|ball|shell|frag|r2))'/g)) names.add(n); for (const n of [...lw, 'l', 'lown', 'lrayown', 'ldc']) names.add(n); const nl = names.size - n0;
// レイノス2：敵の弾の記録 L2B の 8 つ目の欄（絵の番号。0 は絵の無い弾）と、自機の武器の表 L2WPN の art（光線・拳・幕・盾のほかは全部）
const l2 = fs.readFileSync(D + '/src/l2scene.js', 'utf8'), L2B = eval('(' + l2.match(/const L2B = (\{.*?\});/s)[1] + ')'), pics = Object.values(L2B).map(b => b[7]), n2 = names.size; for (const i of pics) if (i) names.add('l2e' + i);
const guns = Object.values(A.L2WPN).filter(q => q.k === 'gun' || q.k === 'ms'); for (const q of guns) names.add(q.art); const n3 = names.size - n2;
// ヴァルケンの自機：武器の表 VWPN の art（レベルごと。PUNCH は弾でなく、上半身と腕の絵）。跡と雲の絵は sim.js の TRAIL と BLAST の art。光の線（VWPN の LASER と L2WPN の la）は、始めの _in と繰り返しの _loop の 2 枚。太さのあるヴァルケンの線は、閉じる間の _out も
for (const k in A.VARM) if (A.VARM[k].art) names.add(A.VARM[k].art);   // 敵の銃の表（原作の組の ＋2E の語。試作 627）
const VA = A.VWPN.art, bm = [...new Set([...VA[1], ...Object.values(A.L2WPN).filter(q => q.k === 'la').map(q => q.art)])], own = [...VA[0], ...VA[2], ...VA[3], ...['vmistail', 'vnaptail', 'l2smoke', 'v3frag', 'vitH', 'vitP', 'vitW', 'lsmoke', 'v4jet', ...Object.values(A.BLAST).map(b => b.art).filter(Boolean)], ...bm.flatMap(n => [n + '_in', n + '_loop']), ...VA[1].map(n => n + '_out')]; for (const n of own) names.add(n); for (const [, n, p] of src.matchAll(/\bpic: '(v\d\w+)'( \+)?/g)) if (!p) names.add(n); names.add('v5suit0'); names.add('v5suit1');   // 語 1 つの絵で描く物（欄 pic。試作 432）

// 絵をくじで選ぶ爆発（page.html の表 BOOM）は、選ばれる絵の全部を見る（試作 455）
const BOOM = eval(fs.readFileSync(D + '/src/page.html', 'utf8').match(/const BOOM = (.*?);\n/)[1]);
for (const k in BOOM) { names.delete(k); for (const n of BOOM[k]) names.add(n); }
const miss = [...names].filter(n => !has(n)); ok = !miss.length && n0 > 12 && mv.length === 7 && lw.length === 14 && lw.every(Boolean) && nl === 14 && pics.every(i => i >= 0 && i < 16) && guns.every(q => q.art) && n3 === 33 && bm.length === 6 && VA.length === A.VWPN.name.length;
console.log((ok ? 'ok  ' : 'NG  ') + '弾の絵：名前 ' + names.size + '（うち飛び方 ' + mv.join('・') + '。レイノス ' + nl + '、レイノス2 ' + n3 + '、光の線 ' + bm.length + '）、絵の無い名前 ' + (miss.join('・') || '無し')); process.exit(ok ? 0 : 1);
