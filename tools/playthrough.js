// 通しの確認（設計の見直し 105）：全部の面を、自動の操縦で始めから動かし、終わり（次の面・クリア・失敗）まで進めるかを表にする。
//  node tools/playthrough.js [面,面,…（既定は全部）] [上限の f（既定 18000 ＝ 5 分）] [all]
//  世界の作り方・1 フレーム・面の結果は、画面と同じ道（tests/world.js の play・frame と GM.after）だけを使い、面の番号や種類の名前では分けない。
//  操縦（どの面も同じ）：機体の体が入るますを自機からたどり、まだ行っていない所のうち、近くて「目ざす向き」にある所へ向かう。着けない所は一度あきらめて別へ。近い敵をねらって撃ち続ける。
//  目ざす向きは右・左・下・上の順に試し、先へ進めた所で止める（表の「向き」）。
//  右へ進むだけでは終わらない面は、表 GOAL に「目的の並び」を持つ（表の「向き」は 目的）。1 段は、行く所（地図の px）か、倒す敵か、待つ所を返す。道は地図の全部のますからさがす。
//   上限で止まった時の「道のり」の #番号 は、その時の目的の番号。長い面は上限を 36000 f にする。目的のある面では、レイノス2 は装甲の厚い敵を倒せる武器 GEAR、ヴァルケンの場面 4 からは VULCAN のレベル 3 を使う。
//  耐久は毎 f、満タンの 1000 倍にする（腕前ではなく、面が先へ進むかを見る。1 f に大きな弾が 2 つ当たっても倒れない）。だから「やられた」は、画面の端など、傷と別の決まりのときだけ出る。
//  弾の残りも毎 f、始めの数に戻す（同じ理由。撃ち切ったあとの戦い方は見ない）。
//  環境変数 MECH に機体の名前（MECHS の行。v・l・l2 など）を渡すと、どの面もその機体で遊ぶ（画面の「自機」と同じ。無ければ面の作品の自機）。
//  全部の面は sh tools/play_all.sh（並行。着かない面は 12 通りまで試すので、4 CPU で 5〜15 分）。着けなかった面だけを最後に並べる。
//  表の「回」：耐久を満たさなかったら倒れていた回数（受けた傷の合計 ÷ 耐久）。上限で止まった面は、壊れているとは限らない（操縦が下手なだけのことがある）。そこを人が見る。
const S = require('../src/sim.js'), { LANE_WAIT } = require('../src/stage3.js'), { play, frame, GM } = require('../tests/world.js'), C = 2, RAD = 45, LIM = +(process.argv[3] || 18000);
const free = (x, y, P, wide = 0.9) => { for (const dx of [-P.box[2] * wide, 0, P.box[2] * wide]) for (let h = -P.hStand + P.hip[1] + 0.8; h <= P.head; h += 1.2) if (S.solidAt(x + dx, y + h)) return false; return true; };
// 面の目的の表：操縦だけでは分からない、行く所と倒す物を順に書く（地図の px）。段の中身は w を受け、向かう所 [横, 縦]（欄 aim があれば、そこからねらう敵）・倒す物（敵）・null（その場で待つ）を返し、済んだら true を返す。
//  go：そこまで行く、kill：その敵がいる間は寄って倒す（1 度見て、いなくなったら済み）、wait：条件が立つまで at にいる
const mid = e => { const b = S.enBox(e), at = (u, v) => [e.x + b[0] + (b[2] - b[0]) * u, e.y + b[1] + (b[3] - b[1]) * v], c = at(0.5, 0.5); if (e.inWall || !S.solidAt(...c)) return c;   // 撃たれる箱の真ん中。そこが地形の中なら（壁に半分うまった敵）、箱の中で真ん中にいちばん近い、地形の外の点
  let q = c, d = 1e9; for (let i = 1; i < 8; i++) for (let j = 1; j < 8; j++) { const p = at(i / 8, j / 8), r = Math.hypot(p[0] - c[0], p[1] - c[1]); if (r < d && !S.solidAt(...p)) { d = r; q = p; } } return q; };
