// ガンハザードの自機 5 機と主武器 4 種 × 5 段（docs/GUNHAZARD.md）：撃つ間・撃ち切るまで・戻り方・跳ね返りが原作の表のとおりで、撃ちながら立つ・歩く・ダッシュ・跳ぶのどれでも倒れないか。node tests/gunhazard.js
const S = require('../src/sim.js'), { play, frame, put, GM } = require('./world.js'); let bad = 0; const ok = (t, s) => { if (!t) bad++; console.log((t ? 'ok  ' : 'NG  ') + s); };
const BODY = Object.keys(GM.MECHS).filter(k => GM.MECHS[k].game === 'g'), KIND = Object.keys(S.GHWPN).filter(k => !S.GHWPN[k].man && !S.GHWPN[k].sub), ID = KIND.flatMap(k => [1, 2, 3, 4, 5].map(n => k + n));
const start = (mech, id) => { const w = play('t:flat', { enter: false, mech, gear: { g: [id] } }); w.enemies.length = 0; for (let i = 0; i < 60; i++) step(w, {}); return w; };
const step = (w, o) => { const m = w.m; frame(w, { mx: 0, aimX: m.x + 50 * m.facing, aimY: m.y, ...o }); w.enemies.length = 0; };
ok(BODY.length === 5 && ID.every(id => play('t:flat', { mech: 'g', gear: { g: [id] } }).m.wv.slots[0] === id), '機体 ' + BODY.length + ' 機、選んだ主武器 ' + ID.length + ' 通りを持って出る');
// 撃つ間と、撃ち切ってから戻るまで
const off = []; for (const id of ID) { const Q = S.GHWPN[id.slice(0, 2)], L = id[2] - 1, w = start('g', id), a = w.m.wv.ws[0], at = []; let n = a.n, empty = 0, back = 0;
  for (let f = 0; f < 6000 && !back; f++) { step(w, { fire: !(empty && Q.fill) }); if (a.n < n) at.push(f); if (!empty && a.n === 0) empty = f; if (empty && a.n > n) back = f - empty; n = a.n; }
  const gap = (at[at.length - 1] - at[0]) / (at.length - 1), to = (Q.rel || Q.fill)[L];
  if (at.length < Q.mag[L] || Math.abs(gap - Q.cd[L]) > 0.02 || Math.abs(back - to) > 1.5) off.push(`${id}：${at.length} 発、間 ${gap.toFixed(2)}（${Q.cd[L]}）、戻り ${back}（${to}）`); }
ok(!off.length, '撃つ間と、撃ち切ったあとの戻り（段 1〜5）が原作の値 ' + off.join('／'));
// ナパーム：床で 2 回跳ね、面に直角な速さが半分になり、3 回目で消える
{ const w = start('g', 'ng1'); step(w, { fire: true }); const s = w.shots.find(q => q.own && q.ric), hop = []; let v = s.vy; for (let f = 0; f < 600 && w.shots.includes(s); f++) { step(w, {}); if (v < 0 && s.vy > 0) hop.push(s.vy / -v); v = s.vy; }
  ok(hop.length === 2 && hop.every(k => k > 0.4 && k < 0.56) && !w.shots.includes(s), 'ナパームの跳ね返り ' + hop.map(k => k.toFixed(2)).join('・') + '（原作は 2 回、0.5 倍）'); }
// 転倒：段 1 と段 5 を撃ちながら、立つ・歩く・下がる・ダッシュ・跳ぶ
for (const k of BODY) { let fell = 0, tilt = 0, n = 0; for (const id of ID.filter(i => /[15]/.test(i[2]))) for (const [mx, dash, jump] of [[0], [1], [-1], [1, true], [1, true, true], [0, false, true]]) { n++; const w = start(k, id), m = w.m; let top = 0;
    for (let f = 0; f < 240; f++) { const j = jump && f % 120 >= 60 && f % 120 < 80; step(w, { mx, dash, fire: true, jump: j, jumpPressed: j && f % 120 === 60, aimX: m.x + 50, aimY: m.y + 10 * (f % 3) }); top = Math.max(top, Math.abs(m.th)); }
    tilt = Math.max(tilt, top); if (top > 1.2) fell++; }
  ok(!fell, `${GM.MECHS[k].name}：撃ちながら動いて倒れた ${fell} / ${n}、傾きの最大 ${tilt.toFixed(2)}`); }
