// 場面 7 の終わりと場面 8 のシャトル（検証 449.2。試作 501）：絵のまん中が位置（箱の無い物）、噴射の柱はノズルの下から、打ち上げの間は白い煙がわき、抜けたあと柱が黒へ寄って消える。レイノス 4c の番人が落ちる間の爆発（検証 452.4）
const S = require('../src/sim.js'), { play, frame, put } = require('./world.js');
let ng = 0; const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) ng++; };
{ const w = play('v:8', { enter: false }), s = w.st; frame(w); const y = s.my(s.sy), b = w.enemies.find(e => e.type === 'v8hull'); say(b && !S.onFeet(b) && s.jet && s.jet.top - y > 216 && s.jet.top - y < 232, '場面 8：シャトルの絵はまん中が位置、柱はその ' + (s.jet.top - y).toFixed(0) + ' px 下から'); }
// 場面 8 の砲身（$82:BAE4〜BB2D）と落ちていく雲（$82:B716）。検証 481・試作 528：砲身は 36 f で伸びきる。雲は 1 f に 6 px 下がり、下 224 をこえると上 −15 から出直す
{ const w = play('v:8', { enter: false }), s = w.st; w.ghost = 1; const out = [], ys = []; let guns = []; for (let f = 0; f < 200; f++) { frame(w, {}); w.m.hp = w.m.hpMax; guns = w.enemies.filter(e => e.type === 'v8gun'); out.push(guns[0].out); ys.push(s.my(s.cloud.e.y) - s.camT); }
  const d = ys.slice(1).map((y, i) => y - ys[i]); say(guns.length === 2 && Math.max(...out) === 36 && out.indexOf(36) >= 35 && out.indexOf(36) <= 36, '場面 8 の砲：砲身が伸びきる f ' + out.indexOf(36)); say(d.filter(q => Math.abs(q - 6) < 0.01).length > 150 && d.filter(q => q < 0).length >= 3 && Math.max(...ys) < 224 && Math.min(...ys) >= -15.01, '場面 8 の雲：下がる 1 f の px ' + d[150].toFixed(1) + '、出直し ' + d.filter(q => q < 0).length + ' 回'); }
{ const w = play('v:7', { enter: false }), s = w.st; w.ghost = 1; s.lim[1] = s.W; const seen = { frost: [0, 0], puff: 0, dim: [], up: 0 }; let far = '', off = 0;
  for (let f = 0; f < 1500 && !s.next; f++) { w.m.hp = w.m.hpMax; if (f < 200) put(w, s.X(7300), s.Y(600)); else if (f < 500) put(w, s.X(7880), s.Y(590)); frame(w); if (s.silo) { far = s.far; const k = s.silo.t == null ? 0 : 1; seen.frost[k] = Math.max(seen.frost[k], w.loose.filter(o => o.pic === 'silofrost').length); } const j = s.jet; if (j) { seen.up++; if (j.dim > 0) seen.dim.push(j.dim); } seen.puff = Math.max(seen.puff, w.loose.filter(o => o.pic === 'silopuff').length); if (seen.up && !j && !off) off = s.silo.next; }
  say(seen.frost.every(n => n >= 18 && n <= 34), '場面 7：シャトルから下がる煙は、上がる前 ' + seen.frost[0] + ' 個・上がる間 ' + seen.frost[1] + ' 個まで（原作の画面で見た数 25・24。表の決まりでは 33 まで重なる）');
  const D = seen.dim; say(far === 'silo' && seen.puff >= 6 && D.length > 130 && D.every((d, i) => !i || d >= D[i - 1]) && off <= 1, '場面 7：奥の面 ' + far + '、煙は同時に ' + seen.puff + ' 個まで、柱は ' + D.length + ' f で黒くなり、移る数え ' + off + ' で消える（原作 145 f・0）'); }