const near = (w, x, y, r = 24) => Math.hypot(w.st.mx(w.m.x) - x, w.st.my(w.m.y) - y) < r, foes = w => w.st.act ? w.enemies.concat(w.st.act) : w.enemies, live = e => e.hp > 0 && !e.ally && !e.hard && !S.isThru(e) && !e.child && isFinite(e.x);
const later = new Map(), miss = new Map(), next = (w, is = () => true) => foes(w).filter(e => live(e) && is(e, w) && !(miss.get(e) > 4)).sort((a, b) => (later.get(a) > later.now) - (later.get(b) > later.now) || Math.hypot(a.x - w.m.x, a.y - w.m.y) - Math.hypot(b.x - w.m.x, b.y - w.m.y))[0];   // いちばん近い、（is に当たる）倒せる敵。近くで 5 回撃っても減らない物（岩の中に出て動けない機体など）は外す
const grav = w => w.fly ? 0 : S.getG();   // 噴射で飛ぶ間（w.fly。場面 17）は、無重力の面と同じ操縦
const go = (x, y, r) => w => near(w, x, y, r) || [x, y], wait = (at, f) => w => !!f(w.st, w) || at(w.st, w), kill = (is, to) => { let met = 0; return w => { const e = next(w, is); if (e) met = 1; return e || (met ? true : to || null); }; };
const type = t => e => e.type === t || e.kind === t || e.h === t;
const GEAR = { l2: Object.assign(S.l2Start(), ['MGX-1000', 'ASR-19C', 'SG-V6S']), ...(process.env.GEAR_L && { l: process.env.GEAR_L.split(',').map(Number) }) };   // 目的のある面のレイノス2 の装備：強い物を選んで来たとする（始めの MG-120 は、装甲の厚い敵に 1 発 0〜1 しか入らない）。レイノスは、環境変数 GEAR_L に枠の並び（例 1,15,16,16,16,16）を渡すと、その装備で動かす（設計の見直し 125）
const ahead = back => { const seen = new WeakSet(); return (e, w) => { const d = e.x - w.m.x, r = seen.has(e), on = d > (r ? -back : 0) && d < (r ? 80 : 60); seen[on ? 'add' : 'delete'](e); return on; }; };   // 前の 60 m の敵だけを追う。追い始めた敵は、前は 80 m、後ろは back m まで追う（境目で行き先が入れかわり続けないように）
const GOAL = {
  'v:0': () => [kill(type('boss1'), [5400, 540])],
  'v:1': () => [wait((s, w) => [s.camL + 300, 112, 224], s => s.phase === 2), kill(type('boss'), [11900, 200])],
  'v:2': () => [go(1150, 250), go(1160, 470), go(200, 600), go(190, 870), go(1200, 870), go(1330, 870), go(1460, 870), go(1560, 870), go(1660, 870), kill(type('door')), go(1800, 840)],
  'v:3': () => { const by = L => L.map(q => go(...q, 40)), hide = (x, y, X, Y, r = 40, up = 0) => { let go1 = 0; return [w => { const s = w.st, px = s.mx(w.m.x); if (go1) go1++; if (go1 && (near(w, X, Y, 40) || s.my(w.m.y) > Y)) return true; if (go1 && (px - x) * Math.sign(X - x) < -80) go1 = 0; if ((near(w, x, y, r) || Math.abs(px - x) < 2 * r && s.my(w.m.y) > y) && (s.lane.ms ? s.mx(s.lane.ms.x) + 200 < px : s.lane.t > LANE_WAIT - 10) && w.m.dbg.sup && Math.abs(S.wrap(w.m.th)) < 0.3) go1 = 1; return go1 ? Object.assign([X, Y], { halt: 1, rush: (X - px) * Math.sign(X - x) > 195 && up }) : Object.assign([x, y], { halt: 1, duck: near(w, x, y, 100) && s.my(w.m.y) > y - 30 }); }]; };   // hide：通路のミサイルを、床のくぼみでしゃがんでやり過ごす（立ったままだと頭に当たる）、尾（中心から 176 px）が過ぎたらすぐ (X, Y) へ走る。押し戻されたら、くぼみからやり直す。くぼみの下まで落ちていたら、そこから走る。up：始めに噴き続ける f（深いくぼみから、跳ぶだけで出ると次のミサイルまでに着けない）
    return [go(1500, 128, 40), kill(type('laun'), [1660, 130]), ...by([[1640, 330], [1320, 690], [1010, 900], [560, 900], [64, 950], [110, 1150]]), ...hide(75, 1170, 590, 1335), ...hide(664, 1320, 1075, 1345, 24, 100), w => w.st.my(w.m.y) > 1400 || [1130, 1440]   /* 縦穴は右へ 45 度に下りるので、真下でなく穴の底の側をねらう */, w => w.st.my(w.m.y) > 1525 && w.st.mx(w.m.x) < 420 || Object.assign([290, 1540], { halt: 1 }), w => w.st.my(w.m.y) > 1680 || Object.assign([330, 1600], { slide: 1 }),   /* 2 段目は左へ進む通路で、ミサイルに押される向きも同じ */ 
      w => w.st.my(w.m.y) > 1900 || Object.assign([296, 1716], { halt: 1, aim: w.enemies.filter(e => live(e) && e.type === 'plat' && e.y < w.m.y).sort((a, b) => b.y - a.y)[0] }),   /* 3 段目：幅 48 px の穴をふさぐ、壊せる足場 2 枚を上から撃って落ちる */ w => w.st.my(w.m.y) > 2560 || (w.st.my(w.m.y) < 2100 ? [240, 2128] : [230, 2600]), go(2030, 2850, 40)]; },
  'v:5': (deck = (w, dy) => { const d = w.st.deck.box, s = w.st; return [Math.min(s.mx((d[0] + d[1]) / 2), s.camL + 200), s.my(d[2]) + dy]; }) => [wait(s => [512, 100], s => s.deck && s.deck.stop), w => { const q = deck(w, -50); return near(w, ...q) || q; }, w => deck(w, 10)],   // 甲板の上へ回ってから降りる
  'v:7': () => [kill(e => e.k7 === 0x30, [5512, 200]), go(7900, 580)],
  'v:17': () => [wait(() => [150, 1430], (s, w) => w.fly), 'gun', 'lock', 'core'].map(k => typeof k === 'string' ? w => { const e = w.st[k]; return e.hp <= 0 || e; } : k),
  'v:10': () => [go(345, 108, 40), wait(s => s.worm && s.worm.hp > 0 ? s.worm : s.f % 1200 < 600 ? [488, 180] : [600, 200], s => s.wormDead), go(392, 300, 30), go(3960, 385, 40), go(4060, 385, 40), go(4400, 290)],
  'v:11': () => [kill(type('v11gun')), kill(type('v11boss'))],
  'l:1': () => [kill(type('lyship'), [3400, 380])],
  'l:2': () => [wait(() => [4780, 600], s => s.land && s.land.door === 2), wait(s => [s.mx(s.land.x) - 60, s.my(s.land.y) - 20], () => false)],
  'l:3': () => [wait(() => [400, 484], s => s.f >= 14100), wait(s => { const h = s.ships.find(e => e.hp > 0); return [s.mx(h.x) + 93, s.my(h.y) - 2]; }, () => false)],
  'l:6b': () => [wait(() => [4240, 420], s => s.open), go(4176, 500)],
  'l:4b': () => [go(2300, 560, 60), go(2412, 700, 8)],
  'l:8c': () => [kill(type('lyrival'), [1380, 1400]), kill(type('barrier'), [2300, 1379]), kill(type('final'), [2380, 1379])],
  'l2:1': () => [go(7000, 500, 60), kill(e => e.hp0 >= 5000 * 0.9), go(7500, 500)],
  'l2:2': () => [kill(type('gate'), [2264, 1300]), go(4100, 400, 60), wait(() => [5500, 400], () => false)],
  'l2:4': (is = ahead(0)) => [wait((s, w) => { const big = s.cars && s.cars.find(c => c.role === 'big'); if (big) big.hp = 600;   /* 守る物も倒れない（自機の耐久と同じ理由）。通りすぎた敵を追うと、車が先に着いてしまう */ return next(w, e => s.mx(w.m.x) > 15000 || is(e, w)) || [15300, 380]; }, () => false)],
  'l2:5': () => [wait((s, w) => next(w) || [9500, 360], s => s.tk >= 4), wait((s, w) => next(w) || [1650, 360], () => false)],
  'l2:6': (is = ahead(20)) => [go(4900, 860, 60), wait((s, w) => next(w) || [5000, 860], s => s.seq[0].i >= 2), wait((s, w) => next(w, is) || [11000, 1400], s => s.seq[0].i >= 9), wait((s, w) => next(w, e => e.h !== 'r22') || (s.tk < 3 && s.seq[0].i < 14 ? [13800, 2560] : [15300, 2540]), () => false)],   // 左の要塞を抜けると、道は斜めの穴を下へ折れ、底の広間で人型 R21 と会う
  'l2:7': () => [wait(s => Object.assign([s.mx(s.qz.x) + 90, s.my(s.qz.y) + 8], { aim: live(s.qzp[4]) ? s.qzp[4] : s.qz }), () => false)],   // QZ は小さい芯にだけ傷が入り、左・上・下は体が、右は部品 104 がふさぐ（検証 535.2）：右へ回って、部品、芯の順に撃つ
  'l:7b': () => [go(200, 304, 24), go(600, 304, 40), kill(type('lyboss'), [560, 384])],   // 艦の噴射を上に避けてから近づく
  'l:4c': () => [kill(type('lyboss'), [256, 3560])],
  'l:5': () => [wait(s => [s.mx(s.wait.x), s.my(s.wait.y + s.wait.cy)], s => s.met)],
  'l:6c': () => [go(2050, 1100, 60), kill(type('lymech'))],
};
const clear = (x, y, X, Y) => ![1, 2, 3, 4, 5, 6, 7].some(k => S.solidAt(x + (X - x) * k / 8, y + (Y - y) * k / 8));   // 間に地形が無いか
const roomy = (x, y, X, Y, P) => { const n = Math.ceil(Math.hypot(X - x, Y - y) / C); for (let k = 1; k <= n; k++) if (!free(x + (X - x) * k / n, y + (Y - y) * k / n, P)) return false; return true; };   // まっすぐ動いて、体がどこにも当たらないか
const WAY = { 右: [1, 0], 左: [-1, 0], 下: [0, -1], 上: [0, 1] };
function pilot(w, H, steps) { const m = w.m, K = steps && { n: 0, foe: null, at: null }, seen = new Map(), bad = new Map(), key = (i, j) => i + ',' + j, ix = v => Math.round(v / C); let path = null, since = 0, tgt = null, f = 0, dirX = H[0] || 1, tJ = 0;
  const plan = () => { const occ = new Map(), P = m.P, ok = (i, j) => { const k = key(i, j); let v = occ.get(k); if (v === undefined) occ.set(k, v = free(i * C, j * C, P)); return v; };
    const r = w.range || GM.range && GM.range(w), i0 = ix(m.x), j0 = ix(m.y), R = Math.round(RAD / C), prev = new Map([[key(i0, j0), null]]), q = [[]]; q[0].push([i0, j0]); let best = null, bs = 1e9;
    for (let c = 0; c < q.length; c++) for (const [i, j] of q[c] || []) { const k = key(i, j), s = seen.get(k) || 0; if (!s && !(bad.get(k) > f) && (i !== i0 || j !== j0)) { const v = c - 2.5 * ((i - i0) * H[0] + (j - j0) * H[1]); if (v < bs) { bs = v; best = [i, j]; } }
      for (const [di, dj, cost] of [[dirX, 0, 1], [-dirX, 0, 2], [0, -1, 2], [0, 1, 3]]) { const a = i + di, b = j + dj, kk = key(a, b); if (Math.abs(a - i0) > R || Math.abs(b - j0) > R || prev.has(kk) || !ok(a, b)) continue; prev.set(kk, [i, j]); (q[c + cost] = q[c + cost] || []).push([a, b]); } }
    path = null; tgt = best; since = f; if (best) { path = []; for (let p = best; p; p = prev.get(key(p[0], p[1]))) path.unshift(p); } else { seen.clear(); bad.clear(); dirX = -dirX; } };
  // 地図・探索範囲・機体の形が同じ間は通れる幅と床の高さを使い回す。動く地形は毎回調べる。
  let grid;
  const terrain = (s, P, i, j, w, h) => {
    const key = [s.stat, i, j, w, h, P.box[2], P.hStand, P.hip[1], P.head];
    const fixed = s.stat?.length && s.dyn?.length === 0;
    if (fixed && grid && key.every((v, k) => v === grid.key[k])) return grid;
    const map = { key, width: new Uint8Array(w * h), floor: new Uint8Array(w * h) };
    if (fixed) grid = map;
    return map;
  };
  // 目的のある面：行く所までの道を、地図の全部のますから取る。上り・壁ぎわ・（重さのある面で）足場の無い所・底の無い穴の上は高く、体の入らないますはうんと高くつく（20：壊せる物でふさがれた所。WALL：ほかに道が無い時だけ通る ＝ 壊す壁・開く戸。そこで止まって撃つ）
  const WALL = 200, far = at => { const s = w.st, around = (u, v) => [Math.min(u, v) - 400, Math.max(u, v) + 400], B = s.cur && s.cur.length ? GM.range(w) || [0, s.W, 0, s.H] : [...around(s.mx(m.x), s.mx(at[0])), ...around(s.my(m.y), s.my(at[1]))],   /* 地形の無い空は果てが無いので、自機と行く所のまわりだけを見る */ [L0, R0, T0] = s.cur && s.cur.length ? [0, s.W, 0] : B, low = K.low ? s.Y(K.low) + 5 * C : B[3] != null ? s.Y(B[3]) + 5 * C : s.Y(Math.max(s.H, s.lim ? s.lim[3] : 0)),   /* 地図の下の端があれば、体が入る高さから */
      i0 = ix(s.X(L0)), j0 = ix(low) - 4, W = ix(s.X(R0)) - i0 + 1, Hh = ix(s.Y(T0)) - j0 + 8, n = W * Hh, cap = v => Math.max(0, v), at0 = (x, y) => Math.min(Hh - 1, cap(ix(y) - j0)) * W + Math.min(W - 1, cap(ix(x) - i0));
    const from = new Int32Array(n).fill(-1), dist = new Int32Array(n).fill(1e9), shut = new Uint8Array(n), q = [[]], P = m.P, G = grav(w), plug = foes(w).filter(e => live(e) && e.inWall).map(e => S.enBox(e).map((v, i) => v + (i % 2 ? e.y : e.x))), pit = s.Y(Math.max(s.H, s.lim ? s.lim[3] : 0)) + P.hStand / 2, land = (x, y) => { const g = S.groundAt(x, y); return g > y - P.hStand - 1.5 * C ? 2 : g > -1e8 ? 1 : 0; }, a = at0(m.x, m.y), to = at0(...at); dist[a] = 0; q[0].push(a);
    const cells = terrain(s, P, i0, j0, W, Hh);   // 0 は未調査。床の区分は 1 を足して保存する。
    for (let c = 0; c < q.length && dist[to] > c; c++) for (const p of q[c] || []) { if (dist[p] !== c) continue; const i = p % W, j = Math.floor(p / W);
      for (const [di, dj, cost] of [[1, 0, 1], [-1, 0, 1], [0, -1, 1], [0, 1, 2]]) { const x = i + di, y = j + dj, k = y * W + x; if (x < 0 || y < 0 || x >= W || y >= Hh || dist[k] <= c) continue; const X = (i0 + x) * C, Y = (j0 + y) * C;
        if (!shut[k]) {
          const width = cells.width[k] ||= free(X, Y, P, 1.8) ? 1 : free(X, Y, P) ? 2 : 3;
          shut[k] = width === 3 && plug.some(b => X > b[0] - 2 && X < b[2] + 2 && Y > b[1] - 3 && Y < b[3] + 3) ? 4 : width;
        }
        const floor = !G ? 0 : Y < pit ? WALL : [6, 2, 0][(cells.floor[k] ||= land(X, Y) + 1) - 1];
        const d = c + cost + [0, 0, 3, WALL, 20][shut[k]] + floor + (bad.get(k) > f ? WALL * 5 : 0);
        if (d < dist[k]) { dist[k] = d; from[k] = p; (q[d] = q[d] || []).push(k); } } }
    const out = []; out.wall = -1; for (let p = to; p >= 0; p = from[p]) { if (shut[p] === 3) out.wall = p; if (shut[p] > 2) out.shut = [i0 + p % W, j0 + Math.floor(p / W)]; out.unshift([i0 + p % W, j0 + Math.floor(p / W)]); } out.push([at[0] / C, at[1] / C]); return out; };
  // 今の段の行く所。1200 f 近づかなければ、道をふさぐ壁を 3600 f 避けて、別の道を取る
  const lead = () => { let g; while (K.n < steps.length && (g = steps[K.n](w)) === true) { K.n++; K.d = 1e9; } const was = K.foe; K.foe = null; if (K.n >= steps.length) return false; const s = w.st; if (g && !Array.isArray(g)) { K.foe = g; K.at = mid(g); if (g !== was) { K.hp = g.hp; K.hitT = f; K.reach = K.reach || 25; } else if (f - K.hitT > 300) { if (K.hp - g.hp < 0.03 * (g.hp0 || K.hp)) { K.reach = K.reach > 5 ? K.reach * 0.7 : 25; later.set(g, f + 1800); if (Math.hypot(K.at[0] - m.x, K.at[1] - m.y) < 40) miss.set(g, (miss.get(g) || 0) + 1); } K.hitT = f; K.hp = g.hp; } }   /* 5 秒撃ってほとんど減らなければ、もっと寄り（弾の届く長さ・画面の外・ほかの物の陰）、30 秒は別の敵を先にする */ else { K.at = g ? [s.X(g[0]), s.Y(g[1])] : null; K.low = g && g[2]; K.duck = g && g.duck; K.halt = g && g.halt; K.rush = g && g.rush; K.slide = g && g.slide; } K.aim = Array.isArray(g) && g.aim;   // 倒す敵 g の欄 aim は、敵の砲の向きなので読まない

    const dd = K.at ? Math.hypot(K.at[0] - m.x, K.at[1] - m.y) : 0; if (!(K.d <= dd + 1)) { K.d = dd; K.t = f; } if (f - K.t > 1200 && path) { if (path.wall >= 0) bad.set(path.wall, f + 3600); K.d = 1e9; K.t = f; }
    if (!K.at || K.foe && dd < K.reach && clear(m.x, m.y, ...K.at)) path = null; else if (!path || !path.at || f % 60 === 0 || Math.hypot(path.at[0] - K.at[0], path.at[1] - K.at[1]) > 2 * C) (path = far(K.at)).at = K.at; return true; };
  const drive = () => { f++; later.now = f; const i = ix(m.x), j = ix(m.y); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) seen.set(key(i + a, j + b), 1);
    if (K && lead()) {} else if (!tgt || seen.get(key(...tgt)) || f % 60 === 0 && f - since < 600) { const t0 = tgt, s0 = since; if (f % 20 === 0 || tgt && seen.get(key(...tgt))) { plan(); if (t0 && tgt && t0[0] === tgt[0] && t0[1] === tgt[1]) since = s0; } }
    if (!(K && K.at) && tgt && f - since > 480) { for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) bad.set(key(tgt[0] + a, tgt[1] + b), f + 3600); plan(); }
    const o = { mx: 0, my: 0, fire: true };
    if (path && path.length) { let k = 0, d = 1e9; path.forEach((p, n) => { const e = Math.hypot(p[0] * C - m.x, p[1] * C - m.y); if (e < d) { d = e; k = n; } }); const at = n => path[Math.min(path.length - 1, k + n)], open = !(w.st.cur && w.st.cur.length) && [20, 10, 5].find(n => roomy(m.x, m.y, at(n)[0] * C, at(n)[1] * C, m.P)), p = at(w.refVx ? 7 : open || 2)   /* 勝手に進む画面では、早めに曲がり始める。地図に地形の無い面では、まっすぐ行ける所まで遠くを見て速く飛ぶ */, air = K && !m.dbg.sup, ease = v => air ? v * 0.4 : 0, dx = p[0] * C - m.x - ease(m.vx - (w.refVx || 0)), dy = p[1] * C - m.y - (grav(w) ? 0 : ease(m.vy)); o.mx = Math.abs(dx) > 0.6 ? Math.sign(dx) : 0; o.my = Math.abs(dy) > 0.6 ? Math.sign(dy) : 0; if (o.mx) dirX = o.mx;
      const next = path.slice(k, k + 5), hop = K && grav(w) && m.vy < 1 && !m.dbg.sup && !(S.solidAt(m.x, m.y + m.P.head + 1) && S.groundAt(m.x, m.y) > m.y - 12) && !next.some(p => p[1] * C < m.y - 1.5) && !(S.groundAt(m.x + dirX * 3, m.y) > m.y - m.P.hStand - 2);   // hop：谷を渡る間は、落ちないように噴き続ける（浅い穴の上で頭が天井に着く所では、押し付けて止まるので噴かない）
      if (K && grav(w) && m.dbg.sup && path.length - k > 8 && path.slice(k, k + 8).every(p => Math.abs(p[1] * C - m.y) < 1.5 * C)) o.dash = f % 240 > 4;   // 平らな長い道はローラー
      const apex = K && grav(w) && m.vy > 0 ? m.vy * m.vy / (4 * grav(w)) : 0, yN = m.dbg.sup ? Math.max(m.y, S.groundAt(m.x, m.y) + m.P.hStand - m.P.hip[1]) : m.y,   /* 立った時の高さ（ローラーで腰を落としている間も、平らな道を上りと読まない） */
        up = hop || next.some(p => p[1] * C > yN + apex + 1.5) || !!apex && path.slice(k, k + 32).some(p => p[1] * C > yN + 2 * apex + 1.5), stuck = Math.abs(m.vx) < 1 && o.mx; if (K && grav(w)) { if (m.dbg.sup) { tJ = up || stuck && f % 120 < 60 ? tJ + 1 : 0; if (tJ === 6 && m.fuel < 0.95) tJ = 5; o.jump = tJ > 6; o.jumpPressed = tJ === 7; if (tJ > 60) tJ = 0; } else { o.jump = up; tJ = 0; } }   // 立っている間は 6 f 離してから跳び（燃料が満ちる）、空中では上りの間ずっと噴く
      else if (up || stuck && f % 120 < 60) { if (f > tJ) tJ = f + 100; o.jump = f < tJ - 10; o.jumpPressed = f === tJ - 100 || f === tJ - 99; } if (dy < -1.5 && (!o.mx || stuck && f % 120 >= 60)) { o.mx = 0; o.crouch = f % 60 > 10; if (f % 60 === 30) o.jumpPressed = o.jump = true; } }
    if (K && !grav(w)) { K.rub = (o.mx || o.my) && Math.hypot(m.vx - (w.refVx || 0), m.vy) < 0.3 ? (K.rub || 0) + 1 : Math.max(0, (K.rub || 0) - 1); if (K.rub > 60) { K.off = f + 40; K.offY = -(K.offY || 1); K.rub = 0; } if (f < K.off) { o.mx = -o.mx || -dirX; o.my = K.offY; } }   // 無重力で角に引っかかって 1 秒動かなければ、いったん離れる
    let q = null, b = 1e9; if (K && (K.foe || K.aim) && Math.hypot(K.at[0] - m.x, K.at[1] - m.y) < 40) q = K.foe || K.aim, b = 0; else for (const e of foes(w)) if (live(e)) { const d = Math.hypot(e.x - m.x, e.y - m.y); if (d < b) { b = d; q = e; } } if (q && b < 40) { [o.aimX, o.aimY] = mid(q); } else { o.aimX = m.x + dirX * 30; o.aimY = m.y; o.fire = !K; }   // 目的のある面では、的の無い時は撃たない（反動で空中を後ろへ流される）
    if (K && q && !clear(m.x, m.y, ...mid(q))) o.fire = false;
    if (K && !K.foe && path && path.shut && Math.hypot(path.shut[0] * C - m.x, path.shut[1] * C - m.y) < 25) { o.fire = true; o.aimX = path.shut[0] * C; o.aimY = path.shut[1] * C; }   // 道をふさぐ物を撃つ
    else if (K && !K.foe && path && f - K.t > 90 && f % 240 < 120 && !clear(m.x, m.y, ...path[Math.min(path.length - 1, 6)].map(v => v * C))) { const p = path[Math.min(path.length - 1, 6)]; o.aimX = p[0] * C + (p[0] * C - m.x) * 3; o.aimY = p[1] * C + (p[1] * C - m.y) * 3; o.fire = true; }   // 進めない間は、行く先の壁を撃つ（壊せる区画）
    if (K && o.mx && (m.vx - (w.refVx || 0)) * o.mx < -5) o.fire = false;   // 反動で、行く向きと逆へ流されている間は撃たない
    if (K && K.halt && m.dbg.sup && o.mx && o.mx * m.vx > 6 && Math.abs(K.at[0] - m.x) < m.vx * m.vx / 10) o.mx = 0, o.dash = o.jump = o.jumpPressed = false;   // 止まる所（くぼみ）は、手前から止まり始める
    if (K && K.halt && !K.duck && K.at && Math.abs(K.at[0] - m.x) < 12) { const dv = (K.at[0] - m.x) * 0.6 - m.vx; o.mx = Math.abs(dv) > 1 ? Math.sign(dv) : 0; o.dash = o.jump = o.jumpPressed = false; }   // 止まる所のそば：行き過ぎる速さなら逆へ入れる（幅のせまい穴を、またいで通り過ぎない）
    if (K && K.slide) { o.mx = K.slide; o.jump = o.jumpPressed = o.crouch = o.dash = o.fire = false; }   // 斜めの穴：下り坂の向きへ押しつづけて、すべり落ちる
    if (K && K.rush) { const n = K.rushN = (K.rushN || 0) + 1; o.mx = Math.sign(K.at[0] - m.x); o.jump = n > 4 && n < K.rush; o.jumpPressed = n === 5; o.dash = n >= K.rush && !!m.dbg.sup; o.crouch = o.fire = false; } else if (K) K.rushN = 0;   // 急ぐ所：跳んだまま rush f まで噴き続け、着いたらローラーで走りきる
    if (K && K.duck && !K.foe && m.dbg.sup && Math.abs(K.at[0] - m.x) < 15) { const dv = (K.at[0] - m.x) * 0.6 - m.vx, slip = Math.abs(dv) > 4; o.crouch = !slip; o.dash = o.jump = o.jumpPressed = false; if (slip) o.mx = Math.sign(dv); else if (Math.abs(K.at[0] - m.x) < 3) o.mx = 0; }   // やり過ごす所では、床にいる間しゃがむ（速すぎる間は、立って逆へ入れて止まる）
    if (K && K.duck && !K.foe) o.fire = false;   // 撃つ反動で、くぼみの外へ流されない
    // 無重力の熱管理機ではジャンプが加速になる。段差を探す入力で過熱させない。
    if (!grav(w) && m.P.fuelHot) o.jump = o.jumpPressed = false;
    return o; }; drive.n = () => K ? K.n : ''; return drive; }
