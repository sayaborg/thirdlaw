// 物語（docs/STORY.md）の表：どの任務にも記録がある・順番は年の順・用語の読みかえは、どの行も原作の文に当たり、元の言葉が残らず、切れば原作の文に戻る。node tests/story.js
const fs = require('fs'), path = require('path'), STORY = require('../src/story.js'), GM = require('../src/game.js');
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
const steps = STORY.steps(GM.MISSIONS), play = steps.filter(s => s.kind === 'play').map(s => s.id), ids = GM.MISSIONS.map(m => m.id);
say(play.length === ids.length && ids.every(q => play.includes(q)) && new Set(steps.map(s => s.id)).size === steps.length, '物語の段 ' + steps.length + '、うち任務 ' + play.length + '（全部の任務が 1 回ずつ）');
{ const Y = STORY.CHAPTERS.filter(c => c.game).map(c => +c.y); say(Y.every((y, i) => !i || y > Y[i - 1]), '作品の章は年の順：' + Y.join('・')); }
{ const no = ids.filter(q => !STORY.RECORDS[q]), over = Object.keys(STORY.RECORDS).filter(q => !ids.includes(q)); say(!no.length && !over.length, '任務の記録' + (no.length ? '、無い：' + no : '') + (over.length ? '、任務が無い：' + over : ' 全部ある')); }
{ const done = new Set(), seen = []; for (let s; (s = STORY.next(steps, done));) { seen.push(s.id); done.add(s.id); } say(seen.join() === steps.filter(s => !s.side).map(s => s.id).join(), '続きは、いつも始めの未読（寄り道は飛ばす）'); }
{ const at = id => steps.find(s => s.id === id), f = (done, id) => JSON.stringify(STORY.skipped(steps, new Set(done), at(id))), side = steps.filter(s => s.side).map(s => s.id);
  say(side.join() === Object.keys(STORY.SIDE).join() && f([], 'R2') === '{}' && f([], 'R6') === '{"late3":1}' && f(['R3'], 'R6') === '{}' && f([], 'L1') === '{}', '寄り道 ' + side + '：飛ばすと、同じ章の後の任務でだけ印が立つ'); }
say(STORY.record('V3', true) !== STORY.record('V3', false) && STORY.record('V1', true) === STORY.record('V1', false) && STORY.record('無い', true) === null, '未達の記録は、組のある任務だけ');
say(STORY.record('V1', true, 'あ').endsWith('計器：あ') && !STORY.record('V1', true, '').includes('計器'), '計器の値は、ある時だけ記録の終わりに付く');
// 用語：build.py が入れる原作の文と同じ物を読んで、読みかえの行を 1 つずつ当てる
const D = path.join(__dirname, '..', 'assets', 'original', 'text'), rd = f => fs.readFileSync(path.join(D, f), 'utf8'), all = (o, a = []) => { if (o && typeof o === 'object') { if (typeof o.text === 'string') a.push(o.text); Object.values(o).forEach(v => all(v, a)); } return a; };
if (fs.existsSync(D)) { const T = { g: all(JSON.parse(rd('gunhazard_dialog.json'))), v: rd('valken_dialog_85.tsv').split('\n').filter(l => l.startsWith('$85:')), l: all(JSON.parse(rd('leynos_dialog.json'))), l2: all(JSON.parse(rd('leynos2_talk.json'))) };
  for (const g in STORY.WORDS) { const bad = []; let n = 0; let L = T[g]; for (const [from, to] of STORY.WORDS[g]) { const hit = L.filter(t => t.includes(from)).length; n += hit; if (!hit) bad.push(from + '（当たらない）'); L = L.map(t => t.split(from).join(to)); if (!to.includes(from) && L.some(t => t.includes(from))) bad.push(from + '（残る）'); }
    say(!bad.length, GM.GAMES[g].name + ' の読みかえ ' + STORY.WORDS[g].length + ' 語、' + n + ' か所' + (bad.length ? '：' + bad.join('、') : '')); }
  global.L2TALKS = JSON.parse(rd('leynos2_talk.json')); const TALK = require('../src/talk.js'), t = () => TALK.pagesOf('l2', '2:3')[0].text, a = t(); TALK.reword(STORY.WORDS); const b = t(); TALK.reword(null); say(a !== b && t() === a, '切れば原作の文に戻る'); }
