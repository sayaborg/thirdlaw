// 飾り（当たりの無い、描くだけの物。試作 494）：ステージ1 の集まる火花・場面 4 の橋げた・場面 13 の火と煙・レイノス 8c の遠景。node tests/v_deco.js
const S = require('../src/sim.js'), { play, frame, put } = require('./world.js');
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
const PX = S.gameUnits('v').px, at = (w, x, y) => { put(w, w.st.X ? w.st.X(x) : x, w.st.Y ? w.st.Y(y) : y); w.m.vx = w.m.vy = 0; w.m.hp = w.m.hpMax || 1e9; };
{ const w = play('v:0', { enter: false }); w.ghost = 1; const [, x, y] = w.st.mo[0], B = require('../src/stage1boss.js'), cx = B.X(x), cy = B.Y(y), seen = new Map(); let n = 0;
  for (let f = 0; f < 260; f++) { put(w, cx - 60 * PX, cy); w.m.vx = w.m.vy = 0; frame(w, {}); for (const o of w.loose) if (o.pic === 'v1mote') { if (!seen.has(o)) { seen.set(o, []); n++; } seen.get(o).push([o.x, o.y]); } }
  const D = [...seen.values()].filter(q => q.length >= 14).map(q => { const e = q[q.length - 1], d = p => Math.min(...w.st.mo.map(m => Math.hypot(p[0] - B.X(m[1]), p[1] - B.Y(m[2])))) / PX; return [d(q[0]), d(e)]; });
  say(D.length > 50 && D.every(q => q[1] < 4.5), 'ステージ1 の火花：' + n + ' 個、始めの遠さ 最大 ' + Math.max(...D.map(q => q[0])).toFixed(0) + ' px、消える前の遠さ 最大 ' + Math.max(...D.map(q => q[1])).toFixed(1) + ' px'); }
{ const w = play('v:4', { enter: false }), s = w.st; w.ghost = 1; const b = s.d.bridges[0], n0 = w.deco.length, G = () => w.deco.filter(e => e.type === 'v4girder' && e.o.x === b[0]).length, L = []; let up = 0;
  for (let f = 0; f < 400; f++) { at(w, s.mx(w.m.x) + S.clamp(b[0] - 60 - s.mx(w.m.x), -3, 3), s.my(w.m.y) + S.clamp(b[1] - s.my(w.m.y), -3, 3)); const g = G(); frame(w, {}); if (G() < g) L.push(f); for (const o of w.loose) if (o.pic === 'v4girder' && o.vy > 0) up = Math.max(up, o.vy); }
  const d = L.slice(1, 8).map((q, i) => q - L[i]); say(n0 === 48 && L.length === 8 && d.every(q => q === 7) && up > 0, '場面 4 の橋げた：板 ' + n0 + ' 枚、外れる間 ' + d.join('・') + ' f（原作 7）'); }
{ const w = play('v:13', { enter: false }), s = w.st; w.ghost = 1; const fr = new Set(); let n = 0, max = 0; const seen = new Set(); for (let f = 0; f < 700; f++) { at(w, s.mx(w.m.x) + 2.5, 150); frame(w, {}); for (const e of w.deco) if (e.pic === 'v13fire') fr.add(e.fr); max = Math.max(max, w.deco.length); for (const o of w.loose) if (o.pic === 'v13smoke' && !seen.has(o)) { seen.add(o); n++; } }
  say(max >= 1 && fr.size === 4 && n > 20, '場面 13 の火：' + max + ' 個まで、コマ ' + fr.size + '、煙 ' + n + ' 個'); }
{ const w = play('l:8c', { enter: false }), s = w.st; w.ghost = 1; frame(w, {}); const a = s.far; at(w, 1100, 1400); for (let f = 0; f < 200; f++) { at(w, 1100, 1400); frame(w, {}); } const q = s.farIn, w7 = play('l:7a', { enter: false }), s7 = w7.st; w7.ghost = 1; at(w7, 2200, 200); for (let f = 0; f < 5; f++) frame(w7, {}); const q7 = s7.farIn, n = p => 512 / p[0] * 512 / p[1];   // 絵は 512 × 512 px
  say(!a && s.far === 'dark' && !!s.d.far.dark && q && n(q.cell) === 32 && s7.far === '7a_in' && q7 && n(q7.cell) === 32, '8c の遠景：始めは ' + (a || 'main') + '、一騎打ちの手前で ' + s.far + '。替わるのは 1 f に 1 ますずつ（' + (q && n(q.cell)) + ' f、7a は ' + (q7 && n(q7.cell)) + ' f。原作 32）'); }