function run(id, way, late = 0) { const w = play(id, { mech: process.env.MECH || 'auto', grade: +process.env.GRADE || 0, ...((GOAL[id] || process.env.GEAR_L) && { gear: GEAR }) }), T = GM.STAGES[id], K = GOAL[id], drive = pilot(w, WAY[way] || WAY.右, K && K()), full = w.m.hpMax * 1000; w.m.hp = full; if (w.m.wv && w.m.wv.lv && +id.slice(2) >= 4) w.m.wv.lv[0] = 3;   /* ヴァルケンの場面 4 からは、バルカンを育て切って来たとする（拾える P はそこまでに足りる） */ let f = 0, err = '', end = ''; const at = [];
  const A = w.m.wv || {}, res = Object.keys(A.ws || {}).map(k => [A.ws[k], A.ws[k].res ? 'res' : 'mag']), ammo = (A.n && A.n.length ? Array.from(A.n).map((v, i) => [A.n, i]) : res).concat('ms' in A ? [[A, 'ms']] : []).map(([o, k]) => [o, k, o[k]]);   // 弾の残り（レイノスは n、レイノス2 は予備 res か、予備の無い武器は mag、ヴァルケンは ms）
  const trace = process.env.PLAY_TRACE === id;
  try { for (; f < LIM; f++) { const m = w.m; frame(w, f < late ? {} : drive()); if (m.hp > 0) m.hp = full; for (const [o, k, v] of ammo) o[k] = v; if (!isFinite(m.x + m.y + m.th)) { end = '位置が数でない'; break; }
    if (f % 1800 === 0) {
      const point = w.st.mx ? Math.round(w.st.mx(m.x)) + ',' + Math.round(w.st.my(m.y)) + (drive.n ? '#' + drive.n() : '') : '';
      at.push(point);
      if (trace) console.error(id, way, '開始待ち', late, 'f、経過', f, 'f、位置と目的', point);
    }
    const r = GM.after(w); if (r) { end = r.to ? '次へ ' + r.to : r.end ? '終わり' : '失敗（' + w.over.why + '）'; break; } } } catch (e) { end = '例外'; err = String(e.stack).split('\n').slice(0, 3).join(' / '); }
  return [end && !/^失敗|^位置|^例外/.test(end), `| ${id} | ${way} | ${end || '上限'} | ${f} | ${(w.hurtSum / w.m.hpMax).toFixed(1)} | ${end ? '' : at.join(' ')} ${err} |`]; }
