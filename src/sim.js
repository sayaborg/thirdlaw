'use strict';
// ASSAULT SUITS 最小プロトタイプ — 物理コア（描画なし）
// 単位: m, kg, s, rad。y は上向き、地面は y=0。角度は反時計回りが正。
const G0 = 9.8; // 地球の重力。脚の出力や推力はこれを基準にした絶対値
let G = 9.8;    // その面の重力
const B = { // 基準値（11 px = 1 m、1G で調整したもの）。setWorld で実寸と重力に合わせて換算する
  K: 0.15 * 11, // 長さの倍率：1 px = 15 cm

  M: 5240, I: 0,          // 胴体の質量と慣性（脚は質量なし）
  hip: [0, -9 / 11], sho: [0, 0.36], uArm: 0.9 / 1.65, gunUp: 0.3 / 1.65, fArm: 2.2, noz: [-0.25, -0.85], // 胴体座標（重心が原点、x は向きで反転）。上腕は原作の絵で肩から肘まで 6 px（0.90 m）、砲身の軸は肘より 2 px（0.30 m）上
  box: [-0.8, -0.9, 0.8, 1.0],
  ankle: 4.5 / 11, seg: 1.2, thigh: 9.18 / 11, shin: 10.12 / 11, legMax: 1.74, // 股関節〜足首の最大長
  toe: 9.5 / 11, heel: 5.5 / 11, stance: 0, rollLean: 0.9, rollLeanMax: 0.85, rollHalf: 0.62, rollShift: 0.55, runFlight: 0.12, runAt: 1.15, runDip: 0.1, runPush: 0.35, runSwing: 1.8, hMove: 1.8, vRun: 9.0,
  hStand: 2.0, hCrouch: 1.3, hRoll: 1.15, hMin: 0.95, hLift: 2.13, lAir: 2.128,
  kz: 180, cz: 24, kzRoll: 60, czRoll: 10,
  kp: 90, kd: 16,
  vWalk: 7.4, aWalk: 13, kv: 9,
  vDash: 32, aDrive: 12, pw: 2600, aBrake: 13, drag: 0.0028,
  tSwing: 0.2, stepThr: 0.3, kCap: 0.7, jPrep: 0.25 / 1.65, kAcc: 0.0, noBack: 0, hDip: 0.4, // ジャンプの溜めで腰を落とす深さ 0.25 m
  fLeg1: 6.0, fLeg2: 10.0, fJump: 8.5,  // 脚の出力上限（機体重量の倍数）
  thrust: 1.5, gimbal: 0.35, fuelT: 2.5, fuelRe: 1.5,
  rcs: 5,                             // 空中の姿勢用バーニア（角加速度の上限）
  jMG: 1400, jCN: 24000, jShell: 6000, // 力積 [N·s]
  gunM: 600, rcMax: 0.75, rcW: 20,     // 反動の受け：砲と前腕 600 kg が上腕の振りで後ろへ下がり、ばねと減衰（臨界減衰、固有角振動数 20 rad/s）で胴体へ力を伝える。行程の上限 0.75 m
  suV: 0.5 * 60 * 0.15, saV: 1.5 * 60 * 0.15, saTurn: 3.0, saCd: 140 / 60, // 敵メカ（種類 10）の歩き 0.5 px/フレーム。円盤：1.5 px/フレーム、140 フレームごとに撃つ（旋回の速さ 3 rad/秒は原作の軌道の半径 約30 px から逆算）
  walkPer: 24, wkV: 0.375 * 60 * 0.15, wkA: 0x1100 / 65536 * 3600 * 0.15, wkJumpT: 256 / 60, wkJumpH: 8.5, // 地上の敵メカ：歩き 0.375 px/フレーム、加速 0.066 px/フレーム²、256 フレームごとに跳ぶ（高さは原作の 57 px）
  dmgHit: 14,            // 被弾1回で減る耐久力（原作の実測）
  enCd: 208 / 60, enShot: 2.5 * 60 * 0.15, enTurn: 2 * Math.PI / 256 * 60, enRangeX: 38, enRangeY: 26, enHp: 72, dmgMG: 18, dmgCN: 40, dmgSmall: 6, // バルカンの威力 18、敵メカと円盤の弾の威力 6 は原作 // 砲台：撃つ間隔 208 フレーム、弾 2.5 px/フレーム、旋回 1/256 回転/フレーム、耐久力 72 は原作のプログラムから。自機の武器の威力と射程は仮
  cdMG: 7 / 60, vMG: 8 * 60 * 0.15, spMG: Math.atan2(0.78, 7.96), cdCN: 1.3, aimRate: 14, leanK: 0.035, leanMax: 0.4, leadMax: 1.4, airKp: 60, airKd: 13, boostLean: 0.45, // バルカンは原作：7 フレームに1発、8 px/フレーム、上・下・まっすぐの順に ±5.6° 散る
  bp: [-9 / 11, 3 / 11], st: [1 / 11, 5 / 11], // 背中と肩の噴射口の位置（重心から、px ÷ 11。背中 [-9,3] px、肩 [1,5] px は腕を下げた姿勢）。仮の値で、調整画面で決めた値に差し替える
  thBack: 77000, thSho: 40000, // 背中と肩の推力 [N]。仮の値
  bpArc: 135 * Math.PI / 180, stArc: 90 * Math.PI / 180, // 力を出せる向きの幅：背中は真前 ±135°、肩は上腕の向き ±90°
  spKp: 36, spKd: 10, spTq: 45000, spStopT: 0.1, spDriftA: 15, // 無重力の姿勢の戻し（ばね・減衰、回す力の上限 [N·m]。合計の力 0 のまま出せる範囲に収めてある）と、自動で止めるときの絞り（速さ ÷ この時間 の減速を求める）。spDriftA：横の流れを止めるときに、押す向きの加速をこの値 [m/s²] と見なして向きを傾ける（傾きは最大 45°）
  ice: [1e9, 1e9],
  mu: [1.5, 1.2], muIce: [0.12, 0.08], // [静止, 動]
};
const P = {};
// 機種ごとの数値の組。物理の計算はどの機体も同じ step() を使い、その間だけ P の中身を入れ替える
const PSETS = { player: null, suit: null, walker: null };
const cloneP = o => { const r = {}; for (const k in o) r[k] = Array.isArray(o[k]) ? o[k].slice() : o[k]; return r; };
function useP(src) { for (const k in src) P[k] = Array.isArray(src[k]) ? src[k].slice() : src[k]; }
// 人型の敵メカ（原作の種類 10）：脚の寸法は原作の絵から。股関節 → 膝 11.4 px、膝 → 足首 11.4 px、足首の高さ 11.5 px、股関節の高さ 19 px
function suitOverrides() { return { thigh: 2.132, shin: 1.5, ankle: 0.6, legMax: 3.55, lAir: 4.11, hip: [SUIT_HIPX, -1.95], hStand: 2.85, hMove: 2.65, hCrouch: 2.25, hRoll: 2.15, hMin: 1.85, hLift: P.hLift * 0.864,
  toe: 2.175, heel: 1.875, vWalk: 0.5 * 60 * 0.15, box: [-1.9, -2.1, 1.9, 1.9] }; }
// 盾持ち（種類 1A）：逆関節。寸法は調整画面で決めた関節から：股関節 (8.5,11.5)、膝 (2.5,20.5)、足首 (12.5,28)、足裏 31.5、かかと 4.5、つま先 31。重心→股関節 (-8.5,-18.5) px（原作の絵の配置）。跳ぶ高さを原作の 57 px（8.5 m）に合わせるため、脚の出力は機体重量の 9.5 倍
function walkerOverrides() { return { thigh: 1.622, shin: 1.875, ankle: 0.525, legMax: 3.45, lAir: 3.935, hip: [-1.275, -2.775], hStand: 3.0, hMove: 2.8, hCrouch: 2.4, hRoll: 2.3, hMin: 2.0, hLift: 3.6, fJump: 8.2, fLeg2: 9.5, fLeg1: 9.5,
  toe: 2.775, heel: 1.2, vWalk: 0.375 * 60 * 0.15, box: [-2.4, -2.4, 2.4, 2.4] }; }