// 打ち出しの煙（検証 471.1。試作 515）：ヴァルケンの打ち出し（ステージ1・2、場面 7・12）で、押されている間だけ毎 f 1 つ、20 f で消える。レイノスのシャトルからは出ない
for (const [id, want] of [['v:0', 1], ['v:1', 1], ['v:7', 1], ['v:12', 1], ['l:3', 0]]) { const w = play(id), seen = new Map(); let push = 0; w.ghost = 1;
  for (let f = 0; f < 900 && w.enter; f++) { const q = w.enter; if (q.E.push && !q.ride && !q.off) push++; frame(w, {}); for (const o of w.loose) if (o.pic === 'vlaunch') seen.set(o, (seen.get(o) || 0) + 1); }
  const L = [...seen.values()], k = w.enter && w.enter.k || 1; say(want ? L.length > 20 && L.length <= push + 1 && Math.max(...L) <= 21 : !L.length, '打ち出しの煙 ' + id + '：押される ' + push + ' f に ' + L.length + ' 個、1 つの長さ ' + (L.length ? Math.max(...L) : 0) + ' f'); }
// 浮く砲台の砂ぼこり（$2F78〜$2F88 → $E8B4。試作 518）：横の速さが 0x3800/65536 px／f 未満の間だけ、4 f ごとに 16 px 下へ出て、11 f で消える
{ const w = play('l:4b', { enter: false }), seen = new Map(); let slow = 0, hi = 0; w.ghost = 1; for (let f = 0; f < 2400; f++) { w.m.hp = w.m.hpMax; const F = w.enemies.filter(e => e.type === 'lyfloat' && e.hp > 0 && e.plan); frame(w, {});
    slow += F.filter(e => e.fr === 1).length; for (const o of w.loose) if (o.pic === 'ldust') { if (!seen.has(o)) { seen.set(o, 0); hi = Math.max(hi, Math.min(...F.map(e => Math.abs(e.x - o.x))) / S.gameUnits('l').px); } seen.set(o, seen.get(o) + 1); } }
  say(seen.size > 0 && Math.abs(seen.size - slow / 4) <= slow / 16 + 3 && Math.max(...seen.values()) <= 11 && hi < 5, '浮く砲台の砂ぼこり：ゆっくりの間 ' + slow + ' f に ' + seen.size + ' 個、1 つの長さ ' + Math.max(...seen.values()) + ' f、砲台からの横 ' + hi.toFixed(1) + ' px まで'); }
// 場面 15（大統領の部屋。試作 520）：場面の時計は文が出ている間は進まず、584 で場面 16 へ移る。人は時計 257 から 32 f ごとに 1 コマ、417 で銃の音が 1 度鳴り、そこから 8 f ごと。飛びこんだ時に爆発と破片が出る
{ const w = play('v:15'), s = w.st, at15 = {}, seen = { vnaptail: new Set(), v15frag: new Set() }; let n = 0, talk = 0, go = 0, shot = [], bad = 0; for (; n < 6000 && !s.next; n++) { const c = s.clock, on = s.msgT > 0; w.m.ev.length = 0; frame(w, {}); if (on && s.msgT > 0) { talk++; if (s.clock !== c) go++; }
    if (at15[s.man.fr] == null) at15[s.man.fr] = s.clock; for (const q of w.m.ev) if (q[0] === 'se' && q.includes('29')) shot.push(s.clock); for (const o of w.loose) { if (seen[o.pic]) seen[o.pic].add(o); if (!(isFinite(o.x) && isFinite(o.y))) bad++; } }
  say(s.next === 16 && s.clock === 584 && talk > 60 && !go && Object.values(at15).join() === '1,289,321,353,385,417,425,433,441' && shot.join() === '417' && seen.vnaptail.size === 6 /* 605.2 */ && seen.v15frag.size === 6 && !bad, '場面 15：時計 ' + s.clock + ' で次へ（文の間 ' + talk + ' f は止まる）、人のコマの時 ' + Object.values(at15).join('・') + '、銃の音 ' + shot.join() + '、爆発 ' + seen.vnaptail.size + '・破片 ' + seen.v15frag.size); }
{ const L = ['v:4', 'v:5', 'v:17'].map(id => play(id, { enter: false }).st), o = play('v:9', { enter: false }).st; say(L.map(s => s.skin).join() === 'red,white,red' && L[0].motes && L[1].motes && !L[2].motes && !o.skin && !o.motes, '自機が赤く照らされる場面 4・5・17、火の粉が流れる場面 4・5'); }
// 場面 5 の色の移り変わり（試作 561）：空は時計 2077 に始めの 1 段（8 f ごと）、甲板と自機は 2851 に始めの 1 段（33 f ごと）。着くと元の色
{ const w = play('v:5', { enter: false }), s = w.st, at = {}; w.ghost = 1; for (let f = 0; f < 4200 && !s.next && s.clock < 3900; f++) { w.m.hp = w.m.hpMax; frame(w, {}); const q = s.skinTo, k = q ? s.skin + '>' + q.to + (Math.floor(q.f / q.per) ? '+' : '') : '' + s.skin; if (at[k] == null) at[k] = s.clock; }
  say(at['white>red+'] === 2077 && at.red === 2325 && at['red>null+'] === 2851 && at.null === 3874, '場面 5 の色：' + Object.entries(at).map(q => q.join(' ')).join('、')); }
