// 試作：クリアが決まったあとにやられると、どちらになるか・次の面までの長さ・その間に動かせるか（検証 413 章）
// 使い方：python3 tools/build.py; node romtools/scratch/verify/clearordead_proto.js [html]   （画面の繰り返し page.html をそのまま動かす。入れ物は tests/page_smoke.js の頭を使う）
const src = require('fs').readFileSync('tests/page_smoke.js', 'utf8').split('// ミッション選択の画面')[0], path = require('path');
process.argv[2] = path.resolve(process.argv[2] || 'dist/thirdlaw_dev.html');
new Function('require', 'process', '__dirname', src + `
els.start.click(); const T = vm.runInContext('TL_TEST', ctx), run = (st, hit, key0) => {
  els.selStage.value = st; els.selStage._l.change.forEach(f => f({ target: { value: st, blur() {} } })); frames(60); const w = T.w(), s = w.st; if (st[1] === '2') { s.result = 'win'; s.endT = 0; } else s.clear = true;
  if (key0) key(key0, true); let out = '進まない', x0 = w.m.x; let x1 = x0;
  for (let f = 1; f <= 900; f++) { if (f === hit) w.m.hp = 0; else if (!(f > hit)) w.m.hp = Math.max(w.m.hp, 1e7); frames(1); if (T.w() !== w) { out = f + ' f で ' + T.stage(); break; } x1 = w.m.x; }
  if (key0) key(key0, false); console.log(st, hit ? 'クリアの ' + hit + ' f あとにやられる：' : 'やられない：', out, key0 ? '右を押して動いた m ' + (x1 - x0).toFixed(1) : ''); };
for (const st of ['v:0', 'v:3', 'l:1', 'l:5', 'l2:2', 'l2:4']) { run(st, 0); run(st, 60); run(st, 0, 'KeyD'); }
`)(m => require(m.startsWith('.') ? path.resolve('tests', m) : m), process, path.resolve('tests'));