// 面を自動の操作で通す：弱い段 1 の武器と、強い段 5 で、段が順のとおりに最後まで進むか
//  ghost：傷を受けない。面 1-3 の爆弾は原作の傷（直撃 14 と、続けて 4 を 5 回）で、狙って避けない操作では、残る時と倒れる時が半々になる
//  操作：段の行きたい側（WAY。無ければ動かない）へダッシュと歩きを交ぜて進み、止まったら跳ぶ。近い敵を撃つ
{ const PX = S.gameUnits('g').px, RUN = {
  '1-1': { way: { walk: () => 1, back: () => -1, drive: (s, x) => (s.mx(s.van.x) - x < -10 ? -1 : 0) }, order: 'walk quay meet back drive land duel end', song: '26', van: [847, 10], skin: 'ghred' },   // 右へ歩き、レロスとの会話、アークから逃げて左へ、トレーラーで格納庫へ、アークを退ける
  '1-2': { way: { street: () => 1 }, order: 'street last come meet duel ram thrown yield leave', song: '14', van: null, skin: null },
  '1-3': { way: { climb: () => 1, bombs: s => ((s.f / 160 | 0) % 2 ? 1 : -1) }, hop: 160, ghost: 1, order: 'climb talk bombs back away gone end', song: '09', van: [186, 10], flee: 1, skin: null },
  '2-1': { way: { road: () => 1, gate: () => 1, hq: () => 1 }, order: 'road gate hq brief raid won end', song: '4B', van: null, skin: null },
  '2-4': { way: { road: () => 1, scare: () => 1, walk: () => 1, gas: (s, x) => Math.sign(s.mx(s.mech.x) - x) }, order: 'road scare down off ask walk edge pod gas raid won clear come end', song: '25', van: null, skin: null },
  '2-7': { way: { climb: () => 1, out: () => 1 }, order: 'climb meet boss out', song: '09', van: null, skin: null },
  '2-2': { way: { road: () => 1, find: () => 1, raid: (s, x) => { const p = s.pods.find(q => q.by), d = (p ? s.mx(p.x) : 1824) - x; return Math.abs(d) > 70 ? Math.sign(d) : 0; } }, order: 'road find pod raid won end', song: '25', van: null, skin: null },
  '2-8': { way: { wood: () => 1 }, order: 'wood', song: '0E', van: null, skin: null } };   // 街を右へ抜け、アークと戦い、トレーラーの体当たりのあと、アークが退く
for (const [id, R] of Object.entries(RUN)) if (GM.STAGES['g:' + id].has) for (const arm of ['vg1', 'vg5']) { const w = play('g:' + id, { gear: { g: [arm] } }), s = w.st, seen = [], full = w.m.hp; w.ghost = R.ghost; let hop = 0, still = 0, was = 0, f = 0, song = '', far = 0, held = false, hit = 0, lag = 0, from = null, fled = false;
  for (; f < 18000 && !s.clear && w.m.hp > 0; f++) { const x = s.mx(w.m.x), mx = R.way[s.ph] ? R.way[s.ph](s, x) : 0; if (seen[seen.length - 1] !== s.ph) { seen.push(s.ph); if (s.ph === 'thrown' && arm === 'vg5') s.arc.w.m.th += 2 * Math.PI; }   // 飛ばされて 1 回りして立っても、次の段へ進むか
    if (f % 15 === 0) { still = mx && Math.abs(x - was) < 3 ? still + 1 : 0; was = x; } if (still > 1 && !hop) { hop = R.hop || 70; still = 0; } const jump = hop > 25; if (hop) hop--;
    const e = w.enemies.filter(q => !q.ally && !q.hard && !q.thru && q.hp > 0).sort((a, b) => Math.abs(a.x - w.m.x) - Math.abs(b.x - w.m.x))[0], n = w.enemies.filter(q => q.type === 'ghcar').length;
    frame(w, { mx, dash: f % 200 > 20, jump, jumpPressed: jump && !held, ...(e && { aimX: e.x, aimY: e.y + (e.cy || 0), fire: Math.abs(e.x - w.m.x) < 200 * PX }) }); held = jump; hit += Math.max(0, n - w.enemies.filter(q => q.type === 'ghcar').length);
    if (s.van && s.ph === 'come' && !lag) lag = s.mx(w.m.x) - s.mx(s.van.x); if (s.van && !'ram thrown'.includes(s.ph)) { const x = s.mx(s.van.x); from ??= x; far = Math.max(far, Math.abs(from - x)); if (s.ph === 'bombs') { if (far > 170 && x < from + 20) fled = true; } } song = GM.songReq('g:' + id, w).key; }
  ok(s.clear && seen.join(' ') === R.order, `面 ${id}（${arm}）：${seen.join(' → ')}、${(f / 60).toFixed(0)} 秒で終わる、自機の耐久 ${(100 * w.m.hp / full).toFixed(0)} %、壊した車 ${hit}`);
  const near = R.van ? Math.abs(far - R.van[0]) <= R.van[1] : lag <= 256;    // 1-2：アークが来る時、トレーラーは同じ画面にいる
  ok(near && fled === !!R.flee && s.skin === R.skin && song === 'g_song' + R.song, `面 ${id}（${arm}）：トレーラーは ${far.toFixed(0)} px 走る（${R.van ? '見こみ ' + R.van[0] : 'アークが来る時、自機の ' + lag.toFixed(0) + ' px 後ろ'}${R.flee ? '。爆弾で退いて戻る' : ''}）、色は ${s.skin}、曲は ${song}`); } }
// 面 1-4：トレーラーと基地に入り、橋から下へ降り、アークに捕まる。敵は出ず、次は監房
if (GM.STAGES['g:1-4'].has) { const w = play('g:1-4', { mech: 'g' }), s = w.st, seen = []; let f = 0, held = false, still = 0, was = 0, hop = 0;
  for (; f < 9000 && !w.over; f++) { const x = s.mx(w.m.x), down = s.ph === 'down', off = down && x > 1870; if (seen[seen.length - 1] !== s.ph) seen.push(s.ph); const mx = 'ride walk'.includes(s.ph) ? 1 : off ? -1 : 0;
    if (f % 15 === 0) { still = mx && Math.abs(x - was) < 2 ? still + 1 : 0; was = x; } if (still > 2 && !hop) { hop = 60; still = 0; } if (hop) hop--; const jump = down && !off ? f % 60 < 8 : hop > 15; frame(w, { mx, crouch: down && !off, jump, jumpPressed: jump && !held, aimX: w.m.x + 9, aimY: w.m.y }); held = jump; }
  ok(seen.join(' ') === 'ride park quiet send alone walk down warn shot trap ark' && GM.STAGES['g:1-4'].go(w) === 'g:1-5a' && !w.enemies.some(e => !e.ally && !e.hard) && w.m.hp === w.m.hpMax, `面 1-4：${seen.join(' → ')}、${(f / 60).toFixed(0)} 秒`); }