// 色が替わる光（試作 565）：場面 4 のエンジン・場面 7 の中ボス・場面 10 の走る物。行き先の組と、かかる f（原作の色の台本 $85:F458・$83:9680・$83:F112 など）
{ const run = (w, F) => { const s = w.st, L = []; let f0 = s.f; for (let f = 0; f < F; f++) { frame(w, {}); const k = (s.skin || '元') + (s.skinTo ? '>' + (s.skinTo.to || '元') : ''); if (!L.length || L[L.length - 1][0] !== k) L.push([k, s.f]); } return L.map((q, i) => q[0] + (L[i + 1] ? ' ' + (L[i + 1][1] - q[1]) : '')).join('、'); };
  const a = play('v:4', { enter: false }); a.ghost = 1; frame(a, {}); a.st.eng[0].hp = 0; const la = run(a, 90);
  const b = play('v:7', { enter: false }); b.ghost = 1; frame(b, {}); b.st.boss = { hp: 0 }; const lb = run(b, 90);
  const c = play('v:10', { enter: false }), sc = c.st, e = { type: 'v10run', k: 0x5C, x: sc.X(2264), y: sc.Y(432), hp: 1, hp0: 1, v: 0.01, n: 96, t: 0, hard: 1, hb: S.pxBoxes([208, 96, 0, 112], S.PXM) }; c.ghost = 1; frame(c, {}); sc.todo.forEach(o => { o.done = 1; }); e.go = 1; e.x = sc.X(3300); sc.act = [e]; c.enemies = [e]; const lc = run(c, 260);
  say(la === 'red>glare 32、glare>red 32、red', '場面 4 のエンジンの光：' + la); say(lb === '元>flash 32、flash>元 32、元', '場面 7 の中ボスの光：' + lb); say(lc === '元>blaze 106、blaze>元 96、元', '場面 10 の走る物が燃える光：' + lc); }
// 場面 6 の空の物（検証 475。試作 521）：シャトルは時計 1025 に画面の (88, 103)、1300 に (150, 100) あたり、右へ抜けて消える。小さい物 3 つは 56 f おき。母艦から出る味方 2 機は 49 f せり上がってから右へ
{ const w = play('v:6', { enter: false }), s = w.st, P = {}, let3 = [], mate = []; w.ghost = 1; w.carry.won[4] = 1; for (let f = 0; f < 1700; f++) { frame(w, {}); w.m.hp = w.m.hpMax; const c = s.clock, sh = w.deco.find(e => e.pic === 'v6shut'); if ([1025, 1300].includes(c) && sh) P[c] = [Math.round(sh.sx), Math.round(sh.sy), sh.fr]; if (c === 1650) P.end = !!sh;
    for (const e of w.deco) { if (e.pic === 'v6let' && !let3.includes(e)) { let3.push(e); e.c = c; } if (e.vart === 's1mate') { let q = mate.find(q => q.e === e); if (!q) mate.push(q = { e, c, y: e.sy + 1 }); if (e.sx > 0 && !q.go && e.t > 1 && e.sx !== q.x && q.x != null) { q.go = c; q.up = q.y - e.sy; } q.x = e.sx; } } }
  const near = (a, b) => a && Math.abs(a[0] - b[0]) <= 2 && Math.abs(a[1] - b[1]) <= 2; say(near(P[1025], [88, 103]) && near(P[1300], [150, 100]) && P[1300][2] === 1 && !P.end && let3.map((e, i) => i && e.c - let3[i - 1].c).join() === '0,56,56' && mate.map(q => q.c).join() === '1289,1370' && mate.every(q => Math.abs(q.up - 49) <= 1), '場面 6 の空：シャトル ' + P[1025] + ' → ' + P[1300] + '、離れる物 ' + let3.map(e => e.c).join('・') + '、味方 ' + mate.map(q => q.c + ' に出て ' + q.go + ' に右へ（' + q.up + ' px 上がって）').join('・')); }