// 噴射器は左の外から 1 f に 6 px で飛んで来て、触れた f に付く（検証 464.1）。画面の横 X に立って待つ。付いたあと、横は「右へ 78 px（端 245 まで）、左へ 117 px」の先（画面の左の端 16 まで）、縦は 40 へ運ばれる
for (const [X, a, b, to] of [[23, 7, 12, 16], [130, 25, 30, 91], [245, 43, 45, 128]]) { const w = play('v:7', { enter: false }), s = w.st, m = w.m, at = []; w.ghost = 1; s.lim[1] = s.W; const stand = x => { put(w, s.X(s.camL + x), s.Y(588)); S.shiftV(w, -m.vx, -m.vy); };
  for (let f = 0; f < 200 && !s.silo; f++) { put(w, s.X(7300), s.Y(600)); frame(w); }
  for (let f = 0; f < 600 && !(s.silo.t > 4); f++) { stand(f < 300 ? 240 : X); frame(w); } s.silo.up = 1400; s.silo.next = -2; let on = 0;
  for (let f = 0; f < 300 && !s.next; f++) { if (!on) stand(X); frame(w); const o = w.loose.find(q => q.art === 'v9pack'); if (o && !on) at.push(s.mx(o.x)); if (m.pack && !on) on = s.silo.next; }
  const v = at.length > 1 ? (at[at.length - 1] - at[0]) / (at.length - 1) : 6, end = [s.mx(m.x) - s.camL, s.my(m.y) - s.camT];
  say(on >= a - 6 && on <= b + 2 && Math.abs(v - 6) < 0.3 && !w.loose.some(q => q.art === 'v9pack') && Math.abs(end[0] - to) < 3 && end[1] < 130 && Math.abs(m.th) < 0.1, '場面 7：画面の横 ' + X + ' で待つと、1 f に ' + v.toFixed(1) + ' px の噴射器が数え ' + on + ' で付き（原作 ' + a + '〜' + b + '）、画面の ' + end.map(q => q.toFixed(0)) + ' へ上がる'); }
{ const w = play('v:7', { enter: false }), s = w.st; w.ghost = 1; s.lim[1] = s.W; for (let f = 0; f < 200 && !s.silo; f++) { put(w, s.X(7300), s.Y(600)); frame(w); }
  for (let f = 0; f < 600 && !(s.silo.t > 4); f++) { put(w, s.X(7880), s.Y(590)); frame(w); } s.silo.up = 1400; s.silo.next = -2; let lost = 0;
  for (let f = 0; f < 300 && !s.next; f++) { put(w, s.X(s.camL + 128), s.Y(s.camT + 20)); frame(w); if (s.silo.lost && !lost) lost = s.silo.next; }
  say(lost > 0 && !w.m.pack && !w.loose.some(q => q.art === 'v9pack') && s.next != null, '場面 7：噴射器をよけると、数え ' + lost + ' で飛び去って壊れ、背負わないまま場面が替わる'); }
{ const w = play('v:8', { enter: false }); frame(w); say(w.m.pack === 'v9pack', '場面 8：噴射器を背負っている'); }
// 噴射器の炎のもとの力 m.packF（試作 547）：飛んでいる間は重さを支える分だけを、上へ出す
{ const w = play('v:8', { enter: false }), m = w.m; w.ghost = 1; for (let f = 0; f < 240; f++) frame(w, {}); say(m.pack && Math.abs(m.packF[0]) < 0.01 && Math.abs(m.packF[1] - S.getG()) < 0.01, '場面 8：噴射器の力は重さを支える分だけ（' + m.packF.map(v => v.toFixed(2)) + ' m/s²）'); }
{ const w = play('v:8'), s = w.st, m = w.m, y0 = s.my(m.y); w.ghost = 1; let lo = 0; for (let f = 0; f < 260; f++) { frame(w, {}); lo = Math.max(lo, s.camT + s.vh); } const at = [s.mx(m.x) - s.mx(s.sx), s.my(m.y)]; say(y0 > s.H && lo <= s.H && !w.enter && Math.abs(at[0] + 141) < 2 && Math.abs(at[1] - 529) < 4 && m.hp === m.hpMax, '場面 8 の始まり（検証 462.3。試作 508）：地図の下の外 ' + y0.toFixed(0) + ' から昇り、シャトルの中心の ' + -at[0].toFixed(0) + ' px 左、縦 ' + at[1].toFixed(0) + ' で止まる（原作 1064・141・529。〔訂正 試作 528〕中心の位置を 5 px 直した）');
  for (let f = 0; f < 600; f++) frame(w, { my: -1, jump: false }); say(s.my(m.y) < s.H, '場面 8：下へ飛んでも、地図の下の端（縦 ' + s.H + '）の中で止まる（縦 ' + s.my(m.y).toFixed(0) + '）'); }
{ const w = play('l:4c', { enter: false }), s = w.st, e = s.boss; w.ghost = 1; for (let i = 0; i < 200; i++) { put(w, s.X(256), e.y + 5); frame(w); } e.hp = 0; S.felled(w, e); const at = []; let f = 0; for (; f < 200 && !s.clear; f++) { const B = new Set(w.blasts); frame(w); if (w.blasts.some(b => !B.has(b))) at.push(f); }
  const d = at.slice(2).map((q, i) => q - at[i + 1]); say(d.length >= 3 && d.every(q => q === 16), 'レイノス 4c：番人が落ちる ' + f + ' f の間の爆発 ' + at.join('・') + '（16 f おき）'); }