// 面の地図の、2 升・3 升で 1 本のゆるい坂は、つなぎ目で段にならない（面 1-3・1-4）
{ const { GUNHAZARD: D } = require('../src/data.js'); for (const id of ['1-3', '1-4']) if (D && D[id]) { const L = D[id].rects.filter(r => r.length === 7 && Math.abs(r[5] - r[6]) < 12 && r[2] - r[0] === 16), bad = L.filter(r => L.some(q => q[0] === r[2] && q[1] === r[1] && Math.sign(q[6] - q[5]) === Math.sign(r[6] - r[5]) && Math.abs(q[5] - r[6]) > 0.1));
  ok(L.length > 3 && !bad.length, `面 ${id} のゆるい坂 ${L.length} 升、つなぎ目の段 ${bad.length}`); } }
// 面 2-2：撃たずにいると、運び屋がポッドを載せて右へ逃げ、2 つとも奪われると失敗。運んでいる機体を壊すと、ポッドは勢いのまま落ち、滑って止まる
if (GM.STAGES['g:2-2'].has) { const go = drop => { const w = play('g:2-2', { mech: 'g', ghost: 1 }), s = w.st; let f = 0, fast = 0, from = null, slid = 0;
    for (; f < 18000 && !w.over; f++) { const x = s.mx(w.m.x); frame(w, { mx: s.ph === 'road' || s.ph === 'find' ? 1 : 0, dash: true, aimX: w.m.x + 9, aimY: w.m.y });
      for (const e of w.enemies) if (e.type === 'ghraid') e.hp = 0;   // 運び屋だけを残す
      const p = drop && s.pods.find(q => from ? q === from.p : q.by && q.load >= 1 && s.mx(q.x) > 2100); if (p && !from) { from = { p, x: p.x }; p.by.hp = 0; } else if (from) { fast = Math.max(fast, Math.abs(p.vx) * 60); if (!p.by && !p.vx && !p.vy) { slid = (p.x - from.x) / S.gameUnits('g').px; break; } } }
    return { w, s, f, fast, slid }; }, a = go(false), b = go(true);
  ok(a.s.gone === 2 && a.w.over && !a.s.clear && b.fast > 5 && b.slid > 20 && b.slid < 250, `面 2-2：撃たないと ${(a.f / 60).toFixed(0)} 秒で ${a.s.gone} つ奪われて失敗。運び屋を壊すと、ポッドは ${b.fast.toFixed(1)} m/s で落ち、${b.slid.toFixed(0)} px 先で止まる`); }
