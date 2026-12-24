// 原作の会話の文に、字に直せなかった符号や、途中で字を落とした跡（〔…〕〈…〉）が残っていないか（試作 608）。レイノスのページの頭の制御の符号だけは残る。文の無い版では何も見ない。node tests/talk_text.js
const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '..', 'assets', 'original', 'text'), read = f => { const p = path.join(dir, f); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null; }; let bad = 0;
const ck = (nm, L) => { const g = L.filter(t => /[〔〈]/.test(t)); if (g.length) bad = 1; console.log((g.length ? 'NG  ' : 'ok  ') + nm + '：' + L.length + ' のうち、符号の残る文 ' + g.length); };
const v = read('valken_dialog_85.tsv'), l = read('leynos_dialog.json'), l2 = read('leynos2_talk.json');
if (v) ck('ヴァルケン', v.trim().split('\n').map(q => q.split('\t')[1])); if (l) ck('レイノス', Object.values(JSON.parse(l)).flat().map(p => p.text.replace(/^(〔[^〕]*〕)+/, '')));
if (l2) ck('レイノス2', Object.values(JSON.parse(l2)).flatMap(b => Object.values(b).flat()).map(p => p.text)); process.exit(bad);
