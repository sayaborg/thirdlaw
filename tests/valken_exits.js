// ヴァルケン 場面 10 を抜ける所（終わりの物体 $84:A3E7：自機の横 − 右の限界 ≥ 200。原作の実測は地図の横 4551 で続き、4552 で終わる。解析 80）
// 1) 5E（横 3896）が出る前は、出口の先へ行っても終わらない。2) 5E が画面に入ったあと、出口の通路（横 4380・縦 128 の床）から右へ歩くと、横 4552 を越えたフレームで場面 11 へ。
const S = require('../src/sim.js'), VS = require('../src/vscene.js');
const { play, frame } = require('./world.js');   // 画面と同じ道で世界を作る（設計の見直し 10）
function move(w, s, x, y) { const m = w.m, tx = s.X(x), g = S.groundAt(tx, s.Y(y)), dx = tx - m.x, dy = (g + (m.y - Math.min(m.feet[0].y, m.feet[1].y))) - m.y; m.x += dx; m.y += dy; m.vx = m.vy = 0; for (const f of m.feet) { f.x += dx; f.y += dy; } }
function walk(see5e) {
  const w = play('v:10'), m = w.m, s = w.st; w.ghost = 1;
  if (see5e) { const o = s.todo.find(o => o.k === 0x5E); for (const dx of [280, 260]) { s.camL = o.x - dx; s.camT = o.y - 100; VS.step(w, 1 / 60); } if (!s.src5e) throw new Error('5E が出ない'); }   // 画面を 5E が右の帯に入る所へ（出す決まり band。試作 362）
  move(w, s, 4380, 460);   /* 坂の床（横 4380 で縦 470、右へ上る）の上。〔見直し 47〕前の縦 150 は岩の塊の中で、1/60 秒では世界の下へ落ちながら出口の横を越えていた */ s.camL = 4300; s.camT = 0; let at = null, maxX = 0;
  for (let f = 0; f < 900 && !s.next && maxX < 4600; f++) { frame(w, { mx: 1, jump: f % 60 < 20, jumpPressed: f % 60 === 0, aimX: m.x + 10, aimY: m.y }); m.hp = 256;   /* 1 フレーム＝画面と同じ 1/240 秒 4 回（world.js の frame）。坂は段なので 60 フレームごとに跳んで上る */ maxX = Math.max(maxX, s.mx(m.x)); if (s.next) at = s.mx(m.x); }
  return { s, at, maxX }; }
const a = walk(false), b = walk(true);
const okA = !a.s.next && a.maxX >= 4552, okB = b.s.next === 11 && b.at >= 4552 && b.at < 4560;
console.log('5E が出る前：いちばん右 ' + a.maxX.toFixed(0) + '、終わり ' + (a.s.next || 'なし') + (okA ? '' : '　NG'));
console.log('5E が出たあと：場面 ' + b.s.next + ' へ（自機の横 ' + (b.at === null ? '-' : b.at.toFixed(1)) + '）' + (okB ? '' : '　NG'));
// 場面 10 の種類 5A（飾りのうさぎ。検証 117・394。試作 282）：敵に入れず描くだけ（w.deco）。自機の弾を重ねても耐久は減らず、弾は通りぬける
{ const w = play('v:10', { enter: false }), s = w.st, o = s.todo.find(o => o.k === 0x5A);
  w.m.x = s.X(o.x); w.m.y = s.Y(o.y - 20); w.ghost = true; let e = null;
  for (let i = 0; i < 4 * 30 && !e; i++) { S.step(w, { mx: 0 }, 1 / 240); VS.step(w, 1 / 240); e = w.deco.find(q => q.type === 'v10hop'); }
  let pass = false; if (e) { const b = { x: e.x, y: e.y, vx: 0, vy: 0, life: 0.05, box: null, big: 0, own: 1, wd: 50 }; w.shots.push(b); S.step(w, { mx: 0 }, 1 / 240); pass = w.shots.includes(b) || b.life <= 0; }
  // 跳ね方（検証 394.3。試作 433）：床に 33 f 座り、高さ 15 px ほど跳ぶ。横へ動くのは空中だけ。向きはくじなので、そのうち足場の縁から落ちる（それまでの回を見る）
  let y0 = 1e9, top = 0, sit = [], n = 0, slide = 0; for (let f = 0; f < 600 && e; f++) { const x0 = e.x, g0 = e.grounded; VS.step(w, 1 / 60); if (e.fr === 0) { y0 = e.y; n++; if (g0 && e.x !== x0) slide++; } else { if (n) sit.push(n); n = 0; if (y0 < 1e8) top = Math.max(top, (e.y - y0) / S.PXM); } }
  const hop = sit.length > 1 && sit.slice(1).every(q => q === 33) && top > 12 && top < 17 && !slide; console.log((hop ? 'ok  ' : 'NG  ') + '場面 10 のうさぎ：座る ' + [...new Set(sit.slice(1))].join('・') + ' f（原作 33）、跳ぶ高さ ' + top.toFixed(1) + ' px（原作 13〜14）、床で横へ動いた f ' + slide); if (!hop) process.exitCode = 1;
  const ok = !!e && !w.enemies.includes(e) && e.hp === 256 && pass;
  console.log((ok ? 'ok  ' : 'NG  ') + '場面 10 の 5A：飾り ' + !!e + '、敵に居ない ' + (e && !w.enemies.includes(e)) + '、弾を重ねて耐久 ' + (e && e.hp) + '（256 のまま）'); if (!ok) process.exitCode = 1; }
console.log(okA && okB ? 'ok' : 'NG'); if (!(okA && okB)) process.exitCode = 1;