// 面 2-3・2-6・2-5：道しるべ（面の px）をたどって迷路を抜け、外の上の扉から中へ入り、奥の箱の ID カードを取ると終わる。傷を受けない機体で通す。詰まったら 2 つ前の道しるべからやり直す。3 つめの数 v が付く道しるべは、高さ 32 px の狭い通路の入口：操縦が狙って飛びこめないので、手前の宙から v px/f で放し、しゃがんで入れるかを見る
if (GM.STAGES['g:2-3a'].has) { const PX = S.gameUnits('g').px, once = (id, W, late) => { const w = play(id, { mech: 'g', ghost: 1, gear: { g: ['vg3'] } }), s = w.st, met = new Set(); let i = 0, f = 0, last = 0, held = false, rest = 0, toss = 0; for (let n = 0; n < late; n++) frame(w, { mx: 0, aimX: w.m.x + 9, aimY: w.m.y });
    for (; f < 18000 && !w.over; f++) { const x = s.mx(w.m.x), y = s.my(w.m.y), j = W.findIndex((q, k) => k >= i && k < i + 5 && Math.abs(q[0] - x) < 24 && Math.abs(q[1] - y) < 34); for (const q of w.enemies) met.add(q.type);
      if (j >= 0) { i = j + 1; last = f; } else if (f > last && (f - last) % 900 === 0) i = Math.max(0, i - 2); const p = W[Math.min(i, W.length - 1)], d = p[0] - x; if (p[2] && !toss) { toss = 1; const m = w.m, dx = s.X(p[0] - 90) - m.x, dy = s.Y(p[1]) - m.y; m.x += dx; m.y += dy; m.vx = p[2] * PX * 60; m.vy = 0; for (const q of m.feet) { q.x += dx; q.y += dy; q.st = 'AIR'; } } if (!S.inAir(w.m)) rest++; else if (!held) rest = 0;
      const drop = p[1] - y > 20 && Math.abs(d) <= 32 && !S.inAir(w.m) && f % 240 < 120, jump = drop ? f % 60 < 8 : y - p[1] > 14 && (held ? S.inAir(w.m) && (w.m.fuel ?? 1) > 0.02 || f % 50 < 40 : rest > 14), e = w.enemies.filter(q => !q.ally && q.hp > 0).map(q => [Math.hypot(q.x - w.m.x, q.y - w.m.y), q]).sort((a, b) => a[0] - b[0])[0];
      frame(w, { mx: Math.abs(d) > 8 ? Math.sign(d) : 0, crouch: drop || !!p[2], jump, jumpPressed: jump && !held, aimX: e ? e[1].x : w.m.x + 9, aimY: e ? e[1].y + (e[1].cy || 0) : w.m.y, fire: !!e && e[0] < 200 * PX }); held = jump; }
    return { w, s, f, met }; };
  const trip = (id, W) => { let r; for (const late of [0, 20, 40]) { r = once(id, W, late); if (r.w.over) break; } return r; };   // 狭い縦穴は、跳ぶ拍しだいで抜けられないことがある。見たいのは道が通じているかなので、出だしを 20 f ずつずらして 3 回まで試す
  const a = trip('g:2-3a', [[1924, 404], [2076, 320], [2156, 220], [2396, 260], [2716, 172], [3196, 180], [3340, 390], [3420, 572], [3820, 644], [4036, 588], [4052, 480], [4030, 335], [4110, 356], [4476, 316], [4500, 156], [4388, 148], [4284, 148]]);
  const b = trip('g:2-3b', [[2068, 172], [1964, 340], [2204, 400], [2228, 560], [2148, 612], [1836, 660], [1676, 612], [1516, 580], [1468, 500], [1436, 420], [1372, 260], [1212, 236], [1116, 364], [988, 604], [1100, 844], [940, 900], [380, 900], [290, 820], [290, 740], [388, 692], [572, 684]]);
  ok(GM.after({ ...a.w, over: { ...a.w.over, t: 999 } })?.to === 'g:2-3b' && ['ghgun', 'ghman', 'ghmine'].every(q => a.met.has(q)), `面 2-3 の外：${(a.f / 60).toFixed(0)} 秒で上の扉へ、出た物 ${[...a.met].join(' ')}`);
  ok(b.s.clear && b.s.card && ['ghgun', 'ghcan2', 'ghmine', 'ghcard'].every(q => b.met.has(q)), `面 2-3 の中：${(b.f / 60).toFixed(0)} 秒で ID カードを取る、出た物 ${[...b.met].join(' ')}`);
  const c = trip('g:2-6a', [[1068, 804], [1388, 780], [1628, 852], [1788, 852], [1844, 796], [1844, 716], [1844, 636], [1844, 556], [1844, 476], [1916, 452], [2076, 412], [2236, 452], [2396, 332], [2716, 340], [2876, 340], [2940, 292], [2940, 212], [2940, 132], [2860, 116], [2732, 116]]);
  const d = trip('g:2-6b', [[308, 916], [468, 876], [516, 796], [516, 716], [564, 644], [804, 628], [900, 570], [920, 436], [920, 356], [1000, 300], [1060, 256], [1150, 252], [1190, 252], [1300, 365], [1350, 364], [1480, 460], [1560, 420], [1640, 365], [1700, 370], [1800, 390], [1830, 470], [1850, 560], [1900, 570], [2100, 620, 2], [2276, 620]]);
  ok(GM.after({ ...c.w, over: { ...c.w.over, t: 999 } })?.to === 'g:2-6b' && ['ghgun', 'ghraid'].every(q => c.met.has(q)), `面 2-6 の外：${(c.f / 60).toFixed(0)} 秒で上の扉へ、出た物 ${[...c.met].join(' ')}`);
  ok(d.s.clear && d.s.card && ['ghgun', 'ghgru', 'ghgru2', 'ghcard'].every(q => d.met.has(q)), `面 2-6 の中：${(d.f / 60).toFixed(0)} 秒で ID カードを取る、出た物 ${[...d.met].join(' ')}`);
  const g = trip('g:2-5a', [[628, 388], [708, 428], [788, 444], [868, 460], [948, 468], [1028, 468], [1108, 476], [1188, 476], [1260, 524], [1340, 524], [1420, 500], [1500, 492], [1580, 412], [1660, 404], [1700, 324], [1716, 244], [1796, 244], [1876, 244], [1956, 244], [2036, 244], [2116, 244], [2196, 244], [2276, 244], [2356, 180], [2436, 180], [2516, 180], [2596, 180], [2676, 132], [2756, 108], [2836, 108], [2876, 156], [2876, 236], [2796, 252], [2772, 316], [2804, 380], [2884, 404], [2964, 428], [3044, 476], [3124, 492], [3204, 492], [3284, 492], [3316, 556], [3292, 636], [3316, 716], [3340, 796], [3420, 844], [3500, 844], [3580, 844], [3660, 844], [3740, 852], [3774, 820], [3774, 740], [3774, 660], [3774, 580], [3772, 500], [3772, 430], [3772, 370], [3700, 372], [3620, 372], [3612, 372]]);
  const h = trip('g:2-5b', [[2244, 884], [2164, 900], [2084, 900], [2004, 884], [1972, 804], [1972, 724], [2020, 644], [2100, 612], [2180, 596], [2244, 516], [2180, 444], [2100, 396], [2020, 396], [1940, 396], [1860, 396], [1780, 420], [1756, 500], [1756, 580], [1732, 660], [1788, 716], [1804, 788], [1804, 868], [1732, 900], [1652, 900], [1572, 900], [1492, 900], [1412, 900], [1332, 900], [1252, 844], [1244, 764], [1244, 684], [1244, 604], [1204, 548], [1124, 548], [1044, 548], [964, 548], [900, 500], [876, 420], [860, 340], [780, 284], [700, 284], [620, 332], [540, 340], [460, 284], [380, 284], [348, 348], [348, 428], [324, 508], [316, 588], [332, 668], [396, 700], [476, 684], [556, 684], [588, 740], [596, 820], [676, 900], [756, 900], [836, 900], [916, 900], [996, 900], [1076, 884], [1108, 804], [1028, 732], [948, 676], [868, 676], [812, 676]]);
  const n = trip('g:3-1', [[1150, 890], [1210, 762], [1330, 634], [1450, 522], [1560, 474], [1630, 394], [1690, 346], [1810, 346], [1930, 378], [1990, 538], [2110, 586], [2230, 490], [2320, 426], [2470, 538], [2590, 394], [2710, 378], [2800, 522], [2890, 640], [3010, 506], [3130, 410], [3250, 394], [3430, 378], [3610, 362], [3730, 442], [3850, 490], [3970, 426], [4090, 410], [4180, 362], [4330, 362]]);
  ok(n.s.clear && ['ghhop', 'ghhov', 'ghgen', 'ghgi', 'ghhov2'].every(q => n.met.has(q)) && n.s.men.every(e => !(e.hp > 0)), `面 3-1：${(n.f / 60).toFixed(0)} 秒で、政府軍の機体を倒して終わる、出た物 ${[...n.met].join(' ')}`);
  const k = trip('g:2-5c', [[600, 200], [1160, 200]]);
  ok(GM.after({ ...g.w, over: { ...g.w.over, t: 999 } })?.to === 'g:2-5b' && ['ghhop', 'ghgun'].every(q => g.met.has(q)), `面 2-5 の外：${(g.f / 60).toFixed(0)} 秒で上の扉へ、出た物 ${[...g.met].join(' ')}`);
  ok(GM.after({ ...h.w, over: { ...h.w.over, t: 999 } })?.to === 'g:2-5c' && ['ghquad', 'ghcan3', 'ghgun'].every(q => h.met.has(q)), `面 2-5 の中：${(h.f / 60).toFixed(0)} 秒で工場の扉へ、出た物 ${[...h.met].join(' ')}`);
  ok(k.s.clear && k.s.tank.hp <= 0 && k.s.core.hp <= 0, `面 2-5 の工場：${(k.f / 60).toFixed(0)} 秒で、戦車と制御装置を壊して終わる`);
  // 割れる砲弾：割れる前と後で、空の筒も合わせた運動量が等しい。地雷：触れると爆発して消え、耐久が 63 減る
  const w = play('g:2-3b', { mech: 'g' }), s = w.st, hold = n => { for (let i = 0; i < n; i++) frame(w, { mx: 0, aimX: w.m.x - 9, aimY: w.m.y }); }; hold(30); w.enemies = []; s.todo = []; const V = S.gameUnits('g').vpf, q = S.foeShot(w, w.m.x - 60 * PX, w.m.y + 20 * PX, -1.5, 0, 8, { art: 'ghcsh', by: null }), old = q.vx * q.kg; w.loose = []; q.shard = { at: 1, wait: 1, v: [[2.15, 0.65], [1.43, -1.74], [2.15, -0.65]], art: 'ghbit', dmg: 8 }; hold(1);
  const bits = w.shots.filter(q => q.art === 'ghbit'), can = w.loose.find(q => q.pic === 'ghcsh'), sum = k => bits.reduce((a, q) => a + q[k] * q.kg, 0) + (can ? can[k] * q.kg / 4 : NaN);
  ok(bits.length === 3 && Math.abs(sum('vx') / old - 1) < 0.02 && Math.abs(sum('vy')) < 0.05 * Math.abs(old), `割れる砲弾：${bits.length} つに割れ、横の運動量は前の ${(sum('vx') / old).toFixed(3)} 倍`);
  hold(120); w.enemies = []; const hp = w.m.hp; s.todo = [{ at: ['mine', s.mx(w.m.x), s.my(S.footAt(w.m)) - 8] }]; hold(3); const lost = (hp - w.m.hp) / w.dmgJ; ok(Math.abs(lost - 63) < 1 && !w.enemies.some(e => e.type === 'ghmine'), `地雷：耐久が ${lost.toFixed(0)} 減って消える`);
  s.todo = [{ at: ['can', s.mx(w.m.x) - 110, 170] }]; let split = 0; for (let f = 0; f < 600; f++) { hold(1); if (w.shots.some(q => q.art === 'ghbit')) split++; } const far = Math.abs(w.m.x - w.enemies.find(e => e.type === 'ghcan2').x) / PX; ok(split > 60 && far < 200, `大砲の機体：自機から ${far.toFixed(0)} px の所で撃ち、弾は空中で割れる`); }