let SUIT_HIPX = 0.3; // 逆関節。寸法は調整画面で決めた関節から：股関節 (16.5,6)、膝 (5.5,15)、足首 (13.5,21)、足裏 25、かかと 1、つま先 28
const LEN = ['rollHalf', 'stance', 'hMove', 'hip', 'sho', 'noz', 'box', 'ankle', 'seg', 'thigh', 'shin', 'legMax', 'toe', 'heel', 'hStand', 'hCrouch', 'hRoll', 'hMin', 'hLift', 'lAir', 'stepThr', 'leadMax', 'uArm', 'fArm', 'gunUp', 'jPrep', 'kAcc', 'hDip', 'bp', 'st'];
function setWorld(g) {
  G = g;
  const k = B.K, t = Math.sqrt(k), tg = Math.sqrt(k * G0 / g); // 長さ k 倍・重力 g での時間の倍率
  for (const key in B) P[key] = Array.isArray(B[key]) ? B[key].slice() : B[key];
  for (const key of LEN) P[key] = Array.isArray(B[key]) ? B[key].map(v => v * k) : B[key] * k;
  P.I = B.M * 0.64 * k * k;
  P.kz = B.kz / (tg * tg); P.cz = B.cz / tg; P.kzRoll = B.kzRoll / (tg * tg); P.czRoll = B.czRoll / tg;
  P.kp = B.kp / (tg * tg); P.kd = B.kd / tg; P.kv = B.kv / tg; P.kCap = B.kCap * tg; P.tSwing = B.tSwing * tg;
  P.vWalk = B.vWalk * k / tg; P.vRun = B.vRun * k / tg; P.aWalk = B.aWalk * g / G0; P.leanK = B.leanK * G0 / g;
  P.airKp = B.airKp / k; P.airKd = B.airKd / t; P.rcs = B.rcs / k; P.aimRate = B.aimRate / t;
  P.drag = B.drag / k; P.TG = tg; P.K = k;
  PSETS.player = cloneP(P); PSETS.suit = Object.assign(cloneP(P), suitOverrides()); PSETS.walker = Object.assign(cloneP(P), walkerOverrides());
}
setWorld(9.8);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const sgn = v => v < 0 ? -1 : 1;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// 地形：水平な上面を持つ箱の集まり [x0, x1, 上面y, 下面y]（m、y は上向き）
let SOLIDS = [[-1e6, 1e6, 0, -50]];
let ENEMIES = []; // 面に置く敵のひな形 [{x, y, hp, kind}]
function setEnemies(a) { ENEMIES = a; }
function setSolids(a) { SOLIDS = a; }
// 5番目の値が 1 の箱は「すり抜け足場」：上から乗れるが、下からは通り抜け、胴体は当たらない
let IGN = null; // いま降りようとしている足場の上面（その足場には乗らない）
function groundAt(x, yMax) { // x の位置で、yMax 以下にある一番高い上面
  let g = -1e9;
  for (const r of SOLIDS) if (x >= r[0] && x <= r[1]) { const t = topOf(r, x); if (t <= yMax && t > g && !(r[4] && IGN !== null && Math.abs(t - IGN) < 0.05)) g = t; }
  return g;
}
// 上面は傾いていてもよい（r[5], r[6] = 左端・右端の高さ。なければ水平）
function topOf(r, x) { return r[5] === undefined ? r[2] : r[5] + (r[6] - r[5]) * clamp((x - r[0]) / (r[1] - r[0]), 0, 1); }
function thinAt(x, y) { for (const r of SOLIDS) if (r[4] && x >= r[0] && x <= r[1] && Math.abs(topOf(r, x) - y) < 0.05) return true; return false; }
function solidAt(x, y) { for (const r of SOLIDS) if (!r[4] && x > r[0] && x < r[1] && y < topOf(r, x) && y > r[3]) return r; return null; }
function muAt(x) { return (x >= P.ice[0] && x <= P.ice[1]) ? P.muIce : P.mu; }

function newWorld() {
  return {
    t: 0,
    m: {
      x: 0, y: P.hStand - P.hip[1], vx: 0, vy: 0, th: 0, om: 0, facing: 1, aim: 0,
      feet: [{ x: -P.stance, y: 0, st: 'ST', t: 0, x0: 0 }, { x: P.stance, y: 0, st: 'ST', t: 0, x0: 0 }],
      jump: false, jumpT: 0, run: false, legPhi: 0, legOm: 0, ign: null, ignT: 0, acmd: 0, aAct: 0, landT: [0, 0], stDur: 0.27, vcmd: 0, downT: 0, getup: 0, gu: null, hp: 232, hpMax: 232, chips: 0, lv: 1, fuel: 1, cdMG: 0, cdCN: 0, rc: 0, rcv: 0, boost: false, gim: 0,
      dbg: { p: 0, pReq: 0, Fx: 0, Fy: 0, lo: 0, hi: 0, slip: false, cp: 0, sup: 2 },
      ev: [], // このステップで起きた出来事（描画・効果用）
    },
    shots: [], items: [],
    enemies: ENEMIES.map(e => Object.assign({ cd: 1 + (e.x * 7.3 % 2.6), hp0: e.hp }, e)),
    turret: { x: 90, hp: 30, cd: 2, on: true, dead: 0 },
  };
}

function frame(m) {
  const c = Math.cos(m.th), s = Math.sin(m.th), f = m.facing;
  const loc = p => [m.x + c * p[0] * f - s * p[1], m.y + s * p[0] * f + c * p[1]];
  const sho = loc(P.sho);
  // 肘は90°屈曲：上腕は照準に直角（下向き側）、前腕と砲は照準の向き
  const ca = Math.cos(m.aim), sa = Math.sin(m.aim);
  // 上腕：水平より上を狙うときは照準に直角（肘は90°のまま、肩で回す）。水平より下は真下のままで、肘を伸ばして前腕と砲を向ける（真下を撃つときは腕が一直線）
  // 反動で砲が後ろへ下がるぶん（m.rc）、肘が砲身の線に沿って後ろへ動く
  const up = sa >= 0, ux = up ? sa * f : 0, uy = up ? -ca * f : -1, rc = m.rc || 0;
  const elb = [sho[0] + P.uArm * ux - rc * ca, sho[1] + P.uArm * uy - rc * sa];
  return { c, s, loc, hip: loc(P.hip), sho, elb, gun: elb, muz: [elb[0] + ca * P.fArm - sa * f * P.gunUp, elb[1] + sa * P.fArm + ca * f * P.gunUp], noz: loc(P.noz) };
}

function impulse(m, px, py, jx, jy) {
  m.vx += jx / P.M; m.vy += jy / P.M;
  m.om += ((px - m.x) * jy - (py - m.y) * jx) / P.I;
}