// 場面 13 の燃える空の照り返し（$86:EBD0。試作 526）：高さは 0〜31。上がる時は 1 f に 1、下がる時は 2 f に 1。場面 10 の滝は 4 コマを 3 f ごと
{ const w = play('v:13', { enter: false }), s = w.st, H = []; w.ghost = 1; for (let f = 0; f < 1500; f++) { frame(w, {}); w.m.hp = w.m.hpMax; H.push(s.backUp); } const d = H.slice(1).map((h, i) => h - H[i]), down2 = d.some((q, i) => q < 0 && d[i + 1] < 0), run = play('v:10', { enter: false }).st.d.run;
  say(Math.min(...H) >= 0 && Math.max(...H) <= 31 && Math.max(...H) - Math.min(...H) > 20 && d.every(q => Math.abs(q) <= 1) && !down2 && d.some((q, i) => q > 0 && d[i + 1] > 0) && run.n === 4 && run.every === 3, '燃える空の高さ：' + Math.min(...H) + '〜' + Math.max(...H) + ' px、続けて下がらない ' + !down2); }
// 照り返しの目あては、決まった拍子でなくくじ（検証 483.4。試作 530）：山の高さが、低い物も高い物も出る
{ const w = play('v:13', { enter: false }), s = w.st, T = []; let a = 0, b = 0; w.ghost = 1; for (let f = 0; f < 3000; f++) { w.m.hp = w.m.hpMax; frame(w, {}); const c = s.backUp; if (c !== b) { if (b > a && c < b) T.push(b); a = b; b = c; } }
  say(T.length > 20 && T.some(v => v < 16) && T.some(v => v > 27), '照り返しの山 ' + T.length + ' 個：低い物 ' + Math.min(...T) + '〜高い物 ' + Math.max(...T) + ' px'); }
// 落ちる艦の煙と炎（$83:C59A・C5BC。試作 570）：場面 12 は 0〜398 f の 2 f おきと、150 f からの炎。場面 6 は母艦が止まるまで。ステージ1 は衝突のあとの爆発 27 個
{ const run = id => { const w = play(id), n = {}, seen = new Set(); let last = 0; w.ghost = 1; for (let f = 0; f < 1300 && (w.enter || w.st.ride); f++) { frame(w, {}); w.m.hp = w.m.hpMax; for (const o of w.loose) if (o.pic && !seen.has(o)) { seen.add(o); n[o.pic] = (n[o.pic] || 0) + 1; if (!(isFinite(o.x) && isFinite(o.vx))) n.bad = 1; } } return n; };
  const a = run('v:12'), b = run('v:6'), c = run('v:0'); say(a.silofrost > 60 && a.silofrost <= 200 && a.vblaze >= 5 && a.vblaze <= 12 && b.silofrost > 60 && !b.vblaze && c.vcrash >= 20 && c.vcrash <= 28 && !a.bad && !b.bad, '落ちる艦：場面 12 は煙 ' + a.silofrost + '・炎 ' + a.vblaze + '、場面 6 は煙 ' + b.silofrost + '、ステージ1 は爆発 ' + c.vcrash); }
