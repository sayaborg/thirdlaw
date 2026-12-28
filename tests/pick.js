// 変えたファイルから、回す試験の印を決める（run_all.sh --changed が使う）。node tests/pick.js [比べる枝]／--check で、印の付け忘れと綴りを調べる
//  印は run_all.sh の表の行の頭に on で書く：
//   v・l・l2・gh：ヴァルケン・レイノス・レイノス2・ガンハザードの面と敵。text：物語・時刻・命令の文。page：画面。body：4 作品が共有する物理と操縦だけを見る項目。every：何を変えても回す（起動の確認など）
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), ROOT = path.join(__dirname, '..');
const MARKS = ['v', 'l', 'l2', 'gh', 'text', 'page', 'body', 'every'];
// 上から見て、初めに合った行の印を使う。どの行にも合わないファイル（4 作品が共有する src/ の sim.js・game.js・field.js など、試験の共通の道具 world.js など）は、全部の項目
const FILES = [
  [/\.md$|^romtools\/|^assets\/original\/romdata\/|^\.gitignore$|^tests\/(run_all\.sh|pick\.js)$|^tools\//, []],   // 試作番号（tools/build.py）も含む。組み立ての誤りは every の起動の確認で見つかる
  [/^src\/vscene\.js$/, ['v', 'l2']],   // レイノス2 の任務も、この場面の仕組みに載る
  [/^src\/(vnight|veye|stage1|stage1boss|stage2|stage3|ship|vmove)\.js$|^assets\/original\/stage\ddata\.js$/, ['v']],
  [/^src\/(leynos|leynos1)\.js$|^assets\/original\/leynos1?data\.js$/, ['l']],
  [/^src\/(l2scene|l2fall|l2fire|orbit)\.js$/, ['l2']],
  [/^src\/(ldrift|lquiet)\.js$/, ['l']],
  [/^src\/tow\.js$/, ['v', 'l', 'l2']],
  [/^src\/pilot\.js$/, ['v', 'l', 'l2']],   // 操縦者の共通の部品。ガンハザードの面で使う時に、その印を足す
  [/^src\/wing\.js$/, ['v']],   // 僚機。今出るのはヴァルケンの面だけ。ほかの作品の面で使う時に、その印を足す
  [/^assets\/original\/vscenes\.js$/, ['v', 'l2']],
  [/^src\/(gunhazard|ghcut|brain)\.js$|^assets\/original\/gunhazard(data|brain)\.js$/, ['gh']],   // brain.js：行動の脚本を動かす係。今使うのはガンハザードの敵だけ
  [/^src\/(story|order)\.js$|^assets\/original\/text\//, ['text']],
  [/^src\/page\.html$|^assets\/original\/(art|bg|cells|design|frames|movie|sound|sprites)/, ['page']],
];
const items = () => { const s = fs.readFileSync(path.join(__dirname, 'run_all.sh'), 'utf8'); return s.slice(s.indexOf("<<'ITEMS'\n") + 10, s.indexOf('\nITEMS\n')).split('\n'); };
const pick = files => { const out = new Set(), rows = items();
  for (const f of files) { const t = /^tests\/(\w+\.js)$/.exec(f);
    if (t && rows.some(r => r.includes('node ' + t[1]))) { out.add(t[1]); continue; }   // 試験そのものを変えた時は、その項目
    const row = FILES.find(q => q[0].test(f)); if (!row) return ['all']; row[1].forEach(q => out.add(q)); }
  return [...out]; };
module.exports = { pick, items, MARKS };
if (require.main === module) {
  if (process.argv[2] === '--check') { const bad = items().filter(r => { const m = /^on ([\w ]+); /.exec(r); return !m || m[1].split(' ').some(q => !MARKS.includes(q)); });
    bad.forEach(r => console.log('NG  印が無いか、知らない印：' + r.slice(0, 80))); if (!bad.length) console.log('ok  どの項目にも印がある（' + items().length + ' 項目）'); process.exit(bad.length ? 1 : 0); }
  const git = (...a) => execFileSync('git', ['-c', 'core.quotePath=false', ...a], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean), base = git('merge-base', process.argv[2] || 'origin/stage2-zero-g', 'HEAD')[0];
  console.log(pick([...new Set([...git('diff', '--name-only', base), ...git('ls-files', '-o', '--exclude-standard')])]).join(' '));
}