function step(w, inp, dt) {
  const m = w.m; m.ev.length = 0; w.t += dt;
  // ── 起き上がり（ここだけは物理ではなく、決めた動きで立て直す）──
  if (m.getup > 0) {
    m.getup -= dt;
    const u = clamp(1 - m.getup / 1.4, 0, 1), k = u * u * (3 - 2 * u), q = m.gu;
    const gG = Math.max(groundAt(q.x, q.y + 2), -1e3);
    m.th = q.th * (1 - k); m.y = q.y + (gG + P.hStand - P.hip[1] - q.y) * k; m.x = q.x;
    m.vx = m.vy = m.om = 0; m.vcmd = 0; m.boost = false; m.dbg.sup = 2; m.dbg.Fy = 0; m.dbg.slip = false; m.dbg.cp = m.x;
    m.feet.forEach((f, i) => { f.x = m.x + (i ? 1 : -1) * P.stance; f.y = Math.max(groundAt(f.x, m.y), gG); f.st = 'ST'; });
    stepShots(w, frame(m), dt);
    return;
  }
  const tilt = Math.abs(wrap(m.th));
  if (tilt > 1.25) { m.jump = false; for (const f of m.feet) f.st = 'AIR'; } // 股関節の可動範囲を超えた → 脚は支えられない
  // ── 向きと照準 ──
  if (inp.aimX != null) {
    m.facing = inp.aimX >= m.x ? 1 : -1;
    const g0 = frame(m).sho, ddx = inp.aimX - g0[0], ddy = inp.aimY - g0[1];
    // 前腕の線（肩から上腕の長さだけずれている）が照準点を通る角度
    // 砲身の線は肩を通らない（肘ぶん下、砲身の軸ぶん上にずれる）ので、そのぶん向きを補正する
    let want = Math.atan2(ddy, ddx) + m.facing * Math.asin(clamp((P.uArm - P.gunUp) / Math.max(0.01, Math.hypot(ddx, ddy)), -1, 1));
    if (Math.sin(want) < 0) { // 水平より下：上腕は真下のまま、肘を伸ばして狙う。肘（肩の真下）から的への向き
      const ex = ddx, ey = ddy + P.uArm, L = Math.max(0.01, Math.hypot(ex, ey));
      const w2 = Math.atan2(ey, ex) - m.facing * Math.asin(clamp(P.gunUp / L, -1, 1));
      if (Math.sin(w2) < 0) want = w2; else want = m.facing > 0 ? 0 : Math.PI;
    }
    let d = want - m.aim;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    m.aim += clamp(d, -P.aimRate * dt, P.aimRate * dt);
  }
  let fr = frame(m);
  const hip = fr.hip;
  // ── 射撃：銃の付け根に、砲身の線に沿った力積 ──
  m.cdMG -= dt; m.cdCN -= dt;
  const ax_ = Math.cos(m.aim), ay_ = Math.sin(m.aim);
  const fire = (J, spd, big, da) => {
    m.rcv += J / P.gunM; // 反動はまず砲を後ろへ動かす。胴体へは上腕のばね・減衰を通して伝わる
    const sa_ = m.aim + (da || 0) * m.facing, cx = Math.cos(sa_), cy = Math.sin(sa_);
    w.shots.push({ x: fr.muz[0], y: fr.muz[1], vx: cx * spd + m.vx, vy: cy * spd + m.vy, life: 1.3, big, own: 1 });
    m.ev.push(big ? 'cannon' : 'mg');
  };
  if (inp.fire && m.cdMG <= 0) { m.cdMG = P.cdMG; m.mgN = ((m.mgN || 0) + 1) % 3; fire(P.jMG, P.vMG, 0, [P.spMG, -P.spMG, 0][m.mgN === 1 ? 0 : m.mgN === 2 ? 1 : 2]); }
  if (inp.cannon && m.cdCN <= 0) { m.cdCN = P.cdCN; fire(P.jCN, 95, 1); }
  { // 砲の後退：胴体が受ける力 F = 質量 ×（ω²×後退量 ＋ 2ω×後退の速さ）。行程の端に当たったら残りの勢いは一度に伝わる
    const F = P.gunM * (P.rcW * P.rcW * m.rc + 2 * P.rcW * m.rcv);
    let J = F * dt;
    m.rcv -= F / P.gunM * dt; m.rc += m.rcv * dt;
    if (m.rc > P.rcMax) { m.rc = P.rcMax; if (m.rcv > 0) { J += P.gunM * m.rcv; m.rcv = 0; m.ev.push('rcstop'); } }
    if (m.rc < 0) { m.rc = 0; if (m.rcv < 0) { J += P.gunM * m.rcv; m.rcv = 0; } }
    impulse(m, fr.gun[0], fr.gun[1], -J * ax_, -J * ay_);
    m.dbg.rcF = F;
  }
  if (inp.hit) { // 試験用の被弾：正面から胸へ
    w.shots.push({ x: m.x + m.facing * 14, y: m.y + 0.6, vx: -m.facing * 40, vy: 0, life: 2, big: 1, own: 0 });
  }

  if (w.space) { stepSpace(w, inp, dt, fr); return; } // 無重力：脚は使わず、噴射口 3 基で動く

  // ── 力の集計 ──
  let fx = 0, fy = -P.M * G, tq = 0; const K = P.K, TG = P.TG;
  const feet = m.feet;
  const sup = feet.filter(f => f.st === 'ST' || f.st === 'RL');
  const rolling = sup.length > 0 && sup.every(f => f.st === 'RL');
  const D = m.dbg; D.sup = sup.length; D.slip = false; D.Fx = 0; D.Fy = 0;
  D.cp = m.x + m.vx / Math.sqrt(G / Math.max(0.5, m.y - (m.dbg.ys || 0)));
  let vdes = 0;
  m.boost = false;

  IGN = m.ign;
  if (m.ign !== null && (hip[1] < m.ign - 0.5 || w.t > m.ignT)) m.ign = IGN = null; // 足場の下へ抜けた
  if (inp.jumpPressed && sup.length && !m.jump) {
    if (inp.crouch && sup.every(f => thinAt(f.x, f.y))) { // 下＋ジャンプ：すり抜け足場から降りる
      m.ign = IGN = sup[0].y; m.ignT = w.t + 1.5; for (const f of feet) f.st = 'AIR'; sup.length = 0; m.ev.push('drop');
    } else { m.jump = true; m.jPrep = true; m.jumpT = 0; m.ev.push('jump'); }
  }

  const yS = sup.length ? sup.reduce((a, f) => a + f.y, 0) / sup.length : 0; D.ys = yS; // 支持している足の高さ
  if (sup.length) {
    // 進みたい速度 → 欲しい水平力
    let a;
    if (rolling) {
      // ダッシュ入力なしで車輪に乗っているのは、勢いよく着地したときとダッシュをやめたとき。
      // 進んでいる向きへ入力していれば、ブレーキをかけずに勢いのまま転がり、歩きの速さまで落ちたら歩きに移る。入力がなければ全力で止める
      const keep = !inp.dash && inp.mx !== 0 && inp.mx * m.vx > 0;
      vdes = inp.dash ? inp.mx * P.vDash : keep ? inp.mx * P.vWalk : 0;
      a = (inp.dash || keep ? 3 : 8) * (vdes - m.vx);
      const drive = Math.min(P.aDrive, P.pw / Math.max(1, Math.abs(m.vx)));
      let lim = (a * m.vx > 0 || Math.abs(m.vx) < 0.5) ? drive : P.aBrake;
      if ((inp.dash && inp.mx === 0) || keep) lim = 1.2; // 惰行（転がりの抵抗だけ）
      a = clamp(a, -lim, lim);
      fx -= P.M * P.drag * m.vx * Math.abs(m.vx); m.vcmd = m.vx;
    } else {
      // 脚の送り速度 vcmd は入力へ向かう。滑りを検知したら機体速度へ戻す（トラクション制御）
      const want = inp.mx * P.vWalk * (inp.crouch ? 0.5 : 1);
      m.vcmd += clamp(want - m.vcmd, -12 * G / G0 * dt, 12 * G / G0 * dt);
      m.vcmd = clamp(m.vcmd, m.vx - 1.2 * K / TG, m.vx + 1.2 * K / TG);
      vdes = m.vcmd;
      a = clamp(P.kv * (vdes - m.vx), -P.aWalk, P.aWalk);
    }
    // 脚の伸縮（ばね・減衰）→ 欲しい垂直力。脚の出力で頭打ち
    let hT = inp.crouch ? P.hCrouch : rolling ? P.hRoll : P.hStand - (P.hStand - P.hMove) * clamp(Math.abs(m.vcmd) / (0.5 * P.vWalk), 0, 1); // 動くときは腰を落とす
    // 加速・減速のあいだは腰を落とす：重心が下がり、足を遠くへ置けるので、倒れずに強く蹴れる（踏ん張れる）
    if (!rolling && !inp.crouch) hT -= P.hDip * clamp(Math.abs(inp.mx * P.vWalk - m.vx) / (0.5 * P.vWalk), 0, 1);
    m.run = false; // 走りはなし
    if (m.run) { // 走り：支持脚が後ろへ行くほど脚を伸ばして蹴り、体を浮かせる
      const back = Math.max(...sup.map(f => (hip[0] - f.x) * sgn(m.vx)));
      hT = P.hMove - P.runDip * K + P.runPush * K * clamp(back / (P.leadMax), 0, 1);
    }
    const kz = rolling ? P.kzRoll : P.kz, cz = rolling ? P.czRoll : P.cz;
    const fMax = P.M * G0 * (sup.length > 1 ? P.fLeg2 : P.fLeg1);
    const hipH = hip[1] - yS, cyS = Math.max(0.5, m.y - yS);
    // 脚を伸ばす目標の高さ hRef：沈み込んだら、その少し上（0.25 m）までしか目標にしない（着地の衝撃は主に減衰で受け、ばねに溜めない）。そこからゆっくり立ち姿へ戻す。
    // 着地のあと全力で押し返すと、立ち姿を通り過ぎて足が浮き、次の動作ができない時間が増えるため
    // ジャンプの溜め：キーを押したら、まず腰を jPrep だけ落とし（脚の力を抜いて沈む）、沈みきってから蹴る
    if (m.jump && m.jPrep) { hT = Math.max(P.hMin + 0.1 * K, hT - P.jPrep); if (hipH <= hT || m.jumpT > 0.35) { m.jPrep = false; m.jumpT = 0; m.ev.push('kick'); } }
    let hr = m.hRef === undefined ? hT : m.hRef;
    hr = Math.min(hr + Math.min(2.5 * K, 6 * (hT - hr) + 0.3) / TG * dt, hT);
    if (m.vy < 0) hr = Math.min(hr, hipH + 0.15 * K); m.hRef = hr;
    let Fy = clamp(P.M * (G + kz * (hr - hipH) - cz * m.vy), 0, fMax);
    if (m.jump && !m.jPrep) Fy = Math.min(fMax, P.M * G0 * P.fJump);
    if (m.jump && m.jPrep) Fy = 0; // 溜め：脚の力を抜いて腰を落とす
    if (hipH < P.hMin) { // 底づき（構造の当たり）
      const hs = P.M * (G + 900 / K * (P.hMin - hipH) - 60 / Math.sqrt(K) * m.vy);
      if (hs > Fy) { Fy = hs; if (m.vy < -1.5) m.ev.push('bottom'); }
    }
    // 姿勢：加速に合わせて前傾、欲しいトルク
    // ローラー中は加速に合わせて大きく傾ける。傾きは「実際に出ている加速＋少し」までに抑える（滑る路面で前のめりに倒れないため）
    const aL = rolling ? sgn(a) * Math.min(Math.abs(a), Math.abs(m.aAct) + 1.5) : a;
    const thDes = rolling ? clamp(-Math.atan(aL / G) * P.rollLean, -P.rollLeanMax, P.rollLeanMax)
      : clamp(-P.leanK * a, -P.leanMax, P.leanMax);
    m.acmd = aL;
    const tqDes = P.I * (P.kp * wrap(thDes - m.th) - P.kd * m.om);
    // 支持範囲（接地している足のかかと〜つま先）
    let lo = 1e9, hi = -1e9;
    for (const f of sup) {
      lo = Math.min(lo, f.x - (m.facing > 0 ? P.heel : P.toe));
      hi = Math.max(hi, f.x + (m.facing > 0 ? P.toe : P.heel));
    }
    if (Fy > 1) {
      // 地面反力は「支持範囲内の1点（圧力中心）に、摩擦円錐内の力」しか出せない
      let Fx = P.M * a;
      let p = m.x + (tqDes - cyS * Fx) / Fy;
      D.pReq = p;
      if (p < lo || p > hi) { p = clamp(p, lo, hi); Fx = (tqDes - (p - m.x) * Fy) / cyS; } // 姿勢を優先し、水平力を譲る
      if (!rolling && P.noBack && a * Fx < 0 && Math.abs(a) > 1) Fx = 0; // 進みたい向きと逆へは蹴らない（前傾は、支えの端に乗って重力で倒れ込んで作る）
      let mu;
      if (sup.length > 1) {
        const a0 = sup[0].x < sup[1].x ? sup[0] : sup[1], a1 = a0 === sup[0] ? sup[1] : sup[0];
        const wgt = clamp((p - a0.x) / Math.max(0.05, a1.x - a0.x), 0, 1);
        const m0 = muAt(a0.x), m1 = muAt(a1.x);
        mu = [m0[0] * (1 - wgt) + m1[0] * wgt, m0[1] * (1 - wgt) + m1[1] * wgt];
      } else mu = muAt(sup[0].x);
      if (Math.abs(Fx) > mu[0] * Fy) { // 摩擦の限界を超えた → 滑る
        // 歩行中の足は「機体速度 − 脚の送り速度」で地面を滑り、動摩擦はその逆向きにかかる
        const vs = rolling ? 0 : m.vx - vdes;
        const dir = Math.abs(vs) > 0.05 ? -sgn(vs) : sgn(Fx);
        Fx = dir * mu[1] * Fy;
        p = clamp(m.x + (tqDes - cyS * Fx) / Fy, lo, hi);
        D.slip = true;
        if (!rolling) { // 足は地面に対して滑る（脚は速度指令どおりに動こうとする）
          for (const f of sup) f.x += vs * dt;
          m.vcmd += clamp(m.vx - m.vcmd, -30 * dt, 30 * dt);
        }
      }
      fx += Fx; fy += Fy; tq += (p - m.x) * Fy + cyS * Fx;
      m.aAct += (Fx / P.M - m.aAct) * Math.min(1, dt * 8);
      D.p = p; D.Fx = Fx; D.Fy = Fy; D.lo = lo; D.hi = hi;
    }
    if (Fy < 0.3 * P.M * G) // 脚に荷重が乗っていない間は、空中と同じくバーニアで姿勢を保つ
      tq += clamp(P.I * (30 * wrap(-m.th) - 8 * m.om), -P.I * P.rcs, P.I * P.rcs);
    m.fuel = Math.min(1, m.fuel + dt / P.fuelRe);
  } else {
    m.vcmd = m.vx;
    // ── 空中：脚は力を出せない ──
    const rl = P.noz, f = m.facing;
    const alpha = Math.atan2(rl[1], rl[0] * f), d0 = alpha + Math.PI / 2, R = Math.hypot(rl[0], rl[1]);
    if (inp.jump && m.fuel > 0) {
      // ブースト：ノズル位置に推力。重心からずれているのでトルクが出る。首振りで釣り合わせる
      const T = P.M * G0 * P.thrust;
      const thDes = -d0 - inp.mx * P.boostLean;
      const tqDes = P.I * (P.airKp * wrap(thDes - m.th) - P.airKd * m.om);
      const dl = clamp(-Math.asin(clamp(tqDes / (T * R), -1, 1)), -P.gimbal, P.gimbal);
      const ang = m.th + d0 + dl, ux = -Math.sin(ang), uy = Math.cos(ang);
      fx += T * ux; fy += T * uy;
      tq += (fr.noz[0] - m.x) * T * uy - (fr.noz[1] - m.y) * T * ux;
      m.fuel -= dt / P.fuelT; m.boost = true; m.gim = d0 + dl;
    } else {
      tq += clamp(P.I * (30 * wrap(-m.th) - 8 * m.om), -P.I * P.rcs, P.I * P.rcs);
    }
  }
  // 胴体が地面に当たったとき（膝をつく・倒れる）
  const b = P.box; let touch = false;
  const pts = [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]], [0, 1.5 * K], [b[0], 0], [b[2], 0]].map(q => fr.loc(q));
  if (sup.length) { pts.push([hip[0] - 0.9, yS + 1.6], [hip[0] + 0.9, yS + 1.6], [hip[0] - 0.9, yS + 2.6], [hip[0] + 0.9, yS + 2.6]); } // 脚の高さでも壁に当たる
  for (const wp of pts) {
    const r = solidAt(wp[0], wp[1]); if (!r) continue;
    // 一番近い面へ押し出す
    const dT = topOf(r, wp[0]) - wp[1], dB = wp[1] - r[3], dL = wp[0] - r[0], dR = r[1] - wp[0], dm = Math.min(dT, dB, dL, dR);
    const rx = wp[0] - m.x, ry = wp[1] - m.y, vpx = m.vx - m.om * ry, vpy = m.vy + m.om * rx;
    let nx = 0, ny = 0; if (dm === dT) ny = 1; else if (dm === dB) ny = -1; else if (dm === dL) nx = -1; else nx = 1;
    const vn = vpx * nx + vpy * ny, fn = Math.max(0, P.M * (1500 / K * dm - 60 / Math.sqrt(K) * vn));
    const vt = vpx * ny - vpy * nx, ft = -clamp(vt * P.M * 20, -0.6 * fn, 0.6 * fn);
    const Fxp = fn * nx + ft * ny, Fyp = fn * ny - ft * nx;
    fx += Fxp; fy += Fyp; tq += rx * Fyp - ry * Fxp; touch = true;
  }
  // 空中の脚は力を抜いてぶら下げる：機体の加速度と反対向きに振れる振り子（脚に質量はないので機体には影響しない）
  // 左右の脚は長さと減衰を少し変えてあり、ばらばらに揺れる
  { const gxA = -fx / P.M, gyA = -G - fy / P.M;
    feet.forEach((f, i) => {
      if (f.phi === undefined) { f.phi = 0; f.om = 0; }
      if (!sup.length) {
        // 地面が近づいたら（あと0.3秒ほどで届く）脚を股関節の真下へ構える。斜めのまま着くと衝撃が横向きの力になってしまう
        const gap = hip[1] - P.lAir - groundAt(hip[0], hip[1]);
        const near = m.vy < 0 ? clamp(1.6 - gap / (0.3 * -m.vy + 0.3 * P.K), 0, 1) : 0;
        if (near > 0) { f.om += (-260 * near * f.phi - 26 * near * f.om) * dt; }
        const L = P.lAir * (i ? 0.82 : 1.0) * 0.6;       // 振り子としての長さ（脚の重心までの距離）
        f.om += ((gxA * Math.cos(f.phi) + gyA * Math.sin(f.phi)) / L - (i ? 0.7 : 0.5) * f.om - m.om * 0) * dt;
        f.phi = clamp(f.phi + f.om * dt, -1.35, 1.35);
      } else { f.phi *= Math.max(0, 1 - dt * 12); f.om = 0; }
    }); }
  // ── 積分 ──
  m.vx += fx / P.M * dt; m.vy += fy / P.M * dt; m.om += tq / P.I * dt;
  m.x += m.vx * dt; m.y += m.vy * dt; m.th += m.om * dt;

  if (tilt > 0.9 && touch && !sup.length && Math.abs(m.vx) < 0.6 && Math.abs(m.om) < 0.6) {
    m.downT += dt;
    if (m.downT > 0.7) { m.downT = 0; m.getup = 1.4; m.gu = { th: wrap(m.th), y: m.y, x: m.x }; m.ev.push('getup'); }
  } else m.downT = 0;
  // ── 足の運び ──
  fr = frame(m);
  const hp = fr.hip;
  const reach = f => Math.hypot(hp[0] - f.x, hp[1] - f.y - P.ankle) <= P.legMax;
  const stepMax = 0.8 * K; // 一歩で上がれる段差
  if (m.jump) {
    m.jumpT += dt;
    if ((!m.jPrep && hp[1] - (D.ys || 0) >= P.hLift) || m.jumpT > 0.7) { m.jump = false; for (const f of feet) if (f.st !== 'SW') { f.st = 'AIR'; f.phi = 0; f.om = -m.vx * 0.12; } m.ev.push('liftoff'); }
  }
  // 蹴り出し：加速したいときは足を後ろへ引いて置き、止まりたいときは前へ出して置く。
  // 地面を押せるのは足裏の中だけなので、重心より後ろに支えがないと強く蹴れない（前へ出せば強く踏ん張れる）
  const rollNow = feet.some(f => f.st === 'RL');
  const wantV = rollNow ? m.vx : inp.mx * P.vWalk * (inp.crouch ? 0.5 : 1);
  const kick = -P.kAcc * clamp((wantV - m.vx) / (0.5 * P.vWalk), -1, 1);
  const lead = clamp(m.vx * P.tSwing * 0.5 + P.kCap * (m.vx - vdes) + kick, -P.leadMax, P.leadMax);
  const spread = 1 - clamp(Math.abs(m.vx) / (1.5 * P.K / P.TG), 0, 1);
  const off = i => (i ? 1 : -1) * P.stance * spread; // 止まっているときは片足を後ろ、片足を前に置いて立つ
  // 走りの拍子：片方が着地したら、もう片方は「支持の時間＋浮く時間」後に着地する予定にする
  const landed = i => { m.landT[i] = w.t; const o = feet[1 - i]; if (m.run && o.st === 'SW') o.landAt = w.t + m.stDur + P.runFlight * P.TG; };
  const release = (f, i) => {
    f.st = 'SW'; f.t = 0; f.x0 = f.x; f.y0 = f.y; f.t0 = w.t; f.landAt = null;
    if (m.run) { m.stDur = clamp(w.t - m.landT[i], 0.08, 0.6); if (feet[1 - i].st === 'ST') f.landAt = m.landT[1 - i] + m.stDur + P.runFlight * P.TG; }
  };
  feet.forEach((f, i) => {
    if (f.st === 'ST') {
      if (!reach(f)) { release(f, i); } // 脚が届かない → 足が離れる
    } else if (f.st === 'RL') {
      // 車輪の位置：必要な圧力中心（加速するほど重心の後ろ）を前後の車輪で挟む。脚の届く範囲に収める
      const hh_ = hp[1] - f.y - P.ankle, rH = 0.9 * Math.sqrt(Math.max(0.01, P.legMax * P.legMax - hh_ * hh_));
      const xc = clamp(-P.rollShift * (m.acmd || 0) / G * m.y, -rH + P.rollHalf, rH - P.rollHalf);
      const tx = hp[0] + clamp(xc + (i ? 1 : -1) * P.rollHalf, -rH, rH);
      const nx_ = f.x + m.vx * dt + clamp(tx - f.x, -6 * P.K * dt, 6 * P.K * dt), g = groundAt(nx_, f.y + 0.5 * K);
      if (g < f.y - 0.6 * K) { f.x = nx_; f.st = 'AIR'; }       // 足場が切れた
      else { f.x = nx_; f.y = g; }
      if (f.st === 'RL' && !reach(f)) f.st = 'AIR';
    } else if (f.st === 'SW') {
      let rem = (1 - f.t) * P.tSwing; // 着地までの残り時間
      if (m.run) { // 走り：反対の足の着地から「支持の時間＋浮く時間」後に着地するよう振り出しを合わせる
        rem = Math.max((f.landAt != null ? f.landAt : f.t0 + P.tSwing * P.runSwing) - w.t, (1 - f.t) * P.tSwing * 0.5);
      }
      f.t = rem <= dt ? 1 : f.t + (1 - f.t) * dt / rem;
      const xt = clamp(hp[0] + m.vx * rem + lead + off(i), hp[0] - 1.0 * P.K, hp[0] + 1.0 * P.K);
      const k = f.t * f.t * (3 - 2 * f.t);
      let gT = groundAt(xt, hp[1] - 0.3 * K), xT = xt;
      if (gT > f.y0 + stepMax) { xT = f.x0; gT = f.y0; }         // 段差が高すぎる → その場に下ろす
      if (gT < -1e8) gT = hp[1] - P.lAir - 1;                   // 下に足場がない
      f.x = f.x0 + (xT - f.x0) * k; f.y = f.y0 + (gT - f.y0) * k + 0.3 * P.K * Math.sin(Math.PI * clamp(f.t, 0, 1));
      if (f.t >= 1) { f.x = xT; f.y = gT; if (reach(f)) { f.st = 'ST'; landed(i); m.ev.push('step'); } else f.st = 'AIR'; }
    } else { // AIR：股関節の下に足を構え、地面に届いたら接地
      const ph = f.phi || 0;
      const tx = hp[0] + P.lAir * Math.sin(ph); // 接地していないときは、膝を伸ばしきってぶら下げる
      const ty = hp[1] - P.lAir * Math.cos(ph);
      f.x += m.vx * dt + clamp(tx - f.x, -30 * P.K * dt, 30 * P.K * dt);
      const gA = groundAt(f.x, hp[1] - 0.3 * K);
      f.y = Math.max(gA, ty);
      if (ty <= gA && (m.vy <= 1.0 || !thinAt(f.x, gA)) && Math.abs(tx - f.x) < 0.2 * P.K && Math.abs(ph) < 0.25 && !m.jump && tilt < 0.9) {
        // 歩きより速い勢いで着地したら、入力がなくても車輪で受けて全力で止める（足では追いつけない）
        f.y = gA; f.st = (inp.dash || Math.abs(m.vx) > 1.15 * P.vWalk) ? 'RL' : 'ST'; landed(i); m.ev.push('land');
      }
    }
  });
  const allST = feet.every(f => f.st === 'ST'), allRL = feet.every(f => f.st === 'RL');
  if (allST && inp.dash) { for (const f of feet) f.st = 'RL'; }
  else if (allRL && !inp.dash && Math.abs(wrap(m.th)) < 0.3 && Math.abs(m.vx) < (inp.mx * m.vx > 0 ? 1.08 : 0.95) * P.vWalk) { for (const f of feet) f.st = 'ST'; }
  else if (allST && !m.jump) {
    let worst = -1, we = P.stepThr;
    feet.forEach((f, i) => { const e = Math.abs(f.x - (hp[0] + lead + off(i))); if (e > we) { we = e; worst = i; } });
    if (worst >= 0) release(feet[worst], worst);
  }

  stepShots(w, fr, dt);
}

