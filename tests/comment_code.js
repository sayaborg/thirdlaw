// 行の注（//）の中に入ってしまった文を探す（設計の見直し 30）。
//  CLAUDE.md の決まり 5（値の行の途中に // を書かない）と同じ種類の事故：注のあとに書いた文は働かない。
//  試作 253 で任務 6 の重力を入れる文が上の行の注の中に入り、重力が入らないまま 試作 294 まで気づかなかった。
//  見方：注の中に、文の形（if・const・let・for の始まり、または「名前 = 値;」）と、文の終わり（「; }」「);」）が両方ある行を出す。
//  文字列の中の // は数えない（引用符の数で見る）。見つかったら、文を自分の行へ出すか、注の書き方を変える。
//  見るのは src と tests（〔設計の見直し 33〕tests の試験の書きかえで同じ事故が 2 回あったので足した）
const fs = require('fs'), path = require('path');
const bad = [];
for (const d of ['src', 'tests']) { const dir = path.join(__dirname, '..', d);
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js'))) fs.readFileSync(path.join(dir, f), 'utf8').split('\n').forEach((l, i) => {
  let k = l.indexOf('//'); const odd = s => ((s.match(/'/g) || []).length % 2) || ((s.match(/`/g) || []).length % 2);
  while (k >= 0 && odd(l.slice(0, k))) k = l.indexOf('//', k + 2);
  if (k < 0) return; const c = l.slice(k);
  if (/\b(if|const|let|for)\s*\(|\)\s*\{\s*[a-zA-Z_.]+\s*=|=\s*\d+;\s/.test(c) && /;\s*\}|\);/.test(c)) bad.push(d + '/' + f + ':' + (i + 1) + '　' + c.slice(0, 100).trim()); }); }
console.log(bad.length ? bad.join('\n') + '\nNG（注の中に文がある）' : 'ok（注の中の文なし）'); process.exit(bad.length ? 1 : 0);
