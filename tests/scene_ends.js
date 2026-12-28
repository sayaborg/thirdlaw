// 面の終わり方と、終わりを待たせる物・見せる物（検証 327.2・329.2・330 章。試作 362）。node tests/scene_ends.js
const { put, play, frame } = require('./world.js'), I = { mx: 0 };
let bad = 0; const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) bad++; };
{ // ヴァルケン場面 11：母艦の傷は、残っている対空砲の数だけ毎 f たまる
  const r = [0, 1, 2].map(kill => { const w = play('v:11', { wing: false }), s = w.st; w.ghost = true; for (let f = 0; f < 6000 && !s.lost; f++) { frame(w, I); if (s.clock === 1193) for (let k = 0; k < kill; k++) s.guns[k].hp = 0; } return s.clock; });   // 僚機（欄 wing）は出さない：原作の時計を測る。僚機が対空砲を壊すと変わる
  say([3835, 4213, 4715].every((v, k) => Math.abs(r[k] - v) <= 2), '場面 11 の失敗の時計：対空砲を 0・1・2 門壊して ' + r.join('・') + '（原作 3835・4213・4715）'); }
{ // 場面 11：対空砲の列は左から走って来て、時計 534 で止まる。それまでは撃たず、母艦の傷もたまらない（$84:F5C4。試作 639。実：先頭の横）
  const w = play('v:11', { wing: false }), s = w.st, at = {}; w.ghost = true; let early = 0; for (let f = 0; f < 700 && s.clock < 560; f++) { frame(w, I); at[s.clock] = Math.round(s.mx(s.guns[7].x)); if (at[s.clock] < 1472 && (s.harm > 0 || w.shots.some(q => q.art === 'v11shell'))) early++; }
  const got = [20, 200, 400, 500, 535, 550].map(c => at[c]); say([1044, 1223, 1392, 1454, 1472, 1472].every((v, k) => Math.abs(got[k] - v) <= 1) && early === 0, '場面 11 の対空砲の列の先頭：時計 20・200・400・500・535・550 で横 ' + got.join('・') + '（原作 1044・1223・1392・1454・1472・1472）'); }
{ // 場面 14：7 人が自機から離れる向きへ走り、全員が画面の外へ出ると印 $7A が立つ。当たりは無い
  const w = play('v:14'), s = w.st; w.ghost = true; const n0 = w.deco.length, hit = w.enemies.some(e => e.type === 'v14man'); let away = true, early = false, at = 0;
  for (let f = 1; f < 900 && !at; f++) { const p = w.deco.map(e => [e, e.x]); s.ace.tLand = 0; /* 突進させない：突進の終わりでも同じ印が立つ */ frame(w, I); for (const [e, x] of p) if (e.x !== x && (e.x - x) * (x - w.m.x) < 0) away = false; if (s.flag7a && w.deco.length) early = true; if (!w.deco.length) at = f; }
  say(n0 === 7 && !hit && away && !early && at > 0 && s.flag7a === 1, '場面 14：飾りの人 ' + n0 + '、離れる向き ' + away + '、全員いなくなった f ' + at + ' に印 ' + s.flag7a); }
{ // 場面 14：倒したあと、5 枚の天井を突き抜けて上の階へ出て、右へ歩くと場面 15（検証 334.7。試作 369）。どこで倒しても上がれる
  for (const x of [40, 256, 470]) { const w = play('v:14'), s = w.st, m = w.m; w.enemies = w.enemies.filter(e => e === s.ace); const mv = (x - s.mx(m.x)) * (s.X(1) - s.X(0)); m.x += mv; for (const q of m.feet) q.x += mv; m.hp = m.hpMax; s.ace.hp = 0; const lost = []; let b = 0, up = 0, f = 0;
    for (; f < 2400 && !s.next; f++) { const v = m.vy; frame(w, I); m.hp = m.hpMax; if ((s.broke || 0) > b) { b = s.broke; lost.push(m.vy / v); } if (b === 5 && !up && s.my(m.y) < 112) up = f; if (up) break; }
    let g = 0; for (; g < 900 && !s.next; g++) frame(w, { mx: 1 });
    say(b === 5 && up > 279 && s.next === 15 && lost.every(r => Math.abs(r - 2 / 3) < 0.08), '場面 14 の突き抜け（横 ' + x + ' から）：天井 ' + b + ' 枚、1 枚ごとの縦の速さ ×' + lost.map(r => r.toFixed(2)).join('・') + '（原作 6 → 4）、倒して ' + up + ' f で上の階（原作 279 ＋ 232）、右へ歩いて場面 ' + s.next); } }
{ // 場面 6：エンジンを壊していない時だけ、空を落ちる物が出る。948 f で終わる
  const r = [0, 1].map(won => { const w = play('v:6'), s = w.st; w.ghost = true; if (won) w.carry.won[4] = 1; let n = 0, end = 0, left = 0, at300; for (let f = 1; f <= 1050; f++) { frame(w, I); const arc = w.deco.filter(e => /^v6(arc|chip|flash)/.test(e.vart)); n = Math.max(n, left = arc.length); if (s.clock === 300 && s.arc) at300 = [s.arc.sx, s.arc.sy]; if (s.arcEnd && !end) end = s.clock; } return { n, end, at300, left }; });
  say(r[0].n > 1 && Math.abs(r[0].end - 948) <= 2 && Math.abs(r[0].at300[0] - 80.7) < 1 && !r[0].left && !r[1].n, '場面 6 の落ちる物：エンジンが残ると時計 300 で画面 (' + r[0].at300.map(v => v.toFixed(0)) + ')、終わり ' + r[0].end + '（原作 948）、壊していれば出る物 ' + r[1].n); }
{ // 場面 6：落ちる物が地に着いた時の光（試作 563）。色は 64 f で白と黒へ、着いた時に奥の景色が噴煙に替わり、96 f で戻る（原作の時計 950 → 1014 → 1111）
  const w = play('v:6'), s = w.st, at = {}; w.ghost = true; for (let f = 1; f <= 1200; f++) { frame(w, I); const k = (s.skinTo ? '>' + s.skinTo.to : '' + s.skin) + '/' + (s.far || 'main'); if (at[k] == null) at[k] = s.clock; }
  const v = Object.values(at), near = (a, b) => Math.abs(a - b) <= 3; say(Object.keys(at).join() === 'null/main,>flash/main,>null/blast,null/blast' && near(v[1], 950) && near(v[2], 1014) && near(v[3], 1111), '場面 6 の光：' + Object.entries(at).map(q => q.join(' ')).join('、')); }
{ // 場面 12・13：出口は自機の横 − 右の限界 ≥ 200（原作 5064・1992）
  const S = require('../src/sim.js'), r = ['v:12', 'v:13'].map(n => { const w = play(n), m = w.m, s = w.st; w.ghost = true; s.todo = []; put(w, s.X(s.W - 100), m.y); const g = S.groundAt(m.x, m.y); if (g > -1e8) put(w, m.x, m.y + g - Math.min(m.feet[0].y, m.feet[1].y)); let at = 0; for (let f = 0; f < 600 && !at; f++) { frame(w, { mx: 1 }); if (s.next) at = s.mx(m.x); } return at; });
  say(r[0] >= 5064 && r[0] < 5068 && r[1] >= 1992 && r[1] < 1996, '場面 12・13 の出口：横 ' + r.map(v => v.toFixed(1)).join('・') + '（原作 5064・1992）'); }
{ // 場面 10：置く物は画面のまわりの帯に入った時だけ出る。縦に離れた物も、画面の中の物も、いきなり出ない
  const w = play('v:10'), s = w.st; w.ghost = true; frame(w, I); s.flag12 = 1; s.todo = [[140, 100], [140, -120], [140, 340], [290, 100]].map(q => ({ k: 0x12, x: Math.round(s.camL) + q[0], y: Math.round(s.camT) + q[1], sub: 0 })); frame(w, I);
  const got = s.todo.map(o => o.done ? 1 : 0).join(''); say(got === '0001', '場面 10 の種類 12：画面の中・上・下・右の帯で出たか ' + got + '（原作 0001）'); }
{ // レイノス 5 面目：強い機体が倒されるか 3584 f で去り、画面の外へ出ると成功
  const r = [0, 1].map(kill => { const w = play('l:5'), s = w.st; w.ghost = true; w.m.x = s.X(790); w.m.y = require('../src/sim.js').groundAt(w.m.x, s.Y(600)) + w.m.P.hStand - w.m.P.hip[1]; /* 味方の居た所（〔訂正 試作 390〕前は面の始めの左の端で、相手が地図の外へ出てしまうことがあった） */ s.met = 1; s.wait.hp = 0; s.f = 7100; let t0 = 0, lv = 0, back = false; for (let f = 0; f < 5000 && !s.clear; f++) { frame(w, I); s.rate = 0; const e = s.ace; if (e && !t0) { t0 = s.f; if (kill) e.hp = 0; } if (e && e.leave) { if (!lv) lv = s.f; if (s.clear && !lv) back = true; } } return { t0, lv: lv - t0, end: s.f - lv, ok: s.clear && !back }; });
  say(r.every(q => q.ok && q.end > 0 && q.end < 1800) && r[0].lv === 3584 && r[1].lv <= 1, 'レイノス 5 面目：倒さないと出てから ' + r[0].lv + ' f で去り ' + r[0].end + ' f 後に成功、倒すとすぐ去り ' + r[1].end + ' f 後に成功（原作 105・45。飛び方は物理しだい）'); }
{ // レイノスの成功の旗が立つ時（検証 330.4。試作 404）：8c は倒した時すぐ、1 面目は艦が落ちて跳ねるのが止まった時（〔訂正 試作 454〕前は倒した時すぐ。原作 $5CE4。跳ねる間の長さは艦の下の地形しだい）、6c は倒れる間 120 f のあと右へ飛び去って画面の横 368 で消えた時（〔訂正 試作 492〕前は 120 f が終わった時。検証 452.1。空の時間は κ 倍なので原作の 267 f より長い。離陸のあと天井と壁に触れる分、機体は計画より 90〜280 f 遅れる：設計の見直し 163）、4c は落ちて画面の縦 256 をこえた時。次の面までの待ちは共通の 1 か所だけ
  const S = require('../src/sim.js'), { put } = require('./world.js'), foe = { '1': s => s.ship, '4c': s => s.boss, '6c': s => s.mech, '8c': (s, w) => w.enemies.find(e => e.kind === 'final') }, got = {};
  for (const k in foe) { const w = play('l:' + k), s = w.st; w.ghost = true; let e; for (let f = 0; f < 6000 && !(e = foe[k](s, w)); f++) frame(w, I); if (k !== '1') { put(w, e.x - 60 * S.gameUnits('l').px, e.y + 40 * S.gameUnits('l').px); } for (let f = 0; f < 90; f++) { frame(w, I); if (k !== '1') put(w, e.x - 60 * S.gameUnits('l').px, e.y + 40 * S.gameUnits('l').px); }
    if (k === '1') e.x = s.X(s.camL + 160);   // 沈む間も左へ進むので、画面の中ほどから
    const y0 = s.my(e.y); e.hard = 0; e.stg = 0; e.hp = 0; frame(w, I); if (e.hp > 0 && !e.leave) { e.hp = 0; frame(w, I); } const x6 = s.mx(e.x) - s.camL; let t = 1; for (; t < 900 && !s.clear; t++) frame(w, I); got[k] = [t, s.my(e.y) - s.camT, s.my(e.y) - y0, (368 - x6) / 2 / S.airK() + 121, e.plan && s.mx(e.plan.x) - s.camL]; }   // e.stg：段の残り（1 面目の艦は、尽きるまで耐久が戻る）
  const [t4, y4, d4] = got['4c'];
  const G4 = S.G0 / (S.gameUnits('l').px * 3600);   // 世界の重力 px／f²（原作は 1/16）
  say(got['1'][0] > 200 && got['1'][0] < 500 && got['8c'][0] <= 2 && got['6c'][0] >= got['6c'][3] && got['6c'][0] < got['6c'][3] + 300 && got['6c'][4] >= 368 && y4 >= 256 && y4 < 261 && Math.abs(d4 - G4 * t4 * (t4 + 1) / 2) < 0.5, 'レイノスの成功の旗：倒してから 1 面目 ' + got['1'][0] + '・8c ' + got['8c'][0] + '・6c ' + got['6c'][0] + '・4c ' + t4 + ' f（原作 地形しだいで 1 か所の実測 442・1・飛び去った時（空の時間を κ 倍にした見込み ' + got['6c'][3].toFixed(0) + '）・画面の縦が 256 をこえた時）、4c は加速 ' + G4.toFixed(4) + '（世界の重力。原作 0.0625）で ' + d4.toFixed(1) + ' px 落ちて画面の縦 ' + y4.toFixed(0)); }
{ // レイノス 8c：作品の最後も、ほかの面と同じ待ち（128 f）と暗転（16 f）のあとに結末へ。相手の絵は 120 f 残り、16 f ごとに爆発する（検証 581.1。プ＋実。試作 620）
  const G = require('../src/game.js'), w = play('l:8c', { enter: false }), s = w.st; w.ghost = true; for (let f = 0; f < 30; f++) frame(w, I); const e = w.enemies.find(q => q.kind === 'final'); const P = 0.19, near = () => put(w, e.x - 80 * P, e.y); near(); for (let f = 0; f < 30; f++) { frame(w, I); near(); } s.barrier = 1; e.hp = 0; require('../src/sim.js').felled(w, e); let f = 0, body = 0, talk = 0, to, last = 0; const seen = new Set(w.blasts), at = [];
  while (!(to = G.after(w)) && f < 2000) { frame(w, I); f++; if (w.loose.some(o => o.of && o.of.kind === 'final')) body++; if (require('../src/talk.js').talking(s)) talk++; const k = w.blasts.filter(b => !seen.has(b) && Math.hypot(b.x - e.x, b.y - e.y) < 60 * 0.19); k.forEach(b => seen.add(b)); if (k.length && f - last > 2) { at.push(f); last = f; } }
  say(to && to.to === G.FIN && f - talk >= 142 && f - talk <= 147 && body >= 118 && body <= 121, 'レイノス 8c：倒してから ' + f + ' f で結末へ（うち会話 ' + talk + ' f。原作は会話を除いて約 130 f で黒くなり始める）、相手の絵は ' + body + ' f 残る（原作 120）、爆発の f ' + at.join('・')); }
{ // レイノス 7b：大きい艦が倒れる間、雲が流れ続ける（$6BD2・$79B8。試作 455）
  const w = play('l:7b'), s = w.st; w.ghost = true; let e; while (!(e = s.boss)) frame(w, I); e.stg = -1; e.hp = 0; let n = 0, most = 0, t = 0; for (; t < 600 && !s.clear; t++) { const old = new Set(w.blasts); frame(w, I); n += w.blasts.filter(b => !old.has(b) && b.B.art === 'lplume').length; most = Math.max(most, w.blasts.length); }
  say(t >= 384 && t < 390 && n > 500 && n < 620 && most < 100, 'レイノス 7b の艦：倒れてから ' + t + ' f で成功、流れる雲 ' + n + ' 個（原作の実測 386・549）、一度に ' + most); }
{ // 会話 8805（耐久が 1〜63 になると 1 回だけ。検証 527.1）：場面 0〜12 で出て、最後の戦い（13〜17）とほかの作品では出ない。場面が替わっても、もう出ない
  const LOW = require('../src/game.js').GAMES.v.low.t, low = (st, o) => { const w = play(st, { enter: false, ...o }); w.ghost = false; let n = 0, was = 0; for (let f = 0; f < 40; f++) frame(w, {});   // 面の始めの会話（場面 0 は 32 f）のあとから見る
    for (let f = 0; f < 900 && !w.over; f++) { frame(w, {}); w.m.hp = 40 * w.dmgJ; const q = w.st.msg === LOW && w.st.msgT > 0 ? 1 : 0; if (q && !was) n++; was = q; } return n; };
  const on = ['v:0', 'v:1', 'v:2', 'v:3', 'v:5', 'v:8', 'v:12'].map(q => low(q)), again = low('v:4', { keep: true }), off = ['v:13', 'v:14', 'v:16', 'v:17', 'l:1'].map(q => low(q));
  say(on.every(q => q === 1) && again === 0 && off.every(q => q === 0), '耐久が少ない時の会話 8805：出る場面 ' + on.join('') + '、次の場面では ' + again + '、最後の戦いなど ' + off.join(''));
}
{ // 会話 87FA（自機がやられた f。ヴァルケンのどの面でも。レイノスには無い）と 87EF（ステージ2 の流れる所で、体が地形の横か下の面に初めて当たった f に 1 度だけ。画面の端の壁では出ない）。検証 446.3。試作 484
  const dead = id => { const w = play(id, { enter: false }); frame(w, I); const n0 = w.st.convN || 0; w.m.hp = 0; frame(w, I); const n1 = w.st.convN || 0; for (let f = 0; f < 30; f++) frame(w, I); return [n1 - n0, (w.st.convN || 0) - n1, w.over && w.over.why].join('/'); };
  const D = ['v:0', 'v:1', 'v:3', 'v:5', 'v:12', 'l:2', 'l2:1'].map(k => k + ' ' + dead(k)), okD = D.every(t => t.endsWith((t[0] === 'v' ? '1' : '0') + '/0/やられた'));
  say(okD, 'やられた時の会話（やられた f・そのあと・わけ）：' + D.join('、'));
  const w = play('v:1', { enter: false }), s = w.st; let edge = 0, n = 0, at = 0; for (let f = 0; f < 900 && !w.over; f++) { w.m.hp = w.m.hpMax; const o = s.wall; frame(w, { mx: -1 }); if (!s.wall && w.m.wallN) edge++; if (s.wall && !o) { n++; at = f; } }
  say(n === 1 && edge > 0, 'ステージ2 の壁の会話：画面の端に ' + edge + ' f 触れても出ず、地形に当たって ' + at + ' f 目に ' + n + ' 回'); }
process.exit(bad ? 1 : 0);