// 地上の敵メカ。数値は原作のプログラムから。
//  walker（種類 1A）：盾を構え、自機から離れる向きへ歩く（最高 0.375 px/フレーム）。256 フレームごとに跳ぶ
//  suit（種類 10）：自機の近く（前後 ±4.8 m のどこか）へ歩いて寄る（最高 0.5 px/フレーム）。64 フレームごとに向かう先を決め直す
function stepWalker(w, en, dt) {
  const m = w.m, dx = m.x - en.x, suit = en.type === 'suit';
  if (en.gnd === undefined) { en.gnd = true; en.vx = 0; en.vy = 0; en.t = 0; en.dir = 0; en.tAI = 1e9; en.off = ((en.x * 7.1) % 9.6 + 9.6) % 9.6 - 4.8; const g0 = groundAt(en.x, en.y + 2); if (g0 > -1e8) en.y = g0; }
  en.face = dx > 0 ? 1 : -1;
  if (Math.abs(dx) > P.enRangeX || Math.abs(m.y - en.y) > P.enRangeY * 1.5) { if (en.gnd) return; }
  en.t += dt; en.tAI += dt;
  let dir = -en.face, vmax = P.wkV;
  if (suit) {
    if (en.tAI >= 64 / 60) { en.tAI = 0; en.dir = (m.x + en.off) > en.x ? 1 : -1; }
    dir = en.dir; vmax = P.suV;
  }
  if (en.gnd) {
    en.vx += clamp(dir * vmax - en.vx, -P.wkA * dt, P.wkA * dt);
    const wantJump = suit ? (m.y - (en.y + 4.65) > 6.0 && en.t > 1.0) : en.t >= P.wkJumpT;
    if (wantJump) { en.t = 0; en.vy = Math.sqrt(2 * G * P.wkJumpH); en.gnd = false; }
  } else en.vy -= G * dt;
  const nx = en.x + en.vx * dt;
  if (en.gnd) en.walk = (en.walk || 0) + (suit ? 1 : -1) * en.face * en.vx * dt / 0.15; // 歩いた距離（px）。絵のコマは原作と同じく距離で決まる
  if (solidAt(nx + Math.sign(en.vx) * 2.5, en.y + 2.0) || solidAt(nx + Math.sign(en.vx) * 2.5, en.y + 6.0)) en.vx = 0; else en.x = nx;
  if (en.gnd) {
    const g = groundAt(en.x, en.y + 1.0);
    if (g < en.y - 1.0) { en.gnd = false; en.vy = 0; } else en.y = g;
  } else {
    en.y += en.vy * dt;
    const g = groundAt(en.x, en.y + 1.5);
    if (en.vy <= 0 && en.y <= g) { en.y = g; en.vy = 0; en.gnd = true; }
    if (en.vy > 0 && solidAt(en.x, en.y + 8.2)) en.vy = 0;
  }
  if (en.y < -400) en.hp = 0;
}
// 人型の敵メカ：自機と同じ物理（脚で立ち、歩き、跳ぶ）。考える処理が「左右とジャンプ」の入力を作る（原作と同じ作り）
function stepSuit(w, en, dt) {
  const pm = w.m, PS = PSETS[en.type], wk = en.type === 'walker';
  if (!en.w) {
    useP(PS); const sw = newWorld(); sw.enemies = []; sw.items = []; sw.turret.on = false; sw.turret.dead = 1e9;
    const g0 = groundAt(en.x, en.y + 2), g = g0 > -1e8 ? g0 : en.y, em = sw.m;
    em.x = en.x - P.hip[0]; em.y = g + P.hStand - P.hip[1]; em.feet.forEach(f => { f.x = en.x; f.y = g; f.st = 'ST'; });
    en.w = sw; en.tAI = 1e9; en.t = 0; en.dir = 0; en.pj = false; en.off = ((en.x * 7.1) % 9.6 + 9.6) % 9.6 - 4.8; useP(PSETS.player);
  }
  const em = en.w.m, dx = pm.x - em.x;
  if (Math.abs(dx) > P.enRangeX || Math.abs(pm.y - em.y) > P.enRangeY * 1.5) return;
  en.t += dt; en.tAI += dt;
  let wantJump;
  if (wk) { // 盾持ち：盾を自機へ向けたまま、自機から離れる向きへ歩く。256 フレームごとに跳ぶ（原作の考える処理）
    en.dir = dx > 0 ? -1 : 1; wantJump = en.t >= P.wkJumpT; if (en.t >= P.wkJumpT + 0.25) en.t = 0;
  } else {
    if (en.tAI >= 64 / 60) { en.tAI = 0; en.dir = (pm.x + en.off) > em.x ? 1 : -1; }
    if (Math.abs(pm.x + en.off - em.x) < 1.0) en.dir = 0;
    wantJump = pm.y - em.y > 6.0 && en.t > 1.0 && en.t < 1.25; if (en.t >= 1.25 && wantJump === false && pm.y - em.y > 6.0) en.t = 0;
  }
  useP(PS);
  step(en.w, { mx: en.dir, jump: wantJump, jumpPressed: wantJump && !en.pj, aimX: pm.x, aimY: em.y, fire: false, cannon: false }, dt); en.pj = wantJump;
  en.x = em.x + P.hip[0]; en.y = em.dbg.sup ? Math.min(em.feet[0].y, em.feet[1].y) : em.y + P.hip[1] - P.hStand; en.face = em.facing;
  useP(PSETS.player);
  if (em.y < -400 || !isFinite(em.x)) en.hp = 0;
}
// 円盤（種類 18）：自機の 48 px 上をめざして 1.5 px/フレームで飛び、向きを少しずつ変えるので周りを回る。140 フレームごとに自機へ撃つ
function stepSaucer(w, en, dt) {
  const m = w.m;
  if (en.hd === undefined) { en.hd = Math.PI; en.cd = P.saCd * (0.3 + ((en.x * 3.3) % 1 + 1) % 1 * 0.7); }
  if (Math.abs(m.x - en.x) > P.enRangeX * 1.3 || Math.abs(m.y - en.y) > P.enRangeY * 1.6) return;
  const tx = m.x, ty = m.y + 48 * 0.15, want = Math.atan2(ty - en.y, tx - en.x);
  let d = want - en.hd; d = Math.atan2(Math.sin(d), Math.cos(d)); en.hd += clamp(d, -P.saTurn * dt, P.saTurn * dt);
  en.x += Math.cos(en.hd) * P.saV * dt; en.y += Math.sin(en.hd) * P.saV * dt;
  en.cd -= dt;
  if (en.cd <= 0) { en.cd = P.saCd; const dx = m.x - en.x, dy = m.y - en.y, L = Math.hypot(dx, dy) || 1;
    if (dy < 0) w.shots.push({ x: en.x, y: en.y - 1.5, vx: dx / L * P.enShot, vy: dy / L * P.enShot, life: 6, big: 0, own: 0, dmg: P.dmgSmall }); }
}
function stepShots(w, fr, dt) {
  const m = w.m, b = P.box;
  const tu = w.turret;
  if (tu.dead > 0) { tu.dead -= dt; if (tu.dead <= 0) tu.hp = 30; }
  else if (tu.on) {
    tu.cd -= dt;
    const dx = m.x - tu.x;
    if (tu.cd <= 0 && Math.abs(dx) < 70) {
      tu.cd = 2.6;
      const sy = 3.0, dy = m.y + 0.2 - sy, L = Math.hypot(dx, dy) || 1;
      w.shots.push({ x: tu.x + dx / L * 2.5, y: sy + dy / L * 2.5, vx: dx / L * 55, vy: dy / L * 55, life: 3, big: 1, own: 0 });
    }
  }
  // 敵（固定砲台）：自機が画面内ほどの距離にいて、間に壁がなければ撃つ
  for (const en of w.enemies) {
    if (en.hp <= 0) continue;
    if (en.type === 'suit') { stepSuit(w, en, dt); continue; }
    if (en.type === 'walker') { stepSuit(w, en, dt); continue; }
    if (en.type === 'saucer') { stepSaucer(w, en, dt); continue; }
    if (en.type === 'box') { if (!en.init) { en.init = 1; const g0 = groundAt(en.x, en.y + 1); if (g0 > -1e8) en.y = g0; } continue; } // アイテムの箱：地面に置かれて動かない
    const dx = m.x - en.x, dy = m.y - en.y;
    if (Math.abs(dx) > P.enRangeX || Math.abs(dy) > P.enRangeY) continue;
    // 砲身は自機の方へ一定の速さで回る（原作：1フレームに 1/256 回転）。弾は砲身の向きへ出る
    const want = Math.atan2(dy, dx); if (en.ang === undefined) en.ang = want;
    let da = want - en.ang; da = Math.atan2(Math.sin(da), Math.cos(da)); en.ang += clamp(da, -P.enTurn * dt, P.enTurn * dt);
    en.cd -= dt; if (en.cd > 0) continue;
    const L = Math.hypot(dx, dy) || 1; let clear = L > 2;
    for (let k = 1; k < 10 && clear; k++) if (solidAt(en.x + dx * k / 10, en.y + dy * k / 10)) clear = false;
    if (!clear) { en.cd = 0.3; continue; }
    en.cd = P.enCd;
    w.shots.push({ x: en.x + Math.cos(en.ang) * 1.2, y: en.y + Math.sin(en.ang) * 1.2, vx: Math.cos(en.ang) * P.enShot, vy: Math.sin(en.ang) * P.enShot, life: 6, big: 1, own: 0 });
    m.ev.push(['spark', en.x + dx / L * 1.2, en.y + dy / L * 1.2]);
  }
  for (let i = w.shots.length - 1; i >= 0; i--) {
    const s = w.shots[i];
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    let dead = s.life <= 0;
    if (solidAt(s.x, s.y)) { dead = true; m.ev.push(['spark', s.x, s.y]); }
    if (!dead && w.rocks) for (const rk of w.rocks) if (Math.hypot(s.x - rk.x, s.y - rk.y) < rk.r) { // 岩に当たった弾は消え、岩を押す
      const L = Math.hypot(s.vx, s.vy) || 1, J = s.big ? 9000 : 500; rockImpulse(rk, s.x, s.y, J * s.vx / L, J * s.vy / L); dead = true; m.ev.push(['spark', s.x, s.y]); break; }
    if (!dead && s.own && tu.dead <= 0 && Math.abs(s.x - tu.x) < 1.7 && s.y < 3.8) {
      dead = true; tu.hp -= s.big ? 10 : 1; m.ev.push(['spark', s.x, s.y]);
      if (tu.hp <= 0) { tu.dead = 6; m.ev.push(['boom', tu.x, 1.2]); }
    }
    if (!dead && s.own) for (const en of w.enemies) {
      if (en.hp <= 0) continue;
      if (en.type === 'walker') { // 盾（原作の箱）：前方 13〜31 px、足元から 12〜44 px の高さ。当たった弾は消える
        const fx = (s.x - en.x) * (en.face || -1);
        if (fx > 13 * 0.15 && fx < 31 * 0.15 && s.y > en.y + 12 * 0.15 && s.y < en.y + 44 * 0.15) { dead = true; m.ev.push(['spark', s.x, s.y]); break; }
      }
      const hit = (en.type === 'walker' || en.type === 'suit') ? (Math.abs(s.x - en.x) < 16 * 0.15 && s.y > en.y - 0.75 && s.y < en.y + 45 * 0.15)
        : en.type === 'saucer' ? (Math.abs(s.x - en.x) < 2.2 && Math.abs(s.y - en.y) < 1.8) : en.type === 'box' ? (Math.abs(s.x - en.x) < 1.2 && s.y > en.y && s.y < en.y + 2.4) : (Math.abs(s.x - en.x) < 1.3 && Math.abs(s.y - en.y) < 1.3);
      if (hit) {
        if (en.w) { const L = Math.hypot(s.vx, s.vy) || 1, J = s.big ? 9000 : 500; impulse(en.w.m, s.x, s.y, J * s.vx / L, J * s.vy / L); } // 物理で立っている敵は、被弾で押される
        dead = true; en.hp -= s.big ? P.dmgCN : P.dmgMG; m.ev.push(['spark', s.x, s.y]);
        if (en.hp <= 0) { if (en.type === 'box') { w.items.push({ x: en.x, y: en.y, kind: 'P', t: 0 }); m.ev.push(['spark', en.x, en.y + 1]); } else m.ev.push(['boom', en.x, en.y + (en.type === 'walker' || en.type === 'suit' ? 4 : 0)]); }
        break;
      }
    }
    if (!dead && !s.own) { // 被弾：着弾点に力積
      const rx = s.x - m.x, ry = s.y - m.y;
      const lx = (fr.c * rx + fr.s * ry), ly = (-fr.s * rx + fr.c * ry);
      if (lx > b[0] && lx < b[2] && ly > b[1] && ly < b[3] + 0.5 * P.K) {
        const L = Math.hypot(s.vx, s.vy) || 1;
        const dm = s.dmg || P.dmgHit; impulse(m, s.x, s.y, P.jShell * dm / P.dmgHit * s.vx / L, P.jShell * dm / P.dmgHit * s.vy / L);
        dead = true; m.ev.push(['hit', s.x, s.y]);
        m.hp -= dm; if (m.hp <= 0) m.ev.push(['dead', m.x, m.y]);
      }
    }
    if (dead) w.shots.splice(i, 1);
  }
  // アイテム（P）：320 フレームで消える。機体が触れると取る。4個で武器のレベルが上がる（原作。レベルの効果は未解析で、試作では数えるだけ）
  const footY = Math.min(m.feet[0].y, m.feet[1].y);
  for (let i = w.items.length - 1; i >= 0; i--) { const it = w.items[i]; it.t += dt;
    if (Math.abs(m.x - it.x) < 2.4 && it.y > footY - 1.5 && it.y < m.y + 2) { m.chips++; if (m.chips >= 4) { m.chips = 0; m.lv++; } m.ev.push(['pickup', it.x, it.y]); w.items.splice(i, 1); }
    else if (it.t > 320 / 60) w.items.splice(i, 1); }
}

