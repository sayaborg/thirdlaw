// ヴァルケン 場面 16 の種類 70・72・76（解析 81。試作 211）
// 70：通路の塊。横からは壁、上に乗れる。画面に押されて塊と画面の左の端に挟まれる（自機が画面の左 32 px）と、傷 8 で砕ける。72・76：触れると砕ける。傷は無い
const S = require('../src/sim.js'), VS = require('../src/vscene.js'), GM = require('../src/game.js');
const { play, frame, put } = require('./world.js');   // 画面と同じ道で世界を作る（設計の見直し 10）
function mkw() { const w = play('v:16'), s = w.st; s.todo = []; return { w, s }; }
const go = (w, n) => { for (let f = 0; f < n; f++) frame(w, { mx: 0, aimX: w.m.x + 10, aimY: w.m.y }); };   // 1 フレーム＝画面と同じ 1/240 秒 4 回（world.js の frame。見直し 46）
const out = []; let ok = true;
{ const { w, s } = mkw(), m = w.m; go(w, 60); const px = s.mx(m.x), gy = s.my(S.groundAt(m.x, m.y));
  s.todo.push({ k: 0x70, x: s.camL + 290, y: gy - 16 }); const hp0 = S.hpN(w); go(w, 2);
  const b = s.act.find(e => e.k === 0x70); let minGap = 1e9, crushAt = null;
  for (let f = 0; f < 60 * 20 && b.hp > 0; f++) { go(w, 1); const gap = (b.x - m.x) / S.PXM; minGap = Math.min(minGap, gap); if (b.hp <= 0) crushAt = s.mx(m.x) - s.camL; }
  const dmg = +(hp0 - S.hpN(w)).toFixed(3), r = b.hp <= 0 && dmg === 8 && minGap > 20;
  ok = ok && r; out.push('70：走って当たると塊の手前で止まり（中心との差の最小 ' + minGap.toFixed(1) + ' px）、画面に押されて ' + (crushAt === null ? '砕けない' : '画面の横 ' + crushAt.toFixed(1) + ' で砕けた') + '、傷 ' + dmg + (r ? '' : '　NG')); }
{ const { w, s } = mkw(), m = w.m; go(w, 60); const px = s.mx(m.x), gy = s.my(S.groundAt(m.x, m.y));
  s.todo.push({ k: 0x70, x: s.camL + 290, y: gy - 16 }); go(w, 1); const b = s.act.find(e => e.k === 0x70);
  const top = S.groundAt(b.x, s.Y(gy - 80)); const onTop = top > -1e8 ? s.my(top) : null;
  const r = onTop !== null && Math.abs(onTop - (gy - 40)) < 1; ok = ok && r; out.push('70：上の面の縦 ' + (onTop === null ? 'なし' : onTop.toFixed(1)) + '（床 ' + gy.toFixed(1) + ' から 40 px 上なら乗れる）' + (r ? '' : '　NG')); }