// 箱の品：原作の表の箱が 1 発の弾で壊れ、修理キットに触れると、耐久の最大の決まった分だけ戻る
if (GM.STAGES['g:2-3b'].has) { const w = play('g:2-3b', {}), s = w.st, PX = S.gameUnits('g').px, box = () => w.enemies.filter(e => e.type === 'ghcase2').sort((a, b) => Math.abs(s.mx(a.x) - 1736) - Math.abs(s.mx(b.x) - 1736))[0]; put(w, s.X(1696), s.Y(922)); for (let i = 0; i < 30; i++) frame(w, {});
  const e = box(); w.m.hp = w.m.hpMax * 0.2; for (let i = 0; i < 90 && e.hp > 0; i++) frame(w, { aimX: e.x, aimY: e.y, fire: i % 12 < 2 }); let item = 0; for (let i = 0; i < 240; i++) { item ||= w.enemies.some(q => q.type === 'ghitem' && q.fr === 0); frame(w, { mx: 1, aimX: w.m.x + 9, aimY: w.m.y }); }
  ok(e.hp <= 0 && item && w.m.hp / w.m.hpMax > 0.6 && w.m.hp / w.m.hpMax < 0.71, `箱の品：修理キットで耐久が 0.20 → ${(w.m.hp / w.m.hpMax).toFixed(2)}`); }