// ══ 噴射口 3 基（主・背中・肩）の割り振り ══
// 胴体の座標（重心が原点、前が +x、上が +y）で考える。左向きのときは呼ぶ側で前後を反転する。
// 噴射口の一覧：位置、力を出せる向きの中心と幅、推力の上限。eb は上腕が真下から前へ回った角度（胴体から見て）
function thrusters(eb) {
  const j = P.sho, ox = P.st[0] - j[0], oy = P.st[1] - j[1], c = Math.cos(eb), s = Math.sin(eb);
  return [
    { name: 'main', pos: P.noz, mid: Math.PI / 2, arc: P.gimbal, max: P.M * G0 * P.thrust },
    { name: 'back', pos: P.bp, mid: 0, arc: P.bpArc, max: P.thBack },
    { name: 'sho', pos: [j[0] + c * ox - s * oy, j[1] + s * ox + c * oy], mid: eb - Math.PI / 2, arc: P.stArc, max: P.thSho },
  ];
}
// 小さな線形計画（単体法）。最小化 c·x、A x = b（b ≥ 0）、x ≥ 0。最初の基底 bas を渡す（その列は単位行列になっていること）
function simplex(T, m, n, bas) { // T は (m+1)×(n+1) の表。最後の行が費用、最後の列が右辺
  const W = n + 1;
  for (let i = 0; i < m; i++) { const cb = T[m * W + bas[i]]; if (cb !== 0) for (let k = 0; k < W; k++) T[m * W + k] -= cb * T[i * W + k]; }
  for (let it = 0; it < 400; it++) {
    let e = -1, best = -1e-9;
    if (it < 80) { for (let k = 0; k < n; k++) if (T[m * W + k] < best) { best = T[m * W + k]; e = k; } }
    else { for (let k = 0; k < n; k++) if (T[m * W + k] < -1e-9) { e = k; break; } } // 回り続けるのを防ぐ（番号の小さい列から）
    if (e < 0) return it;
    let r = -1, br = Infinity;
    for (let i = 0; i < m; i++) { const a = T[i * W + e]; if (a > 1e-9) { const q = T[i * W + n] / a; if (q < br - 1e-12 || (q < br + 1e-12 && r >= 0 && bas[i] < bas[r])) { br = q; r = i; } } }
    if (r < 0) return -1;
    const pv = T[r * W + e]; for (let k = 0; k < W; k++) T[r * W + k] /= pv;
    for (let i = 0; i <= m; i++) if (i !== r) { const a = T[i * W + e]; if (a !== 0) for (let k = 0; k < W; k++) T[i * W + k] -= a * T[r * W + k]; }
    bas[r] = e;
  }
  return 400;
}
const ALLOC_STEP = 5 * Math.PI / 180;
// 押したい向き dir [rad]・強さ want [N]、欲しい回す力 tau [N·m]、上腕の角度 eb から、3 基の力を決める。
// 優先の順：① 合計の力が押したい向きを向く ② 回す力が tau になる ③ 強さが want に近い ④ 噴く量が少ない。
// 返す値：f（3 基の力 [x, y]）、F（合計の力）、tq（実際の回す力）、res（残った回す力 ＝ tau − tq）、use（噴く量の合計 [N]）
function allocThrust(dir, want, tau, eb, lim) {
  const th = thrusters(eb); if (lim) th.forEach((t, i) => { if (lim[i] != null) t.max = lim[i]; });
  const dx = Math.cos(dir), dy = Math.sin(dir), U = 1000; // 表の中は kN、kN·m
  let bestR = null;
  for (let half = 0; half < 2; half++) { // 背中の幅（270°）は凸でないので、上半分と下半分に分けて解き、良いほうを取る
    const cols = [];
    th.forEach((t, i) => {
      let lo = t.mid - t.arc, hi = t.mid + t.arc;
      if (i === 1) { if (half === 0) lo = t.mid; else hi = t.mid; }
      const nn = Math.max(1, Math.round((hi - lo) / ALLOC_STEP));
      for (let k = 0; k <= nn; k++) { const a = lo + (hi - lo) * k / nn, ux = Math.cos(a), uy = Math.sin(a); cols.push([i, ux, uy, t.pos[0] * uy - t.pos[1] * ux]); }
    });
    const nc = cols.length, n = nc + 9, m = 6, W = n + 1, T = new Float64Array((m + 1) * W), sg = tau < 0 ? -1 : 1;
    for (let k = 0; k < nc; k++) { const q = cols[k]; T[q[0] * W + k] = 1; T[3 * W + k] = -dy * q[1] + dx * q[2]; T[4 * W + k] = sg * q[3]; T[5 * W + k] = dx * q[1] + dy * q[2]; T[m * W + k] = 1e-3; }
    for (let i = 0; i < 3; i++) { T[i * W + nc + i] = 1; T[i * W + n] = th[i].max / U; }
    T[3 * W + nc + 3] = 1; T[3 * W + nc + 4] = -1; T[m * W + nc + 3] = 1e5; T[m * W + nc + 4] = 1e5;      // 向きのずれ（許さない）
    T[4 * W + nc + 5] = 1; T[4 * W + nc + 6] = -1; T[m * W + nc + 5] = 100; T[m * W + nc + 6] = 100; T[4 * W + n] = sg * tau / U; // 残る回す力
    T[5 * W + nc + 7] = 1; T[5 * W + nc + 8] = -1; T[m * W + nc + 7] = 1; T[m * W + nc + 8] = 1; T[5 * W + n] = Math.min(want, 1e7) / U; // 足りない強さ
    const bas = [nc, nc + 1, nc + 2, nc + 3, nc + 5, nc + 7];
    const it = simplex(T, m, n, bas), cost = -T[m * W + n];
    const f = [[0, 0], [0, 0], [0, 0]];
    for (let i = 0; i < m; i++) if (bas[i] < nc) { const q = cols[bas[i]], v = T[i * W + n] * U; f[q[0]][0] += v * q[1]; f[q[0]][1] += v * q[2]; }
    if (!bestR || cost < bestR.cost - 1e-9) bestR = { cost, f, it };
  }
  const f = bestR.f; let Fx = 0, Fy = 0, tq = 0, use = 0;
  f.forEach((v, i) => { Fx += v[0]; Fy += v[1]; tq += th[i].pos[0] * v[1] - th[i].pos[1] * v[0]; use += Math.hypot(v[0], v[1]); });
  return { f, pos: th.map(t => t.pos), F: [Fx, Fy], tq, res: tau - tq, use, it: bestR.it };
}