// 倒れた時に飛ぶ人と樽（表 BITS）：爆発の欄の並びに書いた名前の分だけ出て、上へ出てから落ちる
{ const want = { man72: ['v16man2', 1], man78: ['v16man2', 1], drum: ['v16plank', 4], man6C: ['v12bit', 1] }, w = play('v:16', { enter: false }), out = []; let bad = 0; frame(w, {});
  for (const [k, [pic, n]] of Object.entries(want)) { w.loose = []; S.blastAdd(w, k, w.m.x, w.m.y + 40 * PX); const L = w.loose.filter(o => o.pic === pic), up = L.every(o => o.vy > 0); for (let f = 0; f < 90 / S.airK(0x2600 / 65536); f++) frame(w, {}); const dn = L.every(o => o.vy < 0); out.push(k + ' ' + L.length); if (L.length !== n || !up || !dn) bad++; }
  say(!bad, '倒れた時に飛ぶ物：' + out.join('、')); }
// 試作 599：打ち上がる光の弾が体に当たると、弾の行く左上へ 8 つ散る（$84:AE0E）。場面 8 のシャトルの体が燃える所から、16 f ごとに 2 つずつ切れはしが落ちる（$82:FF77）
{ const n = (id, name, pic, F) => { const w = play(id, { enter: false }), L = new Set(); let bad = 0; w.ghost = 1; frame(w, {}); w.loose = []; S.blastAdd(w, name, w.m.x, w.m.y + 40 * PX); for (let f = 0; f < F; f++) { frame(w, {}); w.m.hp = w.m.hpMax; for (const o of w.loose) if (o.pic === pic && !L.has(o)) { L.add(o); if (pic === 'v11chip' ? o.vx > 0 || o.vy < 0 : Math.abs(o.vx) > 1.01 * PX * 60) bad++; } } return bad ? -bad : L.size; };
  const a = n('v:11', S.VBL.A837[0], 'v11chip', 30), b = n('v:8', 'vburn', 'v8chip', 200); say(a === 8 && b === 20, '光の弾の火花 ' + a + '、シャトルの切れはし ' + b); }
// 場面 14 の天井のかけら（$82:DC5D）：割れてから 16 f で 16 個
{ const w = play('v:14', { enter: false }); w.ghost = 1; frame(w, {}); w.loose = []; S.fleck(w, null, [0, 0], w.m.x, w.m.y, 16, { tail: 'v14roof', age: 0 }); const L = new Set(); for (let f = 0; f < 40; f++) { frame(w, {}); for (const o of w.loose) if (o.pic === 'v14brick') L.add(o); } say(L.size >= 15 && L.size <= 17, '場面 14 の天井のかけら：' + L.size + ' 個（原作 16）'); }
// 倒れた物の絵の切れはし（$84:9392。試作 572）：人型の機体・種類 78・扉・ステージ1 の付属物・場面 7 の残骸で 1 つ出て 48 f（宙の時間は airK 倍）で消える。3 作品のほかの敵と、砲台では出ない
{ const has = (id, pick, act = S.felled) => { const w = play(id, { enter: false }); w.ghost = 1; frame(w, {}); const e = pick(w); if (!e) return id + ' 無し'; frame(w, {}); if (e.w && e.w.m) { const m = e.w.m, dx = w.m.x + 5 - m.x, dy = w.m.y + 3 - m.y; for (const q of [m, ...m.feet]) { q.x += dx; q.y += dy; } e.x = m.x; e.y = m.y; } e.hp = 0; act(w, e); const o = w.loose.find(q => q.shed); if (!o) return 0; let n = 0; while (w.loose.includes(o) && n < 200) { frame(w, {}); n++; } return n; };
  const make = (w, type, box, q) => { const e = S.mkOf('v')(type, 1, box, { x: w.m.x + 5, y: w.m.y + 5, ...q }); w.enemies.push(e); return e; }, mech = t => w => w.enemies.find(e => e.type === t);
  const on = [has('v:0', mech('suit')), has('v:0', mech('walker')), has('v:16', w => make(w, 'v16k78', [16, 8], { fell: ['shed', 'vmute', 'man78'] }))], off = [has('v:12', mech('suit')) /* 種類 6C は自分の物を出す */, has('v:0', w => w.enemies.find(e => e.type === 'turret')), has('l:1', w => w.enemies[0] || make(w, 'lysuit', [8, 8], {})), has('v:0', w => make(w, 'x', [8, 8], {}))];
  const k = S.airK(0x2600 / 65536);   // 最後に始めた面は重さがある
  const w = play('v:4', { enter: false }), v = play('v:5', { enter: false }); let q = 0; for (let f = 0; f < 300; f++) { frame(w, {}); q += S.quaking(w); }
  say(on.every(n => Math.abs(n * k - 48) <= 1) && off.every(n => !(n > 0)) && q === 300 && !S.quaking(v), '倒れた物の切れはし：機体と種類 78 は ' + on.join('・') + ' f、出ない物 ' + off.join('・') + '。場面 4 のゆれ ' + q + '/300 f'); }