// 会話を先へ送る：頁が進み、最後の頁で終わる。こちらで書いた知らせは送れない
{ const T = require('../src/talk.js'), s = { pages: [{ text: 'い' }], conv: 'g', msg: 'あ', msgT: 3, msgL: 3 }; T.next(s); const a = s.msg; T.next(s); const b = T.talking(s), n = { pages: null, conv: null, msg: '知らせ', msgT: 3 }; T.next(n); ok(a === 'い' && !b && n.msgT === 3, '会話を先へ送る'); }
// 面 1-5：人の姿で始まり、監房でブレンダと会い、銃を拾って通路へ出て、置いてある機体に触れて乗り、脱出する
if (GM.STAGES['g:1-5a'].has) { const PX = S.gameUnits('g').px, walk = (id, way, n) => { const w = play(id, { mech: 'g' }), s = w.st, seen = []; let still = 0, was = 0, hop = 0, held = false, f = 0, lead = 0, tilt = 0; const men = new Set();
    for (; f < n && !w.over; f++) { for (const q of w.enemies) if (q.type === 'ghman') men.add(q); const x = s.mx(w.m.x); if (seen[seen.length - 1] !== s.ph) seen.push(s.ph); const mx = way[s.ph] || 0; if (f % 15 === 0) { still = mx && Math.abs(x - was) < 2 ? still + 1 : 0; was = x; } if (still > 2 && !hop) { hop = 60; still = 0; } const jump = hop > 15; if (hop) hop--;
      const e = w.enemies.find(q => !q.ally && q.hp > 0); frame(w, { mx, jump, jumpPressed: jump && !held, aimX: e ? e.x : w.m.x + (mx || 1) * 9, aimY: e ? e.y : w.m.y, fire: !!e }); held = jump; if (w.m.crew) tilt = Math.max(tilt, Math.abs(w.m.th)); if (id === 'g:1-5b' && s.ph === 'hall' && f > 600) lead = Math.max(lead, Math.abs(s.mx(s.bren.x) - s.mx(w.m.x) - 85)); }
    return { w, s, seen: seen.join(' '), f, lead, tilt, men: men.size }; };
  const a = walk('g:1-5a', { wake: -1, arm: 1, out: 1 }, 6000), b = walk('g:1-5b', { hall: 1, ride: 1 }, 9000);
  ok(a.seen === 'wake hey arm out' && GM.after({ ...a.w, over: { ...a.w.over, t: 999 } })?.to === 'g:1-5b' && a.w.m.crew === 'al' && a.w.m.wv.ws[0].n > 0, `面 1-5 監房：${a.seen}、${(a.f / 60).toFixed(0)} 秒、次は基地の通路`);
  ok(b.seen === 'hall ride' && GM.after({ ...b.w, over: { ...b.w.over, t: 999 } })?.to === 'g:1-5c' && b.w.m.mech === 'g' && !b.w.m.crew && b.men > 0 && b.lead < 60 && b.tilt < 1, `面 1-5 基地：${b.seen}、${(b.f / 60).toFixed(0)} 秒、機体に乗って出る。出た歩兵 ${b.men}、ブレンダの居る所のずれの最大 ${b.lead.toFixed(0)} px、人の傾きの最大 ${b.tilt.toFixed(2)}`); }
// 面 1-5c：外壁を右へ進み、輸送機の扉に触れると終わる。仲間は、足場を 1 段ずつ跳んで登る。傷を受けない機体で通す
if (GM.STAGES['g:1-5c'].has) { const w = play('g:1-5c', { mech: 'g', ghost: 1 }), s = w.st, seen = [], met = new Set(); let f = 0, held = false, still = 0, was = 0, hop = 0, shells = 0;
  for (; f < 9000 && !w.over; f++) { const x = s.mx(w.m.x); if (seen[seen.length - 1] !== s.ph) seen.push(s.ph); for (const q of w.enemies) if (!q.ally) met.add(q.type); if (w.shots.some(q => q.art === 'ghshell' || q.art === 'ghnade')) shells++;
    const mx = s.ph === 'climb' ? 1 : Math.abs(2524 - x) > 6 ? Math.sign(2524 - x) : 0; if (f % 15 === 0) { still = Math.abs(x - was) < 2 ? still + 1 : 0; was = x; } if (still > 2 && !hop) { hop = 60; still = 0; } if (hop) hop--; const jump = hop > 15;
    const e = w.enemies.filter(q => !q.ally && q.hp > 0).sort((a, b) => Math.abs(a.x - w.m.x) - Math.abs(b.x - w.m.x))[0]; frame(w, { mx, jump, jumpPressed: jump && !held, aimX: e ? e.x : w.m.x + 9, aimY: e ? e.y + (e.cy || 0) : w.m.y, fire: !!e && Math.abs(e.x - w.m.x) < 28 }); held = jump; }
  ok(seen.join(' ') === 'climb ship board' && s.clear && ['ghgun', 'ghbig', 'ghhop', 'ghcrate'].every(q => met.has(q)) && shells > 60 && s.mx(s.bren.x) > 900, `面 1-5c：${seen.join(' → ')}、${(f / 60).toFixed(0)} 秒、出た物 ${[...met].join(' ')}、ブレンダは横 ${s.mx(s.bren.x).toFixed(0)}`); }