// ══ 無重力 ══
// 岩：円。質量は半径から（密度 2500 kg/m³ の球）。機体・弾・岩どうし・壁と衝突する
function makeRock(o) { const r = o.r, M = 2500 * 4 / 3 * Math.PI * r * r * r; return { x: o.x, y: o.y, r, vx: o.vx || 0, vy: o.vy || 0, a: o.a || 0, om: o.om || 0, M, I: 0.4 * M * r * r, seed: o.seed || 1 }; }
function rockImpulse(rk, px, py, jx, jy) { rk.vx += jx / rk.M; rk.vy += jy / rk.M; rk.om += ((px - rk.x) * jy - (py - rk.y) * jx) / rk.I; }
function newSpaceWorld(arena) {
  const w = newWorld(); w.space = true; w.autoStop = true; w.driftStop = false; w.arena = arena; w.turret.on = false; w.turret.dead = 1e9; w.enemies = [];
  w.rocks = arena.rocks.map(makeRock); w.ref = [0, 0]; // ref：止まる基準の速度（試験場は世界に対して止まる）
  const m = w.m; m.x = arena.start[0]; m.y = arena.start[1]; m.fuel = 1; m.used = 0; m.thr = []; m.tqRes = 0;
  m.feet.forEach(f => { f.st = 'AIR'; f.phi = 0; f.om = 0; f.x = m.x; f.y = m.y + P.hip[1] - P.lAir; });
  return w;
}
function stepSpace(w, inp, dt, fr) {
  const m = w.m, D = m.dbg, f = m.facing, c = fr.c, s = fr.s;
  let fx = 0, fy = 0, tq = 0;
  D.sup = 0; D.slip = false; D.Fx = 0; D.Fy = 0; m.boost = false; m.jump = false; m.vcmd = m.vx;
  // ── 押したい力：方向キーの向きへ全力。入力がなければ、基準に対する速度を打ち消す向きへ（速さに応じて絞る）──
  const mx = inp.mx || 0, my = inp.my || 0, rvx = m.vx - w.ref[0], rvy = m.vy - w.ref[1], sp = Math.hypot(rvx, rvy);
  let wx = 0, wy = 0, want = 0;
  if (mx || my) { wx = mx; wy = my; want = 1e9;
    if (w.driftStop) { // 押していない向き（横）の流れも止める：押す向きを、流れを打ち消す側へ傾ける
      const L = Math.hypot(mx, my), ux = mx / L, uy = my / L, vp = -rvx * uy + rvy * ux, k = clamp(-vp / P.spStopT / P.spDriftA, -1, 1);
      wx = ux - uy * k; wy = uy + ux * k;
    } }
  else if (w.autoStop && sp > 1e-4) { wx = -rvx; wy = -rvy; want = P.M * sp / P.spStopT; }
  // ── 姿勢：傾きと回る速さから、戻すための回す力 ──
  const tau = clamp(P.I * (P.spKp * wrap(-m.th) - P.spKd * m.om), -P.spTq, P.spTq);
  // 胴体の座標へ（左向きは前後を反転。回す力の符号も反転する）
  const bdx = f * (c * wx + s * wy), bdy = -s * wx + c * wy;
  const sh = fr.sho, ex = fr.elb[0] + (m.rc || 0) * Math.cos(m.aim) - sh[0], ey = fr.elb[1] + (m.rc || 0) * Math.sin(m.aim) - sh[1]; // 上腕の向き（反動で下がるぶんは除く）
  const eb = Math.atan2(-s * ex + c * ey, f * (c * ex + s * ey)) + Math.PI / 2;
  const R = allocThrust(Math.atan2(bdy, bdx), want, f * tau, eb, w.thLim);
  m.thr.length = 0; let use = 0;
  for (let i = 0; i < 3; i++) {
    const v = R.f[i], p = fr.loc(R.pos[i]), Fx = c * v[0] * f - s * v[1], Fy = s * v[0] * f + c * v[1];
    fx += Fx; fy += Fy; tq += (p[0] - m.x) * Fy - (p[1] - m.y) * Fx; use += Math.hypot(Fx, Fy);
    m.thr.push({ x: p[0], y: p[1], fx: Fx, fy: Fy });
  }
  m.used += use * dt; m.tqRes = tau - f * R.tq; D.thF = [fx, fy]; D.thTq = tq;
  // ── 衝突：壁（箱）と岩（円）。当たった点に、めり込みに応じた力と摩擦。岩には反対向きの力 ──
  const b = P.box, K = P.K; let touch = false;
  const pts = [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]], [0, 1.5 * K], [b[0], 0], [b[2], 0], [0, b[1]], [0, b[3]]].map(q => fr.loc(q));
  for (const wp of pts) {
    let nx = 0, ny = 0, dm = 0, rk = null;
    const r = solidAt(wp[0], wp[1]);
    if (r) { const dT = topOf(r, wp[0]) - wp[1], dB = wp[1] - r[3], dL = wp[0] - r[0], dR = r[1] - wp[0]; dm = Math.min(dT, dB, dL, dR); if (dm === dT) ny = 1; else if (dm === dB) ny = -1; else if (dm === dL) nx = -1; else nx = 1; }
    else { for (const q of w.rocks) { const ddx = wp[0] - q.x, ddy = wp[1] - q.y, d = Math.hypot(ddx, ddy); if (d < q.r) { rk = q; dm = q.r - d; nx = ddx / (d || 1); ny = ddy / (d || 1); break; } } if (!rk) continue; }
    const rx = wp[0] - m.x, ry = wp[1] - m.y; let vpx = m.vx - m.om * ry, vpy = m.vy + m.om * rx;
    if (rk) { vpx -= rk.vx - rk.om * (wp[1] - rk.y); vpy -= rk.vy + rk.om * (wp[0] - rk.x); } // 岩の表面に対する速度
    const vn = vpx * nx + vpy * ny, fn = Math.max(0, P.M * (1500 / K * dm - 60 / Math.sqrt(K) * vn));
    const vt = vpx * ny - vpy * nx, ft = -clamp(vt * P.M * 20, -0.6 * fn, 0.6 * fn);
    const Fxp = fn * nx + ft * ny, Fyp = fn * ny - ft * nx;
    fx += Fxp; fy += Fyp; tq += rx * Fyp - ry * Fxp; touch = true;
    if (rk) rockImpulse(rk, wp[0], wp[1], -Fxp * dt, -Fyp * dt);
    if (fn > P.M * 30 && !m.bumpT) { m.ev.push(['bump', wp[0], wp[1]]); m.bumpT = 0.2; }
  }
  m.bumpT = Math.max(0, (m.bumpT || 0) - dt); D.touch = touch;
  // ── 脚：力を抜く。機体の加速と反対向きへ流れる振り子（脚に質量はないので機体には影響しない）。股関節には弱い戻しがあり、胴体の向きへゆっくり戻る ──
  const gxA = -fx / P.M, gyA = -fy / P.M;
  m.feet.forEach((ft, i) => {
    if (ft.phi === undefined) { ft.phi = 0; ft.om = 0; }
    const L = P.lAir * (i ? 0.82 : 1.0) * 0.6;
    ft.om += ((gxA * Math.cos(ft.phi) + gyA * Math.sin(ft.phi)) / L - (i ? 2.4 : 2.0) * ft.om - (i ? 5 : 4) * (ft.phi - m.th)) * dt;
    ft.phi = m.th + clamp(ft.phi + ft.om * dt - m.th, -1.35, 1.35); ft.st = 'AIR';
  });
  // ── 積分 ──
  m.vx += fx / P.M * dt; m.vy += fy / P.M * dt; m.om += tq / P.I * dt;
  m.x += m.vx * dt; m.y += m.vy * dt; m.th += m.om * dt;
  const fr2 = frame(m);
  m.feet.forEach(ft => {
    ft.x = fr2.hip[0] + P.lAir * Math.sin(ft.phi); ft.y = fr2.hip[1] - P.lAir * Math.cos(ft.phi);
    for (const q of w.rocks) { const ddx = ft.x - q.x, ddy = ft.y - q.y, d = Math.hypot(ddx, ddy) || 1; if (d < q.r) { ft.x = q.x + ddx / d * q.r; ft.y = q.y + ddy / d * q.r; } } // 足先は岩の中へ入らない（力は伝えない）
  });
  // ── 岩：等速で進み、壁と岩どうしで跳ね返る ──
  const A = w.arena;
  for (const q of w.rocks) {
    q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.om * dt;
    if (q.x < q.r && q.vx < 0) q.vx = -q.vx; if (q.x > A.w - q.r && q.vx > 0) q.vx = -q.vx;
    if (q.y < q.r && q.vy < 0) q.vy = -q.vy; if (q.y > A.h - q.r && q.vy > 0) q.vy = -q.vy;
  }
  for (let i = 0; i < w.rocks.length; i++) for (let j = i + 1; j < w.rocks.length; j++) {
    const p = w.rocks[i], q = w.rocks[j], ddx = q.x - p.x, ddy = q.y - p.y, d = Math.hypot(ddx, ddy) || 1; if (d >= p.r + q.r) continue;
    const nx = ddx / d, ny = ddy / d, vn = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny; if (vn >= 0) continue;
    const J = -2 * vn / (1 / p.M + 1 / q.M); p.vx -= J * nx / p.M; p.vy -= J * ny / p.M; q.vx += J * nx / q.M; q.vy += J * ny / q.M;
  }
  stepShots(w, fr2, dt);
}
if (typeof module !== 'undefined') module.exports = { newSpaceWorld, makeRock, thrusters, allocThrust, P, B, G0, PSETS, useP, setSuitHipX: v => { SUIT_HIPX = v; }, setWorld, setSolids, setEnemies, thinAt, groundAt, solidAt, getG: () => G, newWorld, step, frame, muAt, clamp };
