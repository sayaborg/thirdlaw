// 結末と始まりの動画（設計の見直し 112・試作 612）：作品の最後の面が、結末の動画の名前を返すか。名前の動画が assets/original/movie/ にあるか（原作のデータがある版だけ）
const fs = require('fs'), S = require('../src/sim.js'), G = require('../src/game.js'), { play } = require('./world.js'); let bad = 0;
const ok = (t, c) => { if (!c) bad = 1; console.log((c ? 'ok  ' : 'NG  ') + t); }, dir = __dirname + '/../assets/original/movie/';
for (const [id, set, want] of [['v:17', s => { s.ending = 'normal'; }, 'v_normal'], ['v:17', s => { s.ending = 'both'; }, 'v_both'], ['l:8c', s => { s.clear = 1; }, 'l_end'], ['l2:7', s => { s.ending = 'end'; }, 'l2_end']]) {
  const w = play(id); set(w.st); const R = G.STAGES[id], n = (R.go(w) || R.next(w)) === G.FIN && R.film(w); ok(`${id} の結末：${n}`, n === want && fs.existsSync(dir + n + '.mp4')); }
{ const id = 'v:16', w = play(id); ok(`${id}：終わりでない面は結末でない`, G.STAGES[id].go(w) !== G.FIN); }
for (const g of G.PLAYED) ok(`${g} の始まりの動画：${G.GAMES[g].film || 'まだ録っていない（欄が空なら、選ぶ画面に出ない）'}`, !G.GAMES[g].film || fs.existsSync(dir + G.GAMES[g].film + '.mp4'));
process.exit(bad);