console.log('| 面 | 向き | 終わり方 | f | 回 | 止まった面の道のり（30 秒ごとの地図位置 px） |\n|---|---|---|---|---|---|');
const LATE = Array.from({ length: 12 }, (_, i) => i * 37 % 120);   // 目的のある面の始め方：何もしないで待つ f（拍子と乱数がずれる）。着くまで 12 通り試し、12 回とも着けない面だけを「着けない」とする。運で着けないことがあるので、版どうしは、3 つ目の引数 all（12 通りとも動かす）の着いた回数で比べる（検証 492.2）
const all = process.argv[4] === 'all', ids = process.argv[2] ? process.argv[2].split(',') : Object.keys(GM.STAGES).filter(n => GM.STAGES[n].game && GM.STAGES[n].has !== false && !GM.STAGES[n].test); for (const id of ids) { const out = []; let n = 0, won = 0; for (const [way, late] of GOAL[id] ? LATE.map(n => ['目的', n]) : Object.keys(WAY).map(k => [k, 0])) { const [ok, row] = run(id, way, late); n++; if (ok) won++; if (ok && !all) { out.length = 0; out.push(row); break; } out.push(row); } console.log(out.join('\n')); if (all || !won) console.log(`着いた回数 ${id}：${won}/${n}`); }   // 進めた向きがあればその行だけ、無ければ 4 つとも出す
