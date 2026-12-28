// ブラウザ用の A の一覧の抜け（設計の見直し 09）：src/ の各ファイルは node では require('./sim.js') を A にし、ブラウザでは自分で書いた一覧 { … } を A にする。
//  一覧に無い名前を A.名前 で使うと、node の試験は通るのにブラウザだけで止まる（rnd・perFrame・leynosArms などで何度も起きた）。
//  ここでは各ファイルの A.名前 が全部その一覧にあるかを確かめる。l2scene.js は vscene.js の A（V.kit.A）を使う
const fs = require('fs'), path = require('path'), SRC = path.join(__dirname, '../src');
const listOf = src => { const i = src.indexOf("const A = node ? require('./sim.js') : {"); if (i < 0) return null;
  let j = src.indexOf('{', i + 30), d = 0, k = j; for (; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && --d === 0) break; }
  const body = src.slice(j + 1, k), names = new Set(); bare.clear(); let dep = 0, cur = '';
  for (const ch of body + ',') { if ('({['.includes(ch)) dep++; if (')}]'.includes(ch)) dep--; if (ch === ',' && dep === 0) { const m = cur.trim().match(/^([A-Za-z_$][\w$]*)\s*(:?)/); if (m) { names.add(m[1]); if (!m[2]) bare.add(m[1]); } cur = ''; } else cur += ch; }
  return names; };
//  逆向きも見る（設計の見直し 15）：一覧の「名前だけ」の項目は、ブラウザでは sim.js の一番外の名前を引く。sim.js から消えた名前が一覧に残ると、ブラウザだけで ReferenceError になる（全体の P を消したとき stage1boss.js で起きた）
const SIMTOP = new Set([...fs.readFileSync(path.join(SRC, 'sim.js'), 'utf8').matchAll(/^(?:const|let|var|function)\s+([A-Za-z_$][\w$]*)/gm)].map(m => m[1]));
const bare = new Set();
const used = src => new Set([...src.matchAll(/\bA\.([A-Za-z_$][\w$]*)/g)].map(m => m[1]));
const lists = {}, gone = {}; for (const f of fs.readdirSync(SRC).filter(f => f.endsWith('.js') && f !== 'sim.js')) { lists[f] = listOf(fs.readFileSync(path.join(SRC, f), 'utf8')); gone[f] = [...bare].filter(k => !SIMTOP.has(k)).sort(); }
const owner = { 'l2scene.js': 'vscene.js', 'vnight.js': 'vscene.js', 'veye.js': 'vscene.js', 'lquiet.js': 'vscene.js', 'l2fire.js': 'vscene.js', 'l2fall.js': 'vscene.js', 'ldrift.js': 'vscene.js', 'ghcut.js': 'gunhazard.js' };   // A を借りるファイル → 一覧を持つファイル
let bad = 0, n = 0;
for (const f in lists) { const L = lists[owner[f]] || lists[f]; if (!L) continue; n++;
  const miss = [...used(fs.readFileSync(path.join(SRC, f), 'utf8'))].filter(k => !L.has(k)).sort();
  if (miss.length) { bad++; console.log(f + '：一覧に無い ' + miss.join('・')); }
  if (gone[f].length) { bad++; console.log(f + '：一覧の名前が sim.js に無い ' + gone[f].join('・')); } }
console.log(bad ? '抜けあり（' + bad + ' ファイル）' : 'ok（' + n + ' ファイル、抜けなし）'); process.exitCode = bad ? 1 : 0;