// 盾：盾の機体と奇襲の機体は、構えている 50 f の間だけ、前からの弾を傷なしで止める。下ろしている間の弾は効く
if (GM.STAGES['g:1-3'].has) { const w = play('g:1-3', { mech: 'g4' }), m = w.m, long = [], got = [0, 0]; let up = 0, e = null;
  for (let f = 0; f < 16000 && long.length < 8; f++) { m.hp = m.hpMax = 1e9; e = w.enemies.find(q => q.type === 'ghshd' && q.w); if (e) e.hp = e.was = 1e6; const old = up;
    if (e && !up && e.br.duck) { put(w, e.x + e.w.m.facing * 5, w.m.y + S.footAt(e.w.m) - S.footAt(m)); m.vx = m.vy = 0; }
    frame(w, { mx: e ? 0 : f % 3000 < 1500 ? 1 : 0, aimX: e ? e.x : m.x + 9, aimY: e ? e.w.m.y + 1.5 : m.y, fire: !!e });
    if (!e || !e.w) continue; up = e.w.m.guardUp ? up + 1 : 0; if (old && !up) long.push(old); if (e.hp < 1e6) got[up > 6 ? 1 : 0]++; }
  ok(long.length === 8 && long.every(n => Math.abs(n - 50) < 2) && got[0] > 20 && !got[1], `盾：構える長さ ${long.join('・')} f、当たって傷になった弾　下ろしている間 ${got[0]}、構えている間 ${got[1]}`); }
// レーザーと段の差：線は最初の敵で止まり、構えた盾には 1/4 だけ効く。自分の段より強い段の敵には、差 1 で 1/2、2 からは 1/4
{ const box = (w, d, rank) => ({ ext: 1, type: 'box', rank, hp: 1e6, hp0: 1e6, hb: S.pxBoxes([-7, 14, -14, 28], S.gameUnits('g').px), tb: [], x: w.m.x + d * w.m.facing, y: w.m.y, vx: 0, vy: 0, t: 0 });
  const took = (id, ranks) => { const w = start('g', id); S.setGame(w, 'g'); const es = ranks.map((r, i) => box(w, 8 + 6 * i, r)); w.enemies = es; let most = es.map(() => 0); for (let f = 0; f < 60; f++) { const was = es.map(e => e.hp); GM.tick(w, { mx: 0, aimX: w.m.x + 50 * w.m.facing, aimY: w.m.y, fire: true }); es.forEach((e, i) => { most[i] = Math.max(most[i], was[i] - e.hp); }); } return most.map(n => +n.toFixed(2)); };
  const lz = took('lg1', [0, 0]), cut = [0, 1, 2, 3].map(r => took('vg1', [r])[0]), same = took('vg3', [2])[0];
  ok(lz[0] === 14 && lz[1] === 0 && cut.join() === '16,8,4,4' && same === 64, `レーザーの傷：手前 ${lz[0]}、奥 ${lz[1]}。段 1 のバルカンの傷：敵の段 0〜3 で ${cut.join('・')}、段 3 のバルカンで段 2 の敵に ${same}`); }
if (GM.STAGES['g:1-3'].has) { const w = play('g:1-3', { mech: 'g4', gear: { g: ['lg1'] } }), m = w.m, got = new Set(); let up = 0;
  for (let f = 0; f < 16000 && got.size < 2; f++) { m.hp = m.hpMax = 1e9; const e = w.enemies.find(q => q.type === 'ghshd' && q.w); if (e) e.hp = e.was = 1e6; m.wv.ws[0].n = 70;
    if (e && !up && e.br.duck) { put(w, e.x + e.w.m.facing * 5, w.m.y + S.footAt(e.w.m) - S.footAt(m)); m.vx = m.vy = 0; }
    frame(w, { mx: e ? 0 : f % 3000 < 1500 ? 1 : 0, aimX: e ? e.x : m.x + 9, aimY: e ? e.w.m.y + 1.5 : m.y, fire: !!e }); if (!e || !e.w) continue; up = e.w.m.guardUp; if (e.hp < 1e6) got.add(+(1e6 - e.hp).toFixed(2)); }
  ok([...got].sort((a, b) => a - b).join() === '3.5,14', `レーザーが盾の機体に与える傷：${[...got].join('・')}（体に 14、構えた盾に 3.5）`); }
// 乗り降り：止まって降りると機体は立ったまま残り、離れてから触れると乗り直す。人の耐久と機体の耐久は別
for (const [id, mech] of [['g:1-1', 'g'], ['g:1-1', 'v'], ['v:0', 'g']]) { const RD = require('../src/ride.js'), w = play(id, { mech }), aim = d => ({ mx: d, aimX: w.m.x + (d || 1) * 9, aimY: w.m.y }), run = (n, d) => { for (let i = 0; i < n; i++) frame(w, aim(d)); }; w.enemies = []; run(60, 0); const hull = w.m, full = w.m.hp; frame(w, { ...aim(0), ride: true }); GM.tick(w, aim(0));
  if (!RD.PILOT[w.game]) { ok(w.m === hull, `${id}：人の表の無い作品では降りない`); continue; }
  const man = w.m, e = w.enemies.find(q => q.hull); run(60, 0); const stay = w.m === man; man.hp -= 1; run(80, 1); const far = Math.abs(w.m.x - e.x), th = Math.abs(hull.th); run(200, -1);
  ok(man !== hull && man.crew && stay && far > 2 && th < 0.1 && w.m === hull && hull.rider === man && Math.abs(hull.hp - full) < 1, `${id}（${mech}）：降りて ${far.toFixed(1)} m 離れ、戻って触れると乗る。機体の傾き ${th.toFixed(2)}`); }
