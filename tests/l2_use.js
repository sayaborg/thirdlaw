// レイノス2 の置き場の行をいつ使うか（行の欄 use。検証 73.1・608.2・609.1）：難しさ gl の範囲・くり返す rep・番地の値 need を、組を通る時に見る。原作の値は面の中身（tools/make_valken_scenes.py が写す）
const S = require('../src/sim.js'), { play, frame, put } = require('./world.js'), VS = require('../src/vscene.js'), T = VS.kit.l2t;
let ok = 1; const say = (good, t) => { ok &= good; console.log(t + (good ? '' : '　NG')); };
// 組の鍵の前と後ろに自機を交互に置き、その行の物が出た回数を数える
const pass = (n, pick, gls) => { const w = play('l2:' + n, { enter: false }), s = w.st; w.ghost = 1; T.l2free(s, 1); const t = s.todo.find(t => pick(t.o)), o = t.o, ax = s.zn.kax, key = s.d.l2.keys[o[10]]; s.todo.forEach(q => { if (q !== t) q.done = 1; });
  const seen = new Set(), out = [], go = d => { const at = ax ? [o[0], key + d] : [key + d, o[1]]; put(w, s.X(at[0]), s.Y(at[1])); VS.cam(w, Infinity); frame(w, {}); for (const e of s.act) seen.add(e); for (const e of [...s.act]) { e.hp = 0; e.gone = 1; } frame(w, {}); };
  go(-60); for (const gl of gls) { s.gl = gl; const a = seen.size; for (let i = 0; i < 3; i++) { go(60); go(-60); } out.push(seen.size - a); } return { out, o }; };
const once = pass(1, o => o[7] === 'r1' && !o[9], [3]).out; say(once[0] === 1, '印の無い行：鍵を 6 回越えて ' + once[0] + ' 回（原作 1）');
const rep = pass(2, o => o[7] === 'r6' && o[9] && o[9].rep && !o[9].gl, [3]).out; say(rep[0] >= 5, 'くり返す行（任務 2 の飛ぶ敵）：鍵を 6 回越えて ' + rep[0] + ' 回（原作は越えるたび）');
const G = o => o[7] === 'r1' && o[9] && o[9].gl && o[9].gl[0] === 5, up = pass(1, G, [3, 4, 5, 5]).out; say(up.join() === '0,0,1,0', '難しさ 5 の行：GL 3・4・5・5 で ' + up.join('・') + ' 回（原作 0・0・1・0）');
const both = pass(2, o => o[7] === 'r6' && o[9] && o[9].rep && o[9].gl && o[9].gl[0] === 5, [3, 5, 3]).out; say(both[0] === 0 && both[1] >= 5 && both[2] >= 5, 'くり返す難しさ 5 の行：GL 3・5・3 で ' + both.join('・') + ' 回（1 度合えば、GL が下がっても出る）');
const all = [1, 2, 3, 4, 5, 6].map(n => { const d = play('l2:' + n, { enter: false }).st.d.l2, R = [d, ...(d.zones || [])].flatMap(z => z.sp || []).filter(o => o[9]); return [R.filter(o => o[9].gl).length, R.filter(o => o[9].rep).length].join('/'); }); say(all.join() === '7/0,6/14,0/1,3/0,0/0,0/0', '任務 1〜6 の「難しさ／くり返す」行の数：' + all.join('・'));
console.log(ok ? 'ok' : 'NG'); process.exit(ok ? 0 : 1);