// 場面 9 の最後の敵が跳び上がる間、雪の面に 4 f ごとの雪（$83:B4B6。試作 574）：敵の右 64 px、地図の縦 208、敵が縦 144 より下にいる間だけ
{ const w = play('v:9', { enter: false }), s = w.st, L = []; w.ghost = 1; for (let f = 0; f < 1500 && !(s.kills === 3 && s.boss && !s.boss.rise); f++) { const old = new Set(w.loose); frame(w, { mx: 1 }); w.m.hp = w.m.hpMax; if (s.boss && s.kills < 3) s.boss.hp = 0;
    for (const o of w.loose) if (o.pic === 'v9snowup' && !old.has(o)) L.push([Math.round((o.x - s.boss.x) / PX), Math.round(s.my(o.y))].join('/')); }
  say(L.length === 4 && L.every(q => q === '64/208'), '場面 9 の最後の敵の雪：' + L.join(' ')); }
// ステージ1 の始まり（試作 575。プ＋実）：自機を置く点は、艦が動き出して 35 f まで画面の横 222、そこから 1 f に 1 px で 80 へ。壁の切れはしは、2 度目に突き破った点から 4 f ごとに 1 つ、1 つも前へは飛ばない
{ const w = play('v:0'), s = w.st, L = {}, seen = new Set(); let front = 0, n = 0; for (let f = 0; w.enter && w.enter.ride && f < 600; f++) { frame(w, {}); const r = w.enter.ride, t = r ? Math.round(r.t) : -1; if ([20, 34, 100, 200].includes(t)) L[t] = Math.round(s.mx(w.m.x) - s.camL);
    for (const o of w.loose) if (o.pic === 'v0scrap' && !seen.has(o)) { seen.add(o); if (t >= 200 && t < 400) n++; if (o.vx > -2 * PX * 60 + 1e-6 || o.vx < -6 * PX * 60) front++; } }
  say(L[20] === 222 && Math.abs(L[34] - 222) <= 1 && Math.abs(L[100] - 157) <= 2 && L[200] === 80 && n === 50 && !front, 'ステージ1 の始まり：自機の画面の横 ' + JSON.stringify(L) + '、壁の切れはし 200 f に ' + n + ' 個（後ろ向きでない物 ' + front + '）'); }
