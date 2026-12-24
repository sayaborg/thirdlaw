// 面の始めの会話（検証 517.1。試作 564）：$84:A285 を呼ぶ 4 場面で、決まった f に 1 度だけ出る。前の会話が出ている間は、終わるのを待つ。
//  場面 3 の椅子の操縦者の会話（台本の数え 131 の次の f）と、場面 17 の腕の弾（数え 44〜0 の 12 発。検証 427.4）も見る
global.VKTEXT = null; global.VKDLG = [];
const S = require('../src/sim.js'), { play, GM } = require('./world.js'), PER = Math.round(1 / 60 / GM.DT); let bad = 0;
const say = (ok, t) => { if (!ok) bad = 1; console.log((ok ? 'ok  ' : 'NG  ') + t); };
const TK = require('../src/talk.js'), T0 = TK.say, heard = []; let now = 0; TK.say = (s, g, t, sec, id) => { heard.push([now, id]); return T0(s, g, t, sec, id); };
const run = (id, F) => { heard.length = 0; now = 0; const w = play(id, { enter: false }); w.ghost = 1; for (now = 1; now <= F; now++) for (let k = 0; k < PER; k++) GM.tick(w, {}); return w; };
for (const [id, f, q] of [['v:1', 4, '8ADF'], ['v:2', 10, '8CDC'], ['v:3', 144, '8E38'], ['v:8', 128, '9853']]) { run(id, 200); const L = heard.filter(h => h[1] === q); say(L.length === 1 && L[0][0] === f, id + ' の始めの会話 ' + q + '：' + L.map(h => h[0]).join('・') + ' f（原作 ' + f + '）'); }
{ global.VKTEXT = { 8835: [{ text: '一' }, { text: '二' }, { text: '三' }], 8824: [{ text: '四' }] }; run('v:0', 700); const at = q => heard.filter(h => h[1] === q).map(h => h[0]); say(at('8835').join() === '32' && at('8824').length === 1 && Math.abs(at('8824')[0] - 572) < 6, 'v:0 の始めの会話：艦長 ' + at('8835') + ' f、自機 ' + at('8824') + ' f（原作 32・478。後のは、前の会話 3 頁が終わるのを待つ）'); global.VKTEXT = null; }
{ const S3 = require('../src/stage3.js'), e = { p: S3.PEOPLE[2], row: 0, c: 1, v: 0, fr: 0 }; let n = 0; while (!e.talk && n < 300) { n++; S3.manStep(e); } say(e.talk === '8E75' && e.c === 133, '場面 3 の操縦者の会話 ' + e.talk + '：台本の数え ' + (e.c - 1) + '（原作 131 を過ぎた 132）'); }
process.exit(bad);
