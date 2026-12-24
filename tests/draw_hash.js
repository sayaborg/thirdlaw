// 描画の照合（段階 3）：組み立てた HTML を、ブラウザなしで全部の面について 600 フレームずつ動かし、描く命令（名前と引数）を全部つないだ照合の値を出す。
//   node tests/draw_hash.js [dist/thirdlaw_dev.html] [--stages]
// 動きを変えない作りの直し（描き分けを表にする など）で、描く物が 1 つも変わっていないことを確かめる。乱数は固定の列にする。
// 変わったら、直す前の HTML でも回して、--stages の面ごとの数と照合の値を比べる。
// 乱数の列は面ごとに初めからにする（2026-12-17。前は列が面をまたいで続き、1 つの面で乱数を引く回数が変わると、後の面の数も全部変わって見えた）。
const fs = require('fs'), crypto = require('crypto'), path = require('path'), { openPage } = require('./page_vm.js');
const file = process.argv.slice(2).find(a => !a.startsWith('--')) || path.join(__dirname, '..', 'dist', 'thirdlaw_dev.html');
let H = crypto.createHash('md5'), P = H, n = 0;   // H 全部、P 今の面だけ
const pg = openPage(fs.readFileSync(file, 'utf8'), (name, a) => { n++; const q = name + a.map(v => typeof v === 'number' ? v.toFixed(3) : typeof v === 'string' ? v : typeof v).join(','); H.update(q); if (P !== H) P.update(q); }), out = [];
H = crypto.createHash('md5'); n = 0;   // 数えるのは面を動かす分だけ（始めの画面の分は入れない）
for (const st of pg.sts) { pg.go(st); const n0 = n; P = crypto.createHash('md5'); pg.key('KeyD', true); pg.frames(400); pg.key('KeyD', false); pg.frames(200); out.push(st + ':' + (n - n0) + ':' + P.digest('hex').slice(0, 6)); }
console.log('面 ' + pg.sts.length + '・描く命令 ' + n + ' 回、照合の値 ' + H.digest('hex').slice(0, 10)); if (process.argv.includes('--stages')) console.log(out.join(' '));
