// 試験の台本の「場合」を番号で選ぶ共通の仕組み。
// 台本の中で、1 つの場合を動かす関数を cases() で包む：const run = require('./cases.js')(function (...) { ... });
// 包んだ関数は、呼ばれた順に 0, 1, 2, … と番号が付く。引数 --case で選んだ番号の物だけを動かす：
//   --case=3   3 番だけ　　--case=3-   3 番から最後まで　　（無ければ全部）
// どの場合もたがいに独立（世界を毎回作り直す）である台本にだけ使う。分けて動かした出力を番号の順に並べると、全部を一度に動かした出力と同じになる。
const arg = process.argv.find(a => a.startsWith('--case='));
const m = arg && /^--case=(\d+)(-?)$/.exec(arg);
if (arg && !m) throw new Error('--case の書き方は N か N- : ' + arg);
const lo = m ? +m[1] : 0, hi = m && !m[2] ? +m[1] : Infinity;
let k = 0;
module.exports = f => function (...a) { const i = k++; if (i >= lo && i <= hi) return f.apply(this, a); };