// 回復の箱 H と、シャトルが段ごとに壊れる形（検証 520.1・520.2。試作 568）
{ const w = play('v:8', { enter: false }), s = w.st; w.ghost = 1; for (let f = 0; f < 60; f++) frame(w, {}); const g = w.enemies.find(e => e.type === 'v8gun'), n0 = w.blasts.length; g.hp = 0; S.felled(w, g); const it = w.items[w.items.length - 1]; let seen = -1; for (let f = 0; f < 90 && seen < 0; f++) { frame(w, {}); if (w.items.includes(it) && S.itemOn(it)) seen = f; }
  say(it && it.kind === 'H' && seen >= 63 && seen <= 66, '場面 8 の砲：倒すと H が 1 つ、' + seen + ' f あとに出る（原作 65）');
  const y0 = it.y; let up = 0; for (let f = 0; f < 60; f++) { frame(w, {}); up = Math.max(up, (it.y - y0) / 0.14); } say(up > 7 && up < 13, '場面 8 の H の跳ね上がり ' + up.toFixed(1) + ' px（原作 およそ 10。ほかの場面は 30。検証 523）');
  const L = w.enemies.filter(e => e.type === 'v8part'), look = () => Object.values(s.hull).map(h => h.vart).join(' '), at = [look()]; let drops = 0;
  for (const e of L) for (let k = 0; k < 2; k++) { e.hp = 0; frame(w, {}); drops += w.loose.filter(o => o.pic === 'v8drop' && !o.seen && (o.seen = 1)).length; at.push(look()); }
  for (let k = 0; k < 6; k++) { const e = w.enemies.find(q => q.type === 'v8part' && q.piece === 'v8top'); e.hp = 0; frame(w, {}); at.push(look()); }
  say(at[0] === 'v8top0 v8left0 v8right0' && at[4] === 'v8top0 v8left2 v8right2' && at[10] === 'v8top6 v8left2 v8right2' && drops === 2 && s.result === 'win', '場面 8 のシャトル：' + at[0] + ' → ' + at[4] + ' → ' + at[10] + '、外れて落ちる部品 ' + drops + ' つ'); }
for (const first of [1, 0]) { const w = play('v:14', { enter: false }), s = w.st; w.ghost = 1; for (let f = 0; f < 30; f++) frame(w, {}); const n = w.items.length; if (first) for (const b of s.bits) { b.hp = 0; S.felled(w, b); } else { s.ace.hp = 0; S.felled(w, s.ace); } for (let f = 0; f < 3; f++) frame(w, {}); const k = w.items.length - n;
  say(k === (first ? 2 : 0), '場面 14：' + (first ? '飛ぶ部品 2 つを倒すと H ' : 'エースを先に倒すと、部品からの H ') + k + ' 個'); }
process.exit(ng ? 1 : 0);