// 場面 10 の走る物（$84:BFDA）：2288 px までと 3216 px からは土、間は湯気
// 装飾を出してから移動するため、土と湯気の境界はフレームの開始位置で判定する。
{
  const w = play('v:10', { enter: false }), s = w.st;
  w.ghost = 1;
  frame(w, {});
  const spawn = s.todo.find(q => q.k === 0x5C), seen = new Set(), n = {};
  at(w, 2450, 500);
  for (let f = 0; f < 700; f++) {
    at(w, Math.min(2450 + Math.max(0, f - 60) * 2, 3500), 500);
    const runner = s.act.find(q => q.k === 0x5C);
    const x = runner ? s.mx(runner.x) : spawn.at[0];
    frame(w, {});
    if (!s.act.some(q => q.k === 0x5C)) continue;
    const zone = x < 0x8F0 ? 'a' : x < 0xC90 ? 'b' : 'c';
    for (const q of w.loose) {
      if (!q.pic || seen.has(q)) continue;
      seen.add(q);
      const type = q.pic === 'silofrost' ? '湯気' : /dirt/.test(q.pic) ? '土' : '';
      if (type) n[zone + type] = (n[zone + type] || 0) + 1;
    }
  }
  say(n['a土'] > 0 && n['b湯気'] > 20 && n['c土'] > 5 && !n['a湯気'] && !n['b土'] && !n['c湯気'],
    '場面 10 の走る物：' + JSON.stringify(n));
}
// 銃口の光と足もとの煙（検証 555.3・555.4・556.3。試作 601）：場面 13 は、まっすぐ飛ぶ敵の弾 1 発に光 1 つ。ステージ2 の追う弾・場面 8 の落とす物は光らない。車輪で走る間は 4 f に 1 つの煙、歩く間は出ない。場面 14 の相手は撃つたびに薬莢 1 つ
{ const run = (id, F, inp) => { const w = play(id, { enter: false }), n = { 弾: 0, 光: 0, 煙: 0, 薬莢: 0, 幅: 0 }, seen = new Set(w.shots.concat(w.loose)); w.ghost = 1; for (let f = 0; f < F; f++) { w.m.hp = w.m.hpMax;
    for (let k = 0; k < 4; k++) { require('./world.js').GM.tick(w, { aimX: w.m.x + 30, aimY: w.m.y, ...inp }); for (const e of w.m.ev) if (e[0] === 'pic' && e[3] === 'vmuz') n.光++; for (const q of w.shots) if (!seen.has(q)) { seen.add(q); if (!q.own) n.弾++; } }
    for (const o of w.loose) if (!seen.has(o)) { seen.add(o); if (o.pic === 'vcase') n.薬莢++; if (o.pic === 'vdust' && Math.abs(o.x - w.m.x) < 12 * PX) n.煙++; } } return n; };
  const a = run('v:13', 900, { mx: 1 }), b = run('v:1', 900, {}), c = run('v:14', 900, {}), roll = run('v:13', 120, { mx: 1, dash: true }), walk = run('v:13', 120, { mx: 1 });
  say(a.弾 > 10 && a.光 >= a.弾 && a.光 <= a.弾 * 1.1, '敵の銃の光：場面 13 で弾 ' + a.弾 + '・光 ' + a.光);
  say(b.弾 > 5 && b.光 < b.弾, 'ステージ2：弾 ' + b.弾 + '（追う弾を入れる）・光 ' + b.光); say(c.薬莢 > 0, '場面 14 の相手の薬莢 ' + c.薬莢); say(roll.煙 >= 10 && roll.煙 <= 30 && !walk.煙, '足もとの煙：車輪で走る 120 f に ' + roll.煙 + ' 個、歩く 120 f に ' + walk.煙 + ' 個'); }
// 場面 14 の始まりに、破った壁から噴き出す炎（$82:D938。試作 640）：3 f から 4 f ごとに 6 個。出る所は地図の横 15、右へ 3.125 px／f
{ const w = play('v:14', { enter: false }), s = w.st, seen = new Map(); w.ghost = 1; for (let f = 0; f < 60; f++) { frame(w, {}); for (const o of w.loose) if (o.pic === 'vnaptail' && !seen.has(o)) seen.set(o, [s.f, s.mx(o.x), o.vx / S.gameUnits('v').vpf]); }
  const D = [...seen.values()]; say(D.length >= 4 && D.every(q => q[0] % 4 === 3 && q[0] <= 23 && Math.abs(q[1] - 15) <= 4 && Math.abs(q[2] - 3.125 * S.airK()) < 0.01), '場面 14 の壁の炎：' + D.map(q => q[0] + ' f 横 ' + q[1].toFixed(0) + ' 速さ ' + q[2].toFixed(2)).join('、') + '（画面から離れすぎた所には出ない）'); }
// 場面 0 の突入の爆発（$84:D886・$82:9D7C。試作 636）：数え 136〜312 の 8 f ごと 23 個。1 つ 64 f 続き、地図に対して後ろへ 2 px／f で流れる
{ const w = play('v:0'), seen = new Map(); w.ghost = 1; for (let f = 0; w.enter && w.enter.ride && f < 600; f++) { frame(w, {}); for (const o of w.loose) if (o.pic === 'vcrash') { if (!seen.has(o)) seen.set(o, { t: w.enter.ride.t, x: o.x, n: 0 }); const q = seen.get(o); q.n++; q.v = (o.x - q.x) / PX / Math.max(1, q.n - 1); } }
  const D = [...seen.values()], T = D.map(q => Math.round(q.t)); say(D.length === 23 && Math.abs(T[0] - 136) <= 1 && Math.abs(T[22] - 312) <= 1 && D.every(q => Math.abs(q.n - 64) <= 1 && Math.abs(q.v + 2) < 0.1), '場面 0 の突入の爆発：' + D.length + ' 個、数え ' + T[0] + '〜' + T[T.length - 1] + '、' + D[0].n + ' f、' + D[0].v.toFixed(2) + ' px／f'); }