for (const k of [0x72, 0x76]) { const { w, s } = mkw(), m = w.m; go(w, 60); const px = s.mx(m.x), py = s.my(m.y);
  s.todo.push({ k, x: s.camL + 290, y: py }); const hp0 = S.hpN(w); let gone = null, e = null; const c0 = GM.carry.score.v; for (let f = 0; f < 900 && gone === null; f++) { go(w, 1); e = e || s.act.find(q => q.k === k); w.shots = w.shots.filter(o => o.own); /* 72 の弾は除いて、触れたときだけを見る */ if (e && e.hp <= 0) gone = f; }
  const dmg = +(hp0 - S.hpN(w)).toFixed(3), pt = GM.carry.score.v - c0, r = gone !== null && dmg === 0 && (k !== 0x76 || pt === 40); ok = ok && r;
  out.push(k.toString(16) + '：触れて ' + (gone === null ? '砕けない' : gone + ' f で砕けた') + '、傷 ' + dmg + '、' + pt + ' 点' + (r ? '' : '　NG')); }
{ // 決まった時刻の出来事（台本 $83:F525。試作 559）：画面の横 8340 から始まり、物の数と、色の組が替わる f が原作の台本と合う
  const { w, s } = mkw(); w.ghost = true; go(w, 30); const early = s.show; s.camL = 8339; const n = {}, seen = new Set(), skins = []; let was = null, jets = 0, lost = null;
  for (let f = 0; f < 330; f++) { w.m.hp = w.m.hpMax; put(w, s.X(s.camL + 100), s.Y(s.camT + 110)); go(w, 1); if (s.skin !== was) { was = s.skin; skins.push([s.show, was].join(' ')); } if (s.jets && s.jets.length) jets++; for (const o of w.loose) if (!seen.has(o)) { seen.add(o); n[o.pic] = (n[o.pic] || 0) + 1; } if (s.show === 98) lost = w.loose.filter(o => o.pic === 'v16suit').length; }
  const r = early == null && n.v16suit === 7 && lost === 0 && jets === 32 && n.v16wreck === 6 && n.v16bit >= 30 && n.v16bit <= 38 && n.v16spark > 60 && skins[0] === '148 flash' && skins[1] === '181 fire'; ok = ok && r;
  out.push('決まった時刻の出来事：漂う機体 ' + n.v16suit + '（原作 7）、柱の出たあとに残る数 ' + lost + '、柱のある f ' + jets + '（原作 32）、残骸 ' + n.v16wreck + '（原作 6）、かけら ' + n.v16bit + '（原作は 38 個を頼み、飾りの枠 33 個に空きがある時だけ出る）、炎の粒 ' + n.v16spark + '、色の組 ' + skins.join('・') + (r ? '' : '　NG')); }
{ // 相手（7E）：画面が進む間は耐久 4000 より下がらない。道の終わりで画面が止まると削れて、倒すと右の限りが開き、右の端で場面 17 へ（検証 315.2。試作 350）
  const { w, s } = mkw(), m = w.m; w.ghost = true; go(w, 60); const at = x => { const y = S.groundAt(s.X(x), 1e9) + m.y - Math.min(m.feet[0].y, m.feet[1].y); put(w, s.X(x), y); };
  s.camL = 17700; at(17840); s.todo.push({ k: 0x7E, x: s.camL + 290, y: s.camT + 100 }); go(w, 1); let low = 1e9, n = 0; for (; s.k16 > 0 && n < 1500; n++) { if (s.big) s.big.hp = 100; go(w, 1); if (s.k16 > 0) low = Math.min(low, s.big.hp); }
  const stop = s.camL, L0 = s.lim[0]; s.big.hp = 100; go(w, 2); const cut = s.big.hp; s.big.hp = 0; go(w, 1); const dead = s.bigDead; let f = 0; for (; f < 80 && s.lim[1] < 18176 + s.vw; f++) go(w, 1); const open = f, early = s.next; at(18380); go(w, 2);
  const r = low === 4001 && Math.abs(stop - 17913) < 3 && cut <= 100 && dead === 1 && open === 63 && !early && s.next === 17; ok = ok && r;
  out.push('7E：画面が進む間の耐久の最小 ' + low + '（原作 4000、試作は要る傷で 4001）、止まった画面の横 ' + stop.toFixed(1) + '（原作 17913）、止まったあと ' + cut + '、倒したあと右の限りが開き切るまで ' + (open + 1) + ' f（原作 64）、右の端で次の場面 ' + s.next + (r ? '' : '　NG')); }
{ // 場面の始めから、配置を足さずに流す（検証 383.2。試作 409）：床の切れ目を越えると、画面の縦 1259・横 10041〜10060 で大型の敵が出て、倒すと右の端から場面 17 へ。ただ右へ押し続ける操縦は、切れ目へ落ちることがあるので、跳び始める所を 12 px ずつ変えた 8 回のうち、越えた 1 回で見る（設計の見直し 159）
  let w, s, m, big, stop, f; for (let q = 0; q < 8 && !(s && s.next); q++) { w = play('v:16'); s = w.st; m = w.m; big = null; stop = null; f = 0; for (; f < 24000 && !s.next && !s.lost && m.hp > 0; f++) { m.hp = m.hpMax; frame(w, { mx: 1, jump: s.camL > 8900 + 12 * q && s.camL < 10400 });
    if (s.big && !big) big = [Math.round(s.camL), s.camT]; if (!s.k16 && s.big && s.big.hp > 0) { stop = stop || [Math.round(s.camL), s.camT]; s.big.hp = 0; S.felled(w, s.big); } } }
  const r = !!big && Math.abs(big[0] - 10050) <= 12 && big[1] === 1259 && s.next === 17; ok = ok && r;
  out.push('始めから：大型が出た画面 ' + (big ? big.join('・') : 'なし') + '（原作 10055・1259）、止まった画面 ' + (stop ? stop.join('・') : 'なし') + '、次の場面 ' + s.next + '（' + f + ' f）' + (r ? '' : '　NG')); }
console.log(out.join('\n')); console.log(ok ? 'ok' : 'NG'); process.exit(ok ? 0 : 1);