// 自機がやられた時：体が消えて爆発が続き、画面が消えてからやり直しになる。撃つ・跳ぶ・当たる音は、別の作品の面でもガンハザードの音
if (GM.STAGES['g:1-1'].has) { const w = play('g:1-1', { gear: { g: ['vg1'] } }), boom = []; for (let f = 0; f < 60; f++) frame(w, {}); w.m.hp = 0; for (let f = 0; f < 205; f++) { frame(w, {}); boom.push(...w.m.ev.filter(e => e[0] === 'boom')); w.m.ev.length = 0; }
  ok(w.over && w.over.why && w.m.gone && boom.length >= 5 && GM.dimOf(w) > 200, `やられた時：爆発 ${boom.length}、画面の暗さ ${GM.dimOf(w).toFixed(0)}、理由 ${w.over && w.over.why}`); }
// 特殊武器：原作で段 1 を右へ撃ち、出てからの f ごとに進んだ px（romtools/scratch/verify/ghspecial.py と同じ始め方で、毎 f 測った）と比べる。グレネードは重力がちがうので、同じ横の距離での落ち方を見る
{ const PX = S.gameUnits('g').px, SUB = Object.keys(S.GHWPN).filter(k => S.GHWPN[k].sub), hold = (id, foes = []) => { const w = play('t:flat', { enter: false, mech: 'g', gear: { g: ['vg1', id] } }), m = w.m; w.enemies.length = 0; for (let i = 0; i < 60; i++) step(w, {}); m.wv.cur = m.wv.use = 1; w.enemies.push(...foes.map(q => q(m))); return w; };
  const go = (w, n, fire, look) => { const m = w.m; let q = null, at = null; for (let f = 0; f < n; f++) { frame(w, { mx: 0, aimX: m.x + 5e3 * m.facing, aimY: m.y, fire: fire(f) }); if (!q && w.shots.length) { q = w.shots.slice(); at = [q[0].x, q[0].y]; } if (q && look) look(f, q.map(b => [(b.x - at[0]) / PX * m.facing, (b.y - at[1]) / PX]), w); } return q; };
  const REAL = { ho: [[19, 32], [29, 73], [35, 102]], po: [[19, 18], [29, 35], [35, 55]], bz: [[19, 38], [29, 94]] }, far = {};
  for (const k in REAL) { const got = {}; go(hold(k + '1'), 40, f => f === 0, (f, p) => { got[f] = p[0][0]; }); far[k] = REAL[k].map(([f, x]) => [got[f], x]); }
  ok(Object.values(far).flat().every(([a, b]) => Math.abs(a - b) < 6), '特殊武器の進んだ px（開発版・原作）：' + Object.entries(far).map(([k, v]) => S.GHWPN[k].name + ' ' + v.map(q => q[0].toFixed(0) + '・' + q[1]).join('、')).join('　'));
  const drop = []; go(hold('gr1'), 60, f => f === 0, (f, p) => { if (p[0][0] <= 76) drop[0] = p[0]; }); ok(Math.abs(drop[0][1] + 17) < 4, `グレネード：横へ ${drop[0][0].toFixed(0)} px 進む間に ${(-drop[0][1]).toFixed(0)} px 落ちる（原作は 75 px で 17 px）`);
  const left = SUB.map(k => { const w = hold(k + '1'), a = w.m.wv.ws[1], n = a.n; go(w, n * S.GHWPN[k].cd[0] + 100, () => true); const dry = a.n; go(w, 300, () => false); return [n, dry, a.n]; });
  ok(left.every(([, d, n]) => d === 0 && n === 0), '特殊武器は撃ち切ると戻らない（弾の数 ' + left.map(q => q[0]).join('・') + '）');
  const foe = (x, y) => m => ({ type: 'ghx', ext: 1, hp: 1e9, hp0: 1e9, tb: [], hb: S.pxBoxes([-7, 14, -14, 28], PX), x: m.x + x * PX * m.facing, y: m.y + y * PX, vx: 0, vy: 0, t: 0 });
  const aimed = [1, 5].map(n => { const w = hold('ho' + n, [foe(110, 60)]), e = w.enemies[0]; go(w, 90, f => f === 0); return e.hp < 1e9; }), three = [1, 3, 5].map(n => { const w = hold('bz' + n, [60, 90, 120, 150].map(x => foe(x, 0))), all = w.enemies.slice(); go(w, 60, f => f === 0); return all.filter(e => e.hp < 1e9).length; });
  ok(aimed.every(Boolean), 'ホーミングは、右上へ 110・60 px の相手に当たる（段 1・5）'); ok(three.join() === '1,2,3', 'バズーカが貫く数（段 1・3・5）：' + three.join('・'));
  const w = play('t:flat', { mech: 'g', gear: { g: ['vg1', ''] } }); ok(w.m.wv.slots.length === 1 && GM.gearOk('g', ['vg1', '']) && GM.gearOk('g', ['lg5', 'bz3']) && !GM.gearOk('g', ['bz3', 'vg1']), '特殊武器は無しでも出られ、主武器の枠には入らない'); }
{ const heard = new Set(); for (const id of ['vg1', 'sg1', 'lg1', 'ng1']) { const w = start('g', id), m = w.m; for (let k = 0; k < 800; k++) { GM.tick(w, { mx: 0, aimX: m.x + 50 * m.facing, aimY: m.y, fire: k < 480 }); for (const e of m.ev) if (e[0] === 'se') heard.add(e[1]); for (const n of S.humsOf(w)) heard.add(n); } }
  const want = ['g:19', 'g:1b', 'g:1d', 'g:1f', 'g:25', 'g:2c', 'g:97'], miss = want.filter(k => !heard.has(k)); ok(!miss.length, '武器の音 ' + [...heard].sort().join(' ') + (miss.length ? '、鳴らない音 ' + miss.join(' ') : '')); }
process.exitCode = bad ? 1 : 0;
