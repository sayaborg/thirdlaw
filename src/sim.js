'use strict';
// ASSAULT SUITS 最小プロトタイプ — 物理コア（描画なし）
// 単位: m, kg, s, rad。y は上向き、地面は y=0。角度は反時計回りが正。
const G0 = 9.8; // 地球の重力。脚の出力や推力はこれを基準にした絶対値
let G = 9.8;    // その面の重力
const PXM = 0.14;     // 絵の 1 px の長さ [m]。縮尺はここだけで決める（ヴァルケンの絵。ユーザーの決定 2026-11-30：15 cm → 14 cm）
const pxf = (v, px) => v * 60 * px;   // 原作の速さ（px／フレーム）を m/s に。px は絵の 1 px の長さ [m]
// ── 機体の値（設計の見直し 55）──  絵から決めた寸法は BODY（絵の px）、ほかの値は B（m・s・kg。1 G で調整した値）。BASE ＝ B ＋ BODY × 1 px の長さ（setWorld）。
//  B の値はその積を 4 桁で書いたもの
const BODY = {   // 胴体座標（重心が原点、x は向きで反転）。ヴァルケンの自機
  hip: [0, -9], sho: [0, 3.96], uArm: 6, gunUp: 2, fArm: 24.2, noz: [-2.75, -9.35], // 上腕は原作の絵で肩から肘まで 6 px、砲身の軸は肘より 2 px 上
  box: [-8.8, -9.9, 8.8, 11],
  head: 16.5,   // 頭の上の端（胴体座標の縦）。胴体の形は box と頭の点で、地形との当たり（下の pts）と弾の当たり（bodyHit）が同じ形を使う（試作 218）
  ankle: 4.5, thigh: 9.18, shin: 10.12, legMax: 19.14, toe: 9.5, heel: 5.5, // legMax：股関節〜足首の最大長
  legR: 5,   // 脚の太さの半分（弾の当たりの形。脚の絵の幅は、どの機体も平均 9〜11 px。設計の見直し 62）
  hStand: 22, hMove: 20.8, hCrouch: 14.3, hRollB: 15, hMin: 10.45, hLift: 23.43, lAir: 23.408, // 股関節の高さ（足の裏から）：立つ・歩く・しゃがむ・ローラーで止まる時（走る時の高さは rollH が関節から決める）・いちばん低い・蹴って伸びきる、空中の脚の長さ
  bp: [-9, 3], st: [1, 5], // 無重力の噴射口：背中・肩の位置は仮（重心から）
};
const B = {
  M: 5240, gyr: 1.232,    // 胴体の質量 [kg]（脚は質量なし）と、回りの半径 [m]（慣性 I ＝ M × gyr²）
  leanLead: 1.5, seeT: 0.5, vGive: 1,   // ローラーの傾きを、実際に出ている加速よりどこまで先に傾けてよいか [m/s²]。seeT：脚を合わせる床を、どれだけ先まで見るか [s]。vGive：下がっていく床に合わせて脚の力をゆるめる限り [m/s]（設計の見直し 128）
  rollLean: 0.9, rollLeanMax: 0.85, rollHalf: 0.8, rollShift: 0.9, rollReach: 0.9,   // ローラー：傾き（釣り合う傾きの倍）と上限 [rad]、両足の間の半分 [m]、加速の時に足を後ろへ置く割合、脚の届く範囲のうち使う割合
  kz: 116.9, cz: 19.34, kzRoll: 38.96, czRoll: 8.058,   // 脚のばね [1/s²] と減衰 [1/s]（質量 1 kg あたり）
  kp: 58.44, kd: 12.89,   // 立っている時の姿勢の戻し [1/s²]・[1/s]
  aWalk: 13, kv: 7.252,
  vDash: 32, vBack: 32, dashK: [1], aDrive: 14.5, pw: 2600, aBrake: 13, drag: 0.001818,
  tSwing: 0.18, stepThr: 0.8, kCap: 0.8687, jPrep: 0.2333, jWait: 0.132, hDip: 0.3, hDipB: 0.45, // jPrep：跳ぶ溜めで腰を落とす深さ（短く押した時）[m]。jWait：沈みきってから、足が着くのを待つ長さ [s]。hDip・hDipB：速さを足す時・減らす時に腰を落とす深さ [m]（設計の見直し 58）
  fLeg1: 6.0, fLeg2: 10.0, fJump: 8.5,  // 脚の出力上限（機体重量の倍数）
  thrust: 1.5, gimbal: 0.35, fuelT: 101 / 60, fuelRe: 0, fuelAir: Infinity, fuelHot: 0,
  rcs: 3.247,                         // 空中の姿勢用バーニア（角加速度の上限 [rad/s²]）
  tBurn: 0.2,                         // 主噴射を断続して飛んでいると見る、噴き終わりからの長さ [s]。その間は、飛ぶ時の傾きを残す
  tDown: 0.25, upStill: 0.05, upV: 4, upC: 20, upGap: 0.1, upTilt: 0.3,           // 起き上がり：倒れてから始めるまで [s]、押しても動いていないと見る速さ [m/s]、体を上げる速さの限り [m/s] とその速さに合わせる強さ [1/s]、体の角と床のすき間 [m]、足を体の下へ置き始める傾き [rad]
  dMag: 5,                            // 磁石の靴（ユーザーの決定）の届く距離 [m]。どの場面でも 5 m（ユーザーの決定 2026-12-01：大気圏突入の場面で決めた値に、ほかの場面もそろえる）。引く強さ aMag は場所の値なので世界 w に持つ（newWorld。段階 3）
  legHome: 1,                         // 宙の脚の、重さの足りない分を補う関節の力（1 G に足りない分の何倍か）。どの重力でも、脚は 1 G でぶら下がるのと同じ強さで、胴の立つ向きへ戻る。1 G では 0。0 にすると「力を完全に抜く」に戻る（設計の見直し 123【案】。K の確認待ち）
  mFoot: 200,         // 足（足首から先）1 本の質量 [kg]（仮）。400 だと前へ倒れる回数が約 3 倍になった（乱れた入力 60 分で 19 → 64 回）ので 200 にした（22 回）。空中でだけ別の物として動かす
  jHip: [-Math.PI / 2, Math.PI / 2], jKnee: [0, 5 * Math.PI / 6], jAnkle: [-Math.PI / 3, Math.PI / 3], // 関節の範囲 [rad]（ユーザーの決定 2026-11-29。敵の機体も同じ）：股関節 −90〜90°（前へ上げる ＋）、膝 0〜150°、足首 −60〜60°（つま先を上げる ＋）
  knee: 1, ankleRest: -0.8971,        // 膝の出る向き（1：前＝正関節、−1：後ろ＝逆関節）、力を抜いた足首の角（つま先が下がる）
  tBack: 200100, tSho: 141500, bpHalf: 2.356, zgKb: 4, zgA: 27, zgMax: 27, aRoll: 27, zgKp: 30, zgKd: 9, // 無重力用。zgA：押す加速 [m/s²]（どの向きも同じ）。zgMax：噴射口が出せる限りの加速。aRoll：車輪で進む間に、噴射で押す加速の限り。tBack・tSho [N]：それをどの向きにも出せる強さ（zgThrust の式と同じ。前の 77・40 kN は仮の値で、後ろと下が前の 4 割しか出なかった。設計の見直し 66）
  gunM: 600, rcMax: 0.75, rcW: 20,     // 反動の受け：砲と前腕 600 kg が上腕の振りで後ろへ下がり、ばねと減衰（臨界減衰、固有角振動数 20 rad/s）で胴体へ力を伝える。行程の上限 0.75 m
  aimRate: 11.28, leanK: 0.035, leanMax: 0.3, leadMax: 2.156, airKp: 38.96, airKd: 10.48, boostLean: 0.45, // 砲台・円盤・盾持ちの決まりは種類の表 KINDS・近さ NEAR・操縦者 walkerPilot へ、バルカンと主砲の値は表 MG・CANNON へ移した（設計の見直し 12）
  chaseLeanU: 0.5, // 計画を追う操縦（chasePad）が傾きを決める時の、上への力の下限（G の倍。設計の見直し 52【案】）
  mu: [1.5, 1.2], // 摩擦 [静止, 動]。足と車輪は滑らせないので静止だけを使う。動は、滑る残骸など（looseStep）
  hRiseV: [3.102, 0.2417], hRiseK: 4.835, // 沈んだ腰を立ち姿へ戻す速さ [m/s]：上限、下限（目標に着く時）、残りの高さに比例する分 [1/s]
  jMargin: 0.154, roofGap: 0.3, hDrop: 0.231, gProbe: 0.77, floorGone: 0.924, footReset: 3.08, nearPad: 0.462, stepMax: 1.232, stepReach: 1.54, footUp: 0.462, swingLift: 0.462, landTol: 0.308, landV: 1, // 脚の決まりの長さ [m]
  vStep: 9.45,   // vStep：歩いて止まれる速さ [m/s]（ヴァルケンの歩きの最高速。これより速い機体は、止まる時だけ車輪を使う）【案】
  vTrip: 3, bWalk: 0.7, tWalk: 0.4, tripGap: 1.7, // つまずく段の前の歩き：当たってよい速さ [m/s]（測ると 3.5 までは倒れない）、速さを落とす強さ（重さの倍）と効き始めるまでの間 [s]（歩きから止まる長さを測って決めた）、面から重心までの余り [m]（足が面に届く所）【案】
  rollFootV: 9.24, airFootV: 46.2, vWin: 1.489, tRc: 0.3, // 速さ [m/s]。tRc：反動をならす長さ [s]
  kBot: 584.4, cBot: 48.35, kWall: 974, cWall: 48.35, // 底づき・地形の当たりのばね [1/s²]・減衰 [1/s]
};
// ── 武器なしのバルカンと主砲（どの機体も同じ武器）──
//  バルカンは原作：7 フレームに 1 発、8 px/フレーム、上・下・まっすぐの順に ±5.6° 散る、威力 18。j：力積 [N·s]（反動）
//  主砲は試作で足した武器（120mm 滑腔砲のような物。ユーザーの決定 2026-12-04）：力積 24000 N·s、95 m/s、1.3 秒おき。威力 40 は仮（傷はエネルギー E で数える）
const MG = { j: 1400, v: pxf(8, PXM), cd: 7 / 60, sp: Math.atan2(0.78, 7.96), dmg: 18 };
const CANNON = { j: 24000, v: 95, cd: 1.3, dmg: 40 };
// 威力 1 あたりのエネルギー [J]（ヴァルケンの単位：バルカン 1 発 47.0 kJ ＝ 威力 18。½ × 力積 × 速さ ÷ 威力）。3 作の傷と耐久力の物差し。作品ごとの単位は GAME_U の hit・en を掛ける（setGame の w.dmgJ・w.enJ）。
//  式の掛ける順は 0.5 × 1400 × 8 × 60 × 0.14 ÷ 18（順を変えると最後の桁が変わる）
const DMGJ = 0.5 * MG.j * 8 * 60 * PXM / MG.dmg;
const BASE = {};   // 基準の値：setWorld が B から今の縮尺・重力で作る。値の組 PSETS のもと（機体はこれを持たない。設計の見直し 15）
// レイノス2 の機体 8 機（番号：[名前, 歩きの最高速 px／フレーム, 耐久力 HIT POINT, 跳ぶ高さ px, 跳ぶ力, ダッシュから跳ぶ高さ px, [ダッシュの表の値 px／フレーム, 動きの %, 胴の向きと逆へのダッシュの表の値（欄 [13]。romtools/scratch/verify/l2backwalk.py）], 機体の力 ENERGY, 装甲の段 [下, 上], 持てる武器の数（盾も入れて。画面の WEAPON PAYLOAD。解析 04）, 始めの組 { arms: 武器, devs: 装置, fix: 外せない装置 }（表 $0606058C。検証 633.2・634。装甲の段は始めの配分の数なので入れていない）]）。ダッシュの最高速 ＝ 表の値（欄 [12] ÷ 256）× %。% は、出撃の準備で動きの点 MOBILE を上の限りまで上げた時の値で、跳ぶ速さにも同じ数が掛かる（表 ＋ 実測、検証 633.1）。プ：機体の表 $0605DE60（解析 02・04）、実：1 面目で測った（解析 44）
//  跳ぶ高さ：その % の跳ぶ速さで、原作で測った [短く押す, 押し続ける]（px。romtools/scratch/verify/l2jumppct.py。ダッシュからも同じ形）。跳ぶ力：それに合う [脚の力 fJump, 短く押した時の溜めの深さ m]（tools/fit_jump.js。設計の見直し 65）
//  行の終わりの 1 組は、耐久の自然な戻り［戻りの番号（下の表 REGEN を引く）, 1 回に戻る量］（$0605E0E0 の 6 つ目の語・$060274E8。検証 651.2。プ＋実）
const L2BODY = { 0: ['AS-5?1D LEYNOS EX', 1.50, 600, [69.8, 132.9], [16.6, 0.218], [20.4, 65.8], [5, 110, 4], 500, [5, 20], 6, { arms: ['MG-100', 'ASR-15'] }, [36, 1]], 1: ['AS-7ES LEYNOS 2', 1.75, 700, [94.4, 183.1], [23, 0.186], [25.8, 85.3], [6, 120, 4.5], 650, [5, 20], 6, { arms: ['PUNCH', 'ASR-15'] }, [20, 1]], 2: ['ASX-099 α LEYNOS', 2.00, 700, [100.7, 195.9], [25.2, 0.218], [27.4, 93.2], [7, 120, 5], 900, [5, 25], 7, { arms: ['PUNCH_4'] }, [43, 1]], 3: ['VRS-19A GALLIVER', 2.00, 450, [82, 158.9], [19.9, 0.202], [25.2, 87.1], [8, 130, 6], 800, [4, 23], 6, { arms: ['S-COBRA'], devs: ['G-UNIT'] }, [40, 1]],
  4: ['AS-117A VALKEN', 1.25, 450, [53.2, 99.8], [12.7, 0.238], [16, 47.5], [3.5, 110, 2.5], 800, [1, 25], 6, { arms: ['PUNCH_1'] }, [22, 1]], 5: ['AS-633A ZYREC', 1.50, 500, [103.1, 200.8], [25.5, 0.226], [31.1, 101.5], [5.5, 130, 4], 900, [1, 15], 7, { arms: ['PUNCH_2', 'PR-FS1'] }, [24, 1]], 6: ['AS-625 PHANTOMA', 1.25, 900, [83, 160.3], [19.9, 0.186], [24.2, 76.4], [4, 130, 3], 500, [10, 23], 5, { arms: ['MSL.100-S', 'GG-8015'] }, [40, 1]], 7: ['VRS-00X GARWIN', 2.00, 850, [133.6, 262.6], [32.9, 0.186], [35.1, 121.3], [7.5, 130, 5.5], 990, [8, 16], 4, { arms: ['G-CANNON', 'G-SHOT', 'G-SONIC', 'G-VIPER'], fix: ['α-SYSTEM'] }, [43, 4]] };
// レイノスの機体の歩きの最高速（px／フレーム。原作の表は解析 08）。寸法は自機と同じ値（絵が 1 枚で関節を決められないので【仮】）で、大きさか形の違う敵は下の lyHull。加速は自機と同じ暫定値のまま。跳ぶ力は下の LY_JUMP
//  lysuit：敵の機体（$D02A）。lysuit2：機体・別の種類（$D072。歩きは同じで、跳ぶ速さだけ違う）。lyally・lyallyd：味方 2 種（$B000、$F200）。lyally3：横から来る味方 $ADE4 の組 $B082
// 跳ねる敵は地上で歩く代わりに、跳躍の横速度の上限（$3162）を目標に蹴る。
const LY_WALK = { lysuit: 0.8125, lyally: 0.6875, lyallyd: 0.9453, lyally3: 0.6953, lywalk: 0.8125, lywalk2: 1.0, lylob: 0.8125, lydrop: 0.8164, lylob2: 0.8945, lyace5: 1.4375, lyace5b: 2.0, lyzgace: 1.5625, lymech: 1.375, lysuit2: 0.8125, lyaim: 0.8125, lyhop: 1.5 };
// レイノスの敵と味方の跳ぶ力（試作 203。PLAN 3 章の 1 の決定「跳ぶ力も原作の比で」を機体ごとに広げた【案】。解析 33 の 10 章）
//  [原作の跳ぶ速さ（px／フレーム。値の組の表、解析 08）, 試作の跳ぶ力 fJump]。原作は初速だけで跳ぶ。その高さ（px × 1 px の長さ）に届く、いちばん小さい跳ぶ力（0.1 刻み）を tools/fit_jump.js で求めた（設計の見直し 65）。
//  lywalk2（脚で歩く敵・別の種類 $33F0）は跳ぶ速さ 2.875 をプログラムで読んだ（解析 36）。lymech（6c の最後の番人 $3620）は跳ぶ速さ 2.875 をプログラムで読んだ（解析 35 の L25。試作 219）
//  lyaim（7a のねらう機体 $4E6A の組 $D04E）は 3.484、lyzgace（無重力でも動く機体 $50B8）は 2.875：$5126 がじかに書く
const LY_JUMP = { lysuit: [2.875, 9.3], lyally: [2.035, 4.8], lyallyd: [3.859, 16.8], lyally3: [2.035, 4.8], lydrop: [1.625, 6.1], lylob: [2.875, 11.1], lylob2: [2.883, 11.8], lyace5: [2.875, 9.3], lyace5b: [2.875, 9.3], lyzgace: [2.875, 9.3], lysuit2: [3.75, 15.2], lyaim: [3.484, 13.8], lymech: [2.875, 10], lywalk: [2.875, 9.2], lywalk2: [2.875, 9.2], lyhop: [2.0, 8.4] };
const cloneP = o => { const r = {}; for (const k in o) r[k] = Array.isArray(o[k]) ? o[k].slice() : o[k]; return r; };
// 人型の敵メカ（原作の種類 10）：脚の寸法は原作の絵から。股関節 → 膝 11.4 px、膝 → 足首 11.4 px、足首の高さ 11.5 px、股関節の高さ 19 px
// 絵の px で書いた寸法を m へ（px：1 px の長さ）
function pxLen(o, px) { const r = {}; for (const k in o) r[k] = !BODY[k] ? o[k] : Array.isArray(o[k]) ? o[k].map(v => v * px) : o[k] * px; return r; }
function suitOverrides() { return Object.assign(pxLen({ thigh: 14.21, shin: 10, ankle: 4, legMax: 23.67, lAir: 27.4, hip: [SUIT_HIPX, -13], hStand: 19, hMove: 17.67, hCrouch: 15, hRollB: 14.33, hMin: 12.33,
  toe: 14.5, heel: 12.5, box: [-12.67, -14, 12.67, 12.67] }, PXM), { knee: -1, hLift: BASE.hLift * 0.864 }); }
// 種類 10 と同じ形で、全高だけが違う機体：立ち絵の全高 tall px・1 px の長さ px に、寸法をまとめて伸び縮みさせる（質量・腕の力などの、寸法でない値はそのまま）
const sized = (base, tall, px) => { const q = { ...cloneP(BASE), ...base }, k = tall * px / (q.hStand - q.hip[1] + q.head), o = { artPx: px }; for (const n in BODY) o[n] = Array.isArray(q[n]) ? q[n].map(v => v * k) : q[n] * k; return [o, k]; };
const suitSized = (tall, px) => () => sized(suitOverrides(), tall, px)[0];
// 全高の違う機体（vSized はヴァルケンの物）：寸法 k 倍、重さは体積と同じ k の 3 乗倍、回りの半径は k 倍、動きの値は下の alike で同じ形の動きになるように【案】。base：もとの形（種類 10 か、膝が前の自機）
const grown = (tall, base, px) => { const q = base(), [o, k] = sized(q, tall, px); return Object.assign(o, alike(k, q), { M: B.M * k ** 3, mFoot: B.mFoot * k ** 3, gyr: B.gyr * k }); }, vSized = (tall, base) => () => grown(tall, base, PXM);
// レイノスの、人型でない敵の体（検証 559 章）：胴の箱は原作の撃たれる箱 box［左, 下, 右, 上］（重心から px）そのまま。脚は、足の裏が重心の foot px 下に来る大きさの自機と同じ形（床に着く・跳ぶ・歩くのは、どの機体とも同じ脚。床に着かない物では箱の中に収まる）。
//  重さと回りの半径は、足の裏から箱の上までの高さの比から【案】
const boxBody = (base, px) => (foot, box) => () => { const q = { ...BASE, ...base() }, own = (q.hStand - q.hip[1]) / px, tall = own + q.head / px, v = (foot + box[3]) / tall;
  return Object.assign(grown(tall * foot / own, base, px), pxLen({ box, head: box[3] }, px), { M: B.M * v ** 3, gyr: B.gyr * v }); }, lyHull = (...a) => boxBody(leynosOverrides, LY_PX)(...a), vHull = (...a) => boxBody(() => ({}), PXM)(...a);
// 盾持ち（種類 1A）：逆関節。寸法は調整画面で決めた関節から：股関節 (8.5,11.5)、膝 (2.5,20.5)、足首 (12.5,28)、足裏 31.5、かかと 4.5、つま先 31。重心→股関節 (-8.5,-18.5) px（原作の絵の配置）。跳ぶ力は VK_JUMP
// 種類 1A の盾は胴体に固定。e1ashield の左上は重心から前 8・上 5 px。
// 16×32 px のうち後ろ半分は取り付け部。胴体の外に出た板だけで弾を受ける。
function walkerOverrides() { return pxLen({ guardBox: [16, -27, 24, 5].map(v => v * PXM), thigh: 10.81, shin: 12.5, ankle: 3.5, legMax: 23, lAir: 26.23, hip: [-8.5, -18.5], hStand: 20, hMove: 18.67, hCrouch: 16, hRollB: 15.33, hMin: 13.33, hLift: 24, knee: -1,
  toe: 18.5, heel: 8, box: [-16, -16, 16, 16] }, PXM); }
// レイノス自機（AS-5E3）：絵の 1 px ＝ 19 cm（ヴァルケンの絵とは別の縮尺。ユーザーの決定 2026-11-30）。値は m で書く（PXM では動かさない）。
// 関節は調整画面の値（体の絵の中の座標）：股関節 (17,18.5)、膝 (19,23.5)、足首 (16,29)、足裏 32、かかと 10、つま先 25、重心 (15,10)、重心→股関節 (−1,−9)。「一応これで」＝歩かせてから見直す前提
// 腕・噴射口・質量はまだ決めていないので、ヴァルケンの自機の値のまま（仮）。腰の高さの類は、脚の長さの比でヴァルケンの値から直す
//  胴体（設計の見直し 66）：頭は絵の上の端（重心の 10 px 上）、箱はヴァルケンの箱と絵の比から。銃口は原作より 0.9 m 高いまま：下げると反動の線が重心の下を通り、撃つたびに回って倒れる（転倒が 9 倍になった）
const LY_PX = 0.19;
const L2_PX = 0.16;
const L2_CRUISE = 4 * L2_PX * 60; // 無重力の通常速度 [m/s]
const L2_ACCEL = .375 * L2_PX * 3600; // 通常噴射の目標加速度 [m/s²]
const L2_COAST = 4 / 256 * L2_PX * 3600; // 無重力で方向を離した軸を逆噴射で減速する上限 [m/s²]。
// レイノス2 の縮尺（試作 549）：全高を立ち絵でそろえる（ユーザーの決定 2026-11-30。6.0 m）。自機の立ち絵は、基準の機体 1 で足の裏から頭まで 37 px（機体により 35〜39。実：romtools/leynos2_body_art.py）なので、6.0 ÷ 37 ＝ 0.16 m。レイノス2 の値（機体の寸法と速さ・武器・爆発・単位の表 GAME_U.l2）はどれもここから引く
// レイノス2 の自機（AS-7ES）の寸法：立ち姿の絵の px（実。関節は page.html の MECH_ART の l2b と同じ点）。股関節 (20,28)・膝 (24.5,34)・足首 (19,41.6)・足の裏 45.6・重心 (20,20.4)・頭の先 8（上半身の絵の左上から）。
//  足首の高さは 4 px【案】：絵からは 4〜5 px と読める。5 px だと、膝を深く曲げたまま足首の範囲（60 度）を使い切り、原作の歩きの速さに届かない（16.8 → 6.7 m/s）。4 px なら脚の長さが 2.70 m で、ヴァルケンと同じになる
//  胴の箱の横と下・足先・かかと・質量・噴射口は、ヴァルケンの自機の m の値のまま【案】（レイノスと同じ）。腰の高さの類は、脚の長さの比で直す
function l2Overrides() {
  const px = L2_PX, th = Math.hypot(4.5, 6) * px, sh = Math.hypot(5.5, 7.6) * px, r = (th + sh) / (BASE.thigh + BASE.shin), o = {};
  for (const k of ['hMove', 'hCrouch', 'hRollB', 'hMin', 'hLift', 'lAir', 'stepThr', 'jPrep', 'hDip', 'hDipB', 'rollHalf', 'legR']) o[k] = BASE[k] * r;
  // 水平の PR-AT2 は足元から前30・上24 px（原作）。肘から銃口まで前34・上5、構えの引き2を戻すと肘は後ろ2・上19。
  // 上腕は絵の肩中心から肘まで10 px と推定。重心の高さ25.2に対し、肩は 19 + 10 − 25.2 = 3.8 px 上。
  return Object.assign(o, pxLen({ ankle: 4, hip: [0, -7.6], hStand: 17.6, head: 12.4, uArm: 10 }, px), { armRoot: [-2 * px, 3.8 * px], thigh: th, shin: sh, legMax: (th + sh) * 0.992, artPx: px, artCom: [-1.6, 25.2], l2Arm: true });
}
function leynosOverrides() {
  const px = LY_PX, th = Math.hypot(2, 5) * px, sh = Math.hypot(3, 5.5) * px, r = (th + sh) / (BASE.thigh + BASE.shin), o = {};
  for (const k of ['hMove', 'hCrouch', 'hRollB', 'hMin', 'hLift', 'lAir', 'stepThr', 'jPrep', 'hDip', 'hDipB', 'rollHalf', 'legR']) o[k] = BASE[k] * r;
  return Object.assign(o, pxLen({ ankle: 3, toe: 9, heel: 6, hip: [-1, -9], hStand: 13.5, box: [-7.2, -9.9, 7.2, 6.7], head: 10 }, px), { thigh: th, shin: sh, legMax: (th + sh) * 0.992, artPx: px });
}
// ガンハザードの熟練度：原作は、使いこむほど武器と機体が強くなる。育成は入れないので、どれも 50%（p ＝ 64。上限の 100% は 128）で止めておく【案】。原作を測った状態（デバッグ画面）と同じ
//  倍率（$C4:0B0D〜0B5E。読＋実：ghscale.py。端数は切り捨て）：威力と耐久 1/2 ＋ p/256、弾の数 1 ＋ p/512、待ち時間 1 − p/512
const GHSKILL = (p => ({ pow: v => Math.floor(v / 2) + Math.floor(v * p / 256), more: v => v + Math.floor(v * p / 512), less: v => v - Math.floor(v * p / 512) }))(64);
// ガンハザードの自機 5 機（docs/GUNHAZARD.md）：1 px はヴァルケンと同じ 14 cm【案】（絵の高さと設定の全高からは 12.7〜14.0 cm）。小さい順の番号 → 値
//  name 名前、hp 耐久力の始めの値（文献）、kg 重さ（文献）、tall 立ち絵の高さ（px。romtools/gunhazard.py heights。実）、jump 原作で跳ぶ速さ（px／f。実）と [跳ぶ力, 短く押した時の溜めの深さ m]（tools/fit_jump.js）
//  com 立ち姿の重心の高さ（足の裏から px。全高の 2/3【案】）、at 足の裏のまん中から見た股関節の横（px）
//  leg 脚の絵の関節 [股関節, 膝, 足首, 足の上の端の行, 足の裏の行, かかとの横, つま先の横]、arm 腕の絵の [肩, 肘, 銃口, 肘から先の始まる横]（どれも絵の px。立ち絵を見て決めた【案】）、put 部品の左上 [体, 腕]（足の裏のまん中から [右, 下] px。実：romtools/gunhazard_art.py）
//  絵の切り分け（tools/add_gunhazard_art.py）と画面の置き方（page.html の MECH_ART）も、この表から引く
//  subs：特殊武器の枠の数（読。機体の記録（表 $C2:E69B）の ＋54）
//  plate：構えた盾の箱（読 $C2:E9E2。原作の体の中心から前へ [始め, 終わり]、床から [短い盾の下端, 上端] px）。長い盾は床まで届く。guardF：押してから盾の箱が出るまでの f [ふつうの盾, 速い盾] と、離してから消えるまでの f（実。ghshield.py）
//  swing：殴る動き（読。機体の記録が指す $C4 の表と、絵の頭の命令 08。romtools/scratch/verify/ghknuckle.py）。1 行 [続く f, 絵の番号（無ければ立ち姿）, 拳の横, 縦（plate と同じ測り方 px）]。拳の置き場のある行だけ、当たりがある
const GHBODY = {
  1: { name: 'ハービーG', hp: GHSKILL.pow(500), subs: 1, kg: 3600, tall: 36, jump: [3.5, [8.5, 0.054]], com: 24, at: -2, leg: [[6, 1], [12.5, 6], [7, 12], 13, 16, 1, 14], arm: [[6, 4], [6, 12], [21, 11.5], 10], put: [[-20, -46], [-10, -32]], plate: [10, 27, 12, 42], guardF: [9, 5, 10], swing: [[1], [1, 0], [1, 1, 28, 20], [5, 2, 36, 20], [1, 2], [2, 1], [3, 3], [4, 0]] },
  2: { name: 'スティンガー', hp: GHSKILL.pow(1000), subs: 2, kg: 5500, tall: 39, jump: [3.6875, [8.9, 0.194]], com: 26, at: 0.5, leg: [[6.5, 5], [12.5, 12], [6.5, 19.5], 18, 24, 1, 16], arm: [[9.5, 5], [8.5, 12.5], [27, 10], 12], put: [[-16, -45], [-6, -33]], plate: [15, 31, 16, 49], guardF: [9, 5, 12], swing: [[1], [1, 0, 39, 24], [5, 1, 49, 26], [1, 1], [3, 2], [3, 0], [3, 3], [1]] },
  3: { name: 'シルヴァファング', hp: GHSKILL.pow(2000), subs: 3, kg: 6400, tall: 43, jump: [3.8125, [8.9, 0.302]], com: 29, at: -2.5, leg: [[7.5, 5], [13, 13], [6, 22], 21, 27, 0, 14], arm: [[6.5, 5], [6.5, 12.5], [26, 9.5], 11], put: [[-22, -48], [-12, -38]], plate: [13, 32, 16, 51], guardF: [10, 6, 15], swing: [[1], [1, 0, 31, 30], [5, 1, 46, 30], [1, 1], [3, 2], [3, 0], [3, 3], [1]] },
  4: { name: 'ナイトマスター', hp: GHSKILL.pow(4000), subs: 4, kg: 6700, tall: 47, jump: [4, [8.4, 0.218]], com: 31.5, at: 1.5, leg: [[8, 2], [14, 9.5], [6, 20.5], 20, 25, 0, 15.5], arm: [[7.5, 5], [7, 13], [26, 10.5], 11], put: [[-18, -52], [-6, -38]], plate: [17, 34, 19, 55], guardF: [10, 6, 14], swing: [[1], [1, 0], [1, 1, 40, 32], [5, 2, 55, 33], [1, 2], [2, 3], [2, 1], [2, 4], [2, 0], [1]] },
  5: { name: 'ドラグーン', hp: GHSKILL.pow(8000), subs: 6, kg: 8000, tall: 51, jump: [4.125, [9.5, 0.334]], com: 34, at: -1, leg: [[8, 3], [13.5, 12], [6, 22], 21, 27, 0, 15.5], arm: [[6.5, 5], [7, 13], [27, 9.5], 11], put: [[-20, -52], [-12, -43]], plate: [6, 23, 12, 55], guardF: [9, 6, 15], swing: [[1], [1, 0], [1, 1, 31, 28], [1, 2, 43, 31], [5, 3, 56, 32], [1, 3], [3, 2], [2, 4], [2, 1], [2, 5], [2, 0], [1]] } };
//  原作の跳ぶ高さ [短く押す, 押し続ける]（px）：重さ 0x2600/65536 px／f²、押している間の上りは半分（実）。どちらも 1 フレームずつ足した和
const ghRise = v => [1, 0.5].map(k => v * v / (2 * k * 0x2600 / 65536) + v / 2);
// 寸法は立ち姿の絵から。腰の高さの類は立つ高さの比、伸ばした脚の長さの類は脚の長さの比、胴の箱・噴射口・歩幅は全高の比でヴァルケンの値から直す。重さは文献の値、回りの半径は全高の比
function ghOverrides(n) {
  const Q = GHBODY[n], px = PXM, [hip, knee, ank, , sole, heel, toe] = Q.leg, [sho, elb, muz] = Q.arm, th = Math.hypot(knee[0] - hip[0], knee[1] - hip[1]), sh = Math.hypot(ank[0] - knee[0], ank[1] - knee[1]);
  const stand = sole - hip[1], leg = (th + sh) / (BODY.thigh + BODY.shin), high = stand / BODY.hStand, size = Q.tall / (BODY.hStand - BODY.hip[1] + BODY.head), at = p => [Q.put[1][0] + p[0] - Q.at, -Q.put[1][1] - p[1] - Q.com], o = {};
  const by = (k, names) => { for (const v of names) o[v] = Array.isArray(BASE[v]) ? BASE[v].map(q => q * k) : BASE[v] * k; };
  by(high, ['hMove', 'hCrouch', 'hRollB', 'hMin', 'jPrep', 'hDip', 'hDipB']); by(leg, ['hLift', 'lAir', 'stepThr', 'rollHalf']); by(size, ['legR', 'box', 'noz', 'bp', 'st', 'gyr']);
  return Object.assign(o, pxLen({ thigh: th, shin: sh, legMax: (th + sh) * 0.992, ankle: sole - ank[1], heel: ank[0] - heel, toe: toe - ank[0], hip: [0, stand - Q.com], hStand: stand, head: Q.tall - Q.com, sho: at(sho), uArm: elb[1] - sho[1], fArm: muz[0] - elb[0], gunUp: elb[1] - muz[1] }, px),
    { M: Q.kg, mFoot: B.mFoot * Q.kg / B.M, artPx: px, guardF: Q.guardF, swing: Q.swing.map(([f, ...r]) => [f, ...r.slice(0, 1), ...(r.length > 1 ? [[r[1] - Q.at, r[2]]] : [])]), plates: [Q.plate[2], 0].map(low => [[Q.plate[0] - Q.at, low, Q.plate[1] - Q.at, Q.plate[3]]]) });
}
let SUIT_HIPX = 2; // 股関節の横 [px]。 逆関節。寸法は調整画面で決めた関節から：股関節 (16.5,6)、膝 (5.5,15)、足首 (13.5,21)、足裏 25、かかと 1、つま先 28
// ── 機体の値の組（PSETS）──
// 物理の計算はどの機体も同じ step() を使い、機体ごとの値の組は機体が m.P に持つ（段階 3）。自機も敵も newWorld(組) で組の複製を持つ。値の組は、この表 PDEF の 1 行ずつから作る（setWorld のたびに作り直す）：
//   from：もとにする組（その組の値を全部写す）。無ければ基準の値（setWorld が B から作った BASE）
//   o：寸法などの上書き（関数。基準の値が BASE に入った状態で呼ぶ）
//   walk：歩きの最高速 [原作の px／フレーム, 絵の 1 px の長さ m]（ユーザーの決定 2026-12-04：作品ごとに原作の比で変える。試作 175）
//   jump：[脚の力 fJump（機体の地球上の重さの倍数）, 短く押した時の溜めの深さ m]。押し続けた時の深さ jDeep は、しゃがんだ姿勢まで（hStand − hCrouch）。数 1 つなら、いつも jDeep まで溜める機体（原作で跳ぶ速さが 1 つの敵と味方）。
//     両脚で支える力の上限 fLeg2 は、基準の値と fJump の大きい方。片脚の fLeg1 は基準の機体と同じ割合
//   zg：無重力で押す加速 [原作の px／フレーム², 1 px の長さ]。主噴射は変えない。省けば基準の 27 m/s²（ヴァルケンとレイノス2。原作は 33 G・19 G の即応型で、決定「無重力は噴射による慣性で作る」に合わないので使わない。レイノスは原作も慣性で動く。検証 308、設計の見直し 66）
//   zgTop：無重力で、押し続けて出す最高速 [[横, 縦]（原作の px／フレーム）, 1 px の長さ]。着いたら、その向きの噴射を止めて惰性で進む（決定 2027-01-01。$1D2E、検証 308。プ＋実）。省けば限り無し
//   dashJump：[ダッシュから跳ぶ高さ, 立って跳ぶ高さ]（px。どちらも [短く押す, 押し続ける]）。比にして、車輪から跳ぶ時の跳ぶ勢い（下の legE）に掛ける。省けば同じ高さ（ヴァルケン・レイノスは実機でも同じ。検証 327.4）
// 跳ぶ高さ（ユーザーの決定 2026-12-16：本物の重力のもとで、原作の高さに合わせる。設計の見直し 65）：短く押す・押し続ける。ヴァルケン 34.0・96.2 px ＝ 4.8・13.5 m、レイノス 26.3・71.3 px ＝ 5.0・13.5 m（検証 327.4）、
//  レイノス2 94.4・183.1 px ＝ 15.1・29.3 m（1 px ＝ 0.16 m。検証 328.2）。敵と味方は原作の跳ぶ速さから（VK_JUMP・LY_JUMP）。どれも tools/fit_jump.js で求める
// 歩きの最高速は、どの組も原作の px／フレーム × 1 px の長さ（walk）。ヴァルケンの自機は 1.125 px／フレーム（表 $83:83C4）＝ 9.45 m/s（2026-12-16 案 C）
// ヴァルケンの敵の跳ぶ力：[原作の跳ぶ速さ（px／フレーム。値の組の ＋16。検証 115.1。プ＋実）, 試作の跳ぶ力]。LY_JUMP と同じ形（求め方も同じ tools/fit_jump.js）
//  2 つ目が [跳ぶ力, 溜めの深さ m] の行は、同じ体の機体と同じ力で、浅く沈んで跳ぶ（v102 は v54 と同じ体で、跳ぶ速さが半分。力を弱めると、蹴り終わるまでが 50 f と長い。原作は押した f に浮く）
const VK_JUMP = { suit: [4.10, 11.3], walker: [4.10, 7.4], s3walk: [3.10, 12.8], v18: [4.10, 9.9], v50: [4.10, 6.8], v54: [4.10, 9.9], v102: [2.10, [9.9, 0.082]], v104: [4.10, 5.9], v88: [3.5, 8.2], v110: [3.5, 4.6] };
// レイノス2 の歩く敵（R1・別種・強い機体）：[いちばん速い初速 px/f（検証 236.2・431.1。プ＋実）, 跳ぶ力]。低い跳びは、操縦が高さを渡す（step の入力 rise）
const L2_JUMP = { l2r1: [6, 25.1] };
// ヴァルケンの人型の敵の歩き（原作の種類の番号。px／フレーム。ROM の型の表の ＋14 の語 ÷256。解析の検証 9 章）：12（場面 10。組 $83:A0C5。耐久力が半分より下で歩くときだけ使う。検証 12.2）・30 中ボス・32・36・38（場面 7。表 $83:A093）、66・68・6C（場面 12・13。表 $83:C342・$83:C3B2・$83:C1E9）。
//  4 つの数は [平らな所, 坂を上る時：ゆるい坂 1/2, 45 度, 急な坂 2]（組の ＋0E〜＋14 の語 ÷256。`$82:A20D` が、坂を上る向きの時だけ坂の段で選ぶ。下りは平らな所と同じ。検証 113.3、設計の見直し 128）。数 1 つなら坂でも同じ
const VK_WALK = { 0x10: [0.5, 0.4375, 0.375, 0.3125], 0x1A: [0.375, 0.3125, 0.25, 0.25], 0x52: [0.75, 0.625, 0.5, 0.375], 0x12: [1.125, 1, 0.375, 0.1875], 0x30: [0.625, 1, 0.875, 0.875], 0x32: [0.375, 0.375, 0.375, 0.375],
  0x36: [0.75, 0.375, 0.1875, 0.1875], 0x66: [1.1875, 0.375, 0.1875, 0.1875], 0x68: [1.5, 1.375, 1.1875, 1.1875], 0x58: [1.75, 0.625, 0.5, 0.375], 0x6E: [1.75, 0.4375, 0.375, 0.3125] };   // 鍵は原作の種類の番号を 16 進で書く（文書と同じ見た目。値の組の名前は 10 進のまま：v50 ＝ 0x32。検証 114 の案）
//  VK_TALL：種類 10 と大きさの違う機体の全高（絵の px。足の裏から頭の上まで。romtools/valken_suits.py・検証 558.1。実）。52 のほかは膝が前なので、形は自機と同じ
const VK_TALL = { 0x12: 31, 0x36: 31, 0x66: 31, 0x32: 45, 0x68: 52, 0x6E: 50, 0x52: 26 };
const NAMED = [0x10, 0x1A, 0x52];   // 名前のある行（suit・walker・s3walk）を持つ種類
//   dashJet：宙で方向を押して、背中と肩の噴射で出せる横の速さ [原作の px／フレーム, 1 px の長さ, 離した後（0：止まる、1：惰性で進む、2：惰性で進み、dashJet より速い分は落とす）]。噴射のある機体は、自機も敵も味方もみな持つ（作品の値を受け継ぐ。人だけは無い）。速まる強さは、機体の値 zgA（無重力で押す加速）
//     作品の値は原作の自機から（aircontrol.py・l2airrelease.py・gunhazard.py air。実）。ヴァルケンは原作では 2（ダッシュ跳びが 28 f で 1.5 へ落ちる）だが、噴射で自分から遅くなる理由が無いので 1
const LY_AIR = [1.25, LY_PX, 1], L2_AIR = [1, L2_PX];
const PDEF = {
  valken: { walk: [[1.125, 0.875, 0.75, 0.5], PXM], jump: [10.5, 0.235], dashJet: [1.5, PXM, 1] },                                           // AS-117A ヴァルケン（自機。原作の型式は ASS-117A。docs/WORLD.md 5.3）：基準の値。歩きは原作の 1.125 px／フレーム
  suit: { from: 'valken', o: suitOverrides, walk: [VK_WALK[0x10], PXM], jump: VK_JUMP.suit[1] },             // 人型の敵メカ（原作の種類 10）
  walker: { from: 'valken', o: walkerOverrides, walk: [VK_WALK[0x1A], PXM], jump: VK_JUMP.walker[1] },       // 盾持ち（種類 1A）
  s3walk: { from: 'suit', o: vSized(VK_TALL[0x52], suitOverrides), walk: [VK_WALK[0x52], PXM], jump: VK_JUMP.s3walk[1] },          // ステージ3 の脚の多い敵（種類 52。解析 81）：歩きは原作の 0.75 px／フレーム。体は種類 10 と同じ形を、絵の高さに合わせる【案】
  leynos: { from: 'valken', o: leynosOverrides, walk: [[1.125, 1.125, 1.125, 0.6], LY_PX], jump: [13.0, 0.263], dashJet: LY_AIR, zg: [0xD55 / 65536, LY_PX], zgTop: [[0x17000 / 65536, 0x14000 / 65536], LY_PX] },   // レイノスの自機（AS-5E3）：歩きは原作の 1.125 px／フレーム（解析 01）
  l2: { from: 'valken', o: l2Overrides, walk: [1.75, L2_PX], jump: L2BODY[1][4], dashJet: L2_AIR },       // レイノス2 の自機（AS-7ES LEYNOS 2）：歩きは原作の 1.75 px／フレーム（解析 04）。寸法は上の l2Overrides
};
for (const k in VK_WALK) if (!NAMED.includes(+k)) PDEF['v' + k] = { ...(VK_TALL[k] ? { from: 'valken', o: vSized(VK_TALL[k], () => ({})) } : { from: 'suit' }), walk: [VK_WALK[k], PXM], jump: (VK_JUMP['v' + k] || VK_JUMP.suit)[1] };   // 場面 10 の種類 12 はふだん横に歩かず（考える処理 $84:9A7A が横を押さない）、耐久力が半分より下になると種類 10 と同じ歩き方で歩き、1.125 で頭打ち（実。検証 12 章・12.2）
for (const k in LY_WALK) PDEF[k] = { from: 'valken', o: leynosOverrides, walk: [LY_WALK[k], LY_PX], jump: LY_JUMP[k] && LY_JUMP[k][1], dashJet: [[].concat(LY_WALK[k])[0], LY_PX, 1] };   // レイノスの敵と味方。宙の最高速は、自機と違って歩きと同じ（値の組の ＋$A を、宙の処理 $CEFC も $D36C で見る。プ＋実）
PDEF.lydrop.o = () => { const b = leynosOverrides(), o = grown(16, () => b, LY_PX); return Object.assign(o, { tSwing: B.tSwing * o.thigh / b.thigh, stepThr: b.stepThr }); };
//   lydrop：運ばれてきて落ちる小さい機体（全高 16 px。形は自機と同じ【案】）。歩く速さは大きい機体と同じ（原作の値）で脚だけ短いので、1 歩の時間も脚の長さの比で短くする（しないと、急な下り坂で足が間に合わずに倒れる）
//   flies：重さのある所を、無重力と同じ 3 基の噴射で水平のまま飛ぶ機体（世界の欄 fly と同じ）。噴射の強さは、acc に重さを支える分を足す
// 浮く機体（段階 4）：噴射は尽きない（敵と味方の機体はどれも。stepSuit）
PDEF.lyfloat = { from: 'lysuit', flies: 1, o: lyHull(16, [-15, -14, 15, 8]), acc: [0x680 / 65536, 0, LY_PX] };   // 浮いて撃つ敵（原作 $A93C・$2EFE。箱 $BDA4 の 14 番。床を見る点は中心の 16 px 下。leynos.js の FLOAT）
const TURN16 = 2 * Math.sin(Math.PI / 16) / 16;   // 1 px／f で飛びながら 16 f に 1 段（16 方位）向きを変えるのに要る加速（px／f²）：速さの変わり 2 sin(11.25°) を 16 f で
for (const [k, ax] of [['lyzgace', 0x0F00], ['lyace5', 0x0E00]]) Object.assign(PDEF[k], { glide: 1, acc: [ax / 65536, 0x1587 / 65536 / 2, LY_PX, 0x1587 / 65536] });   // glide：跳んで主噴射を止めている間も、宙の最高速まで横へ進む。 宙に居続ける機体（無重力でも動く機体と、5 面目の強い機体）：横は組 $D174・$D13C の加速、上へは重力の 1.5 倍で噴く（$50E4〜$5112・$500E〜$5018。重さを引いて 0.5 倍）。検証 354.3・537.3
// 無重力で推進器で動く機体（leynos.js の zg）：縦横の加速は、原作の値の組の ＋$20（px／f²。検証 599.1。プ＋実）。lyzg 敵の機体、lyzgally 味方、lyzgfast 無重力でも動く機体と隊長の機体、lyzgrival 8b の隊長の機体
for (const [k, a] of [['lyzg', 0x700], ['lyzgally', 0x320], ['lyzgfast', 0x900], ['lyzgrival', 0x850]]) PDEF[k] = { from: 'lysuit', zg: [a / 65536, LY_PX] };
PDEF.lydrift = { from: 'lysuit', o: lyHull(8, [-8, -8, 8, 8]), acc: [TURN16, TURN16, LY_PX] };   // 浮く砲台（原作 $5A6C・$5A34。検証 314.3。leynos.js の DRIFT）
PDEF.lymech.dip = 0.807;   // 両脚の出力内で原作の高さ 50.6 px に届く溜め [m]（foejumpfit_proto.js）
PDEF.lymech.acc = [0.25, 0.25, LY_PX, 0x1587 / 65536];   // 6c の番人：倒れたあと飛び去る時の噴射（$3C82。検証 452.1。leynos.js の mechFly）。横は、原作では始めから 2 px／f で加速の値が無いので、上と同じにした【案】
PDEF.lyguard = { from: 'lysuit', o: lyHull(8, [-16, -8, 16, 8]) };   // 3 面目の護衛（箱は 8 番）
PDEF.lyhop.o = lyHull(12, [-16, -8, 16, 8]);   // 跳ねる敵（箱は 8 番。床に触れるのは中心の 12 px 下。leynos.js の HOP）
PDEF.lymech.o = lyHull(33, [-20, -14, 20, 15]);   // 6c の番人：箱は足もとから 48 px・横 ±20 px（$3620）。脚で立つので、胴は箱の上の 29 px
PDEF.lylob.o = lyHull(19, [-12, -13, 12, 9]);   // 山なりの弾の機体：箱は足もとから 28 px・横 ±12 px。別の型は 26 px・±16 px
PDEF.lylob2.o = lyHull(18, [-16, -12, 16, 8]);
PDEF.lywalk.o = PDEF.lywalk2.o = lyHull(23, [-17, -10, 17, 11]);   // 脚で歩く敵（$544E）：箱は足もとから 34 px・横 ±17 px
PDEF.lyhop.acc = [0x500 / 65536, 0.125, LY_PX];   // 跳ねる敵の浮く段（$3060。検証 453.2。leynos.js の HOP）
PDEF.lyflyally = { from: 'lyally', o: lyHull(10, [-10, -10, 10, 10]), acc: [0xB00 / 65536, 0.25, LY_PX] };   // 飛ぶ味方（原作 $A65C。箱は 10 番）：横 0.043（$2B52）、地形の近くで上へ 0.25 px／f²（$2BFA）
// ヴァルケンのステージ2 の決まった動きの機体（段階 4。種類の番号を 10 進で。体は人型の敵 suit）。噴射は原作の加速から（いちばん大きい横・縦。px／f²）：
//  30（$1E ミサイルを撃つ敵。同じ寄せる式 $E6AF で動く場面 5 の味方も）：去る時 0.0625（寄せる $E6AF と撃つときの縦 ＋4 は速さを直に置く）。34（$22 回り込んで撃つ敵）：去る時 0.1875、寄る表 $83:9B3A の縦の戻す 0x3000（0.1875）。
//  40（$28 後ろから体当たりする敵）：横は去る時 0x2000（$82:AEEE。表 $83:9CC4 の戻す 0x1800 より大きい）、縦は同じ表の戻す 0x2800
//  48（$30 場面 7 の中ボス。検証 115.2・431.2）：宙でいつも効く持ち上げ 0x0800 と、跳ぶを押す間の噴射 0x2800（vscene.js の LIFT30 がしぼりで分ける）。重さ 0x2600 を引いた残りを、原作の重さとの比で
//   体（試作 600。絵 romtools/valken_boss7.py・箱 $83:A4EA。プ＋実）：ふつうの機体の 2 倍ほどの大型機。物の位置（重心に置く）が足もとから 64 px 上なので、種類 10 の形を 2 倍にし、胴は原作の撃たれる箱（±48・±32 px）、頭の上の端は絵の 55 px 上。
//    しゃがむ深さは、始めの体の低さ 15 px（表 $83:A530 の縦 ＋5 → −10）。重さと足は体積の比の 8 倍、回りの半径は 2 倍【案】
const big30 = () => { const o = vSized(2 * 48.5, suitOverrides)(), px = pxLen({ box: [-48, -32, 48, 32], head: 55 }, PXM); return Object.assign(o, px, { hCrouch: o.hStand - 15 * PXM, hMin: o.hStand - 17 * PXM }); };   // 48.5：種類 10 の全高（足の裏から腰 19 ＋ 腰から重心 13 ＋ 頭 16.5 px）
Object.assign(PDEF.v48, { o: big30, acc: [null, (0x0800 + 0x2800 - 0x2600) / 65536, PXM, 0x2600 / 65536] });
// 110（場面 14）。突進中は $83:C768 の値に差し替え、3.5 px/f を超えると減速する（$82:A269、v14rush.py）。
PDEF.v110.dash = PDEF.v110.dashJet = [3.5, PXM];   // 宙でも横へ押し、同じ速さまで速まる（v14push.py）
PDEF.v30 = { from: 'suit', acc: [0.0625, 0.0625, PXM] };
PDEF.v34 = { from: 'suit', acc: [0.1875, 0.1875, PXM] };
PDEF.v40 = { from: 'suit', acc: [0x2000 / 65536, 0x2800 / 65536, PXM] };
// レイノス2 の人型の味方（段階 4-1。検証 138〜140）：体は自機の組 l2【案】。歩き・速く（車輪で走る【案】）は原作の px／f、噴射は「噴射で上がる」段の加速（横 3/16、上へ R26 系 1/16・R32 2/16。空の段は airK の時間で進むので κ² 倍。原作の重さは共通の落ちる処理の 3/16）。燃料は無限（原作の噴射に限りが無い）
// accBoth：噴射で上がる段が横と上を同じ拍に速める（thrustFromAcc の both。設計の見直し 50）。
// cobra：武器 S-COBRA を使える機体（原作は機体の番号 3 だけ。検証 299.4。プ＋実）
// spike：滑り止めの足。滑る床でも滑らない。原作の床の材質の倍率は自機だけが読む（検証 364.2）ので、レイノス2 の人型の敵と味方に付ける【案】（設計の見直し 80）
PDEF.l2hum = { from: 'l2', walk: [22 / 16, L2_PX], dash: [126 / 16, L2_PX], acc: [3 / 16, 1 / 16, L2_PX, 3 / 16], accBoth: 1, spike: 1 };
// 任務 1・2・4 の歩く機体 R1（別種も）と、任務 4 の強い機体 R2：歩き 10/16・12/16、走り 40/16・48/16 px／フレーム（検証 143・144。プ＋実）
//  寸法【案】：脚の関節が絵から読めない（膝が腿の絵の中に隠れている）ので、形は種類 10 と同じにして、全高を立ち絵 36 px・43 px に合わせる（検証 507.2）
//  低い姿で滑る（low）：撃たれる箱の上の端が 39 → 32 px に下がるのは、R1・別種・R2（試合の 2 人目も）だけ。ほかの人型は箱が替わらない（検証 531.3。プ＋実）
const L2LOW = [7, L2_PX];
PDEF.l2r1 = { from: 'suit', o: suitSized(36, L2_PX), walk: [10 / 16, L2_PX], jump: L2_JUMP.l2r1[1], dash: [40 / 16, L2_PX], dashJet: L2_AIR, low: L2LOW, spike: 1 };
PDEF.l2r2 = { from: 'suit', o: suitSized(43, L2_PX), walk: [12 / 16, L2_PX], dash: [48 / 16, L2_PX], dashJet: L2_AIR, low: L2LOW, spike: 1 };
PDEF.l2hum32 = { from: 'l2', walk: [10 / 16, L2_PX], dash: [64 / 16, L2_PX], acc: [3 / 16, 2 / 16, L2_PX, 3 / 16], accBoth: 1, spike: 1 };
// 任務 3 の試合の相手（段階 4-2。検証 208〜210 章）：1 人目（R14 の地面の段）・2 人目・3 人目・5 人目の機体。4 人目は l2hum と同じ値（歩き 22/16、滑り 126/16、噴射の縦 1/16）
// R14 の地上機。装甲の幅は原作の当たり判定 24 px（任務3・6で共通）。上下は脚と胴を分ける。
PDEF.l2duel1 = { from: 'l2', o: () => ({ box: [-12 * L2_PX, BASE.box[1], 12 * L2_PX, BASE.box[3]] }), walk: [12 / 16, L2_PX], dash: [46 / 16, L2_PX], acc: [3 / 16, 1 / 16, L2_PX, 3 / 16], accBoth: 1, spike: 1 };
PDEF.l2duel2 = { from: 'l2', walk: [12 / 16, L2_PX], dash: [48 / 16, L2_PX], low: L2LOW, acc: [3 / 16, 1 / 16, L2_PX, 3 / 16], accBoth: 1, spike: 1 };   // 2 人目（検証 31・230：歩き 12/16、速く 3 px／f。噴射は使わない）
PDEF.l2duel3 = { from: 'l2', walk: [10 / 16, L2_PX], dash: [44 / 16, L2_PX], acc: [3 / 16, 1 / 16, L2_PX, 3 / 16], accBoth: 1, spike: 1 };
PDEF.l2duel5 = { from: 'l2', walk: [22 / 16, L2_PX], dash: [126 / 16, L2_PX], acc: [3 / 16, 3 / 16, L2_PX, 3 / 16], accBoth: 1, spike: 1 };
// 噴射の燃料（1 で満タン）。使い切るまで fuelT 秒・地上で戻る fuelRe 秒・空中で離している間に戻る fuelAir 秒（無限なら戻らない）・fuelHot：使い切ると満タンに戻るまで噴けず、その間に戻る秒（0 ならこの決まり無し）。
//  ヴァルケン・レイノスは原作の値（検証 304。プ＋実）：力を出すフレームで 101 続き、着地するとすぐ満タン（fuelRe 0）、空中では戻らない（ユーザーの決定 2026-12-22「原作に合わせる」）。燃料は自機だけの決まり：敵と味方の機体は噴射の残りを持たず、尽きない（原作と同じ。検証 324.4・435.4。stepSuit が置く）。敵の機体を自機として使う時は、作品の自機と同じ値。レイノス2 の自機は原作の「熱」（検証 301・302.1。プ＋実）：熱 0〜12544 を 1 − 燃料 と読む。heat：1 f の [増える, 冷める 地上, 空中, 過熱中]（機体の表の欄 [22]・[21]・[20]・[24]）。
//  速く落ちている間の「力 2 倍・熱 3 倍」は、入れない（主噴射の強さを変えない決定）
const L2HEAT = { max: 12544, 0: [88, 56, 8, 16], 1: [80, 64, 12, 24], 2: [64, 96, 16, 96], 3: [16, 8, 4, 2], 4: [64, 80, 24, 32], 5: [76, 80, 12, 40], 6: [88, 72, 8, 32], 7: [64, 96, 24, 128] };
const l2Dash = n => { const [v, pct, back] = L2BODY[n][6]; return [v * pct / 100, L2_PX, back * pct / 100]; };
PDEF.l2.dash = l2Dash(1); PDEF.l2.heat = L2HEAT[1]; PDEF.l2.dashJump = [L2BODY[1][5], L2BODY[1][3]];
for (const n in L2BODY) PDEF['l2b' + n] = { from: 'l2', walk: [L2BODY[n][1], L2_PX], dash: l2Dash(n), jump: L2BODY[n][4], dashJump: [L2BODY[n][5], L2BODY[n][3]], heat: L2HEAT[n], cobra: n === '3' };                    // レイノス2 の機体 8 機（解析 44。試作 194）
// ガンハザードの自機：歩き・ダッシュ・噴射はどの機体も同じ（romtools/gunhazard.py moves。実）。噴射で昇る加速 0.0405 px／f²。力を出すフレームで 255 続き、着地するとすぐ満ちる（gunhazard.py fuel。実）
// keen：足りない速さを詰める強さが、ほかの機体の何倍か（歩きの kv と、噴射の zgKb）。この欄のある機体は、床の上でも、歩きの速さを最後まで噴射で詰め、止まる時と引き返す時も噴く。原作の機体は、床でも宙でも 1/16 px／f² の一定の強さで、出せる速さまで速まり、同じ強さで止まる（18 f で 1.1 px／f、16 f で停止。実）ので、脚と車輪だけでは 4 倍かかる
//  lean：横へ速まる間の体の傾き [rad]（原作の自機は、飛んでも体を傾けない）。横の速さは傾きでなく噴射 dashJet で出す
const climb = v => [[1, 0.894, 0.707, 0.223].map(k => v * k), PXM];   // 坂を上る時の速さの限り（傾き 0・1/2・1・2）。定義の表の 2・4・5・6 つ目で、自機（$C2:FB0C）もどの敵も平地との比が同じ〔読・測〕。下りは落とさない
for (const n in GHBODY) PDEF['gh' + n] = { keen: 3, lean: 0.1, from: 'valken', o: () => ghOverrides(n), walk: climb(1.125), dash: [3.39, PXM], jump: GHBODY[n].jump[1], acc: [null, 0.0405, PXM, 0x2600 / 65536], dashJet: [2, PXM, 2] /* 宙で横へ押して出せる速さ。離すと惰性で進み、それより速い間は半分の強さで落ちる（gunhazard.py air。実） */, zg: [1 / 16, PXM, 2] /* 2：原作は噴いて飛ぶ間も同じ加速で横へ動くので、それを背中と肩だけで出せる余裕【案】。無重力の面は原作でまだ測っていないので、宙で横へ押す加速と同じとする【仮】 */, fuel: 255 / 60 };
// ガンハザード面 1-1 の敵（docs/GUNHAZARD.md。実）：緑の敵機 ghfoe（絵の高さ 36 px。自機の 1 番と同じ形とする【案】。走る速さ 2.8）、アーク gharc（絵の高さ約 50 px。5 番と同じ形とする【案】。床を 2.6 で走り、空では横に 0.0703 px／f² で速さを替えて飛ぶ）。噴射は無重力の面では使わない
//  敵の歩き・ダッシュ・跳ぶ高さは、原作の定義の表（gunhazardbrain.js の foes：平地の並と速い動き、跳ぶ速さ v の高さ v²／2g）の値。jump のばねの速さは、釦を足が離れるまで押した時の高さが表の高さになる値
const foeJet = (v, acc = 0x1200) => ({ keen: 3 /* 原作の敵は床でも 24〜36 f で止まる〔測〕 */, lean: BASE.boostLean, dashJet: [v, PXM], zg: [acc / 65536, PXM, 2 /* 宙で遅れて付く脚も、背中と肩だけで引く余裕 */, 1 /* 床では余裕の分まで押さない：原作の速まり方は、床も宙も同じ */] });   // 敵の宙の動き（読 $C1:EC05）：行く向きへ v px／f まで acc（定義の値。0x1200 ＝ 0.0703 px／f²）で速まり、「止まる」なら同じ強さで止まる。
// ガンハザードの敵の walk・dash は、定義の速さの表（assets/original/gunhazardbrain.js の foes）の 2 つ目＝平地の値。1 つ目は宙の値で、平地の 1.25 倍ある（宙の速さは gunhazard.js の airGo が表から読む）
//  jump の 1 つ目は脚の力（重さの何倍か）で、定義の跳ぶ速さではない。跳ぶ高さは定義の跳ぶ速さ up から決まり（gunhazard.js の rise）、脚の力は、その高さまで届くだけ要る
PDEF.ghfoe = { from: 'gh1', ...foeJet(2.625, 0x1400), walk: climb(1.9), dash: climb(2.85), jump: [5.2, 0.054] };   // 50 px
// 構えた盾の板：原作の盾の箱（当たると傷が 0 になる札 3 の箱）[前へ, 幅, 下へ, 高さ] px と、物の位置の床からの高さ cy px
const ghPlate = ([x, wide, y, tall], cy) => r => ({ guardBox: [x * PXM + r.hip[0], (cy - y - tall) * PXM - r.hStand, (x + wide) * PXM + r.hip[0], (cy - y) * PXM - r.hStand], guardDuck: 1 });
// 背 tall px の体に、構えなくてもいつも前にある板を付ける（弾の当たる箱の表に、始めから札 3 の箱がある敵）
const bearing = (plate, cy, tall) => () => { const o = grown(tall, () => ({}), PXM), { guardBox } = ghPlate(plate, cy)(o); return { ...o, guardBox }; };
PDEF.ghbru = { from: 'ghfoe', ...foeJet(2.625), o: () => ({ ...grown(47, () => ({}), PXM) }), walk: climb(1.4), dash: climb(2.1), jump: [11, 0.054] };   // 面 5-8 の殴る機体：背の高さは定義 $C2:B4CE の 47 px。速さも定義から
PDEF.ghgrd = { from: 'ghfoe', o: () => ({ ...grown(43, () => ({}), PXM) }), walk: climb(1.6), dash: climb(2.6), jump: [8, 0.054] };   // 面 5-7 の官邸の守備隊（50 px）：絵の高さ 43 px。速さと跳ぶ速さは定義 $C2:DF36
PDEF.ghgdn = { from: 'ghgrd', walk: climb(1.4), dash: climb(2.1) };   // 官邸の守備隊と同じ形の機体（46 px）。速さは定義 $C2:E002
PDEF.ghshd = { from: 'ghfoe', ...foeJet(2.625), o: ghPlate([11, 14, -27, 34], 19), walk: climb(1.4), dash: climb(2.1), jump: [8.8, 0.054] };   // 面 1-3 の盾を持つ敵機（84 px）：形は緑の敵機と同じとする【案】
PDEF.ghbig = { from: 'gh5', ...foeJet(2.625), walk: climb(1.4), dash: climb(2.1), jump: [3.4, 0.334] };   // 面 1-5c の重い機体（41 px）：絵の高さ約 50 px
PDEF.ghcan2 = { from: 'ghbig' };   // 面 2-3 の大砲の機体：絵の高さ 53 px
PDEF.ghraid = { from: 'ghbig', o: ghPlate([11, 16, -29, 36], 25), jump: [7.1, 0.334] };   // 面 2-1 の奇襲の敵（84 px）：絵の高さ 50 px
PDEF.ghgru = { from: 'ghbig' };   // 面 2-7 の太い腕の敵：絵の高さ 50 px
PDEF.ghldr = { from: 'ghraid' };   // 面 2-7 の隊長機：原作も奇襲の敵と同じ定義
PDEF.ghpor = { from: 'ghbig', jump: [6.5, 0.334], dash: climb(2.3) };   // 面 2-2 のポッドを運ぶ機体（76 px）：形は奇襲の敵と同じとする【案】。ダッシュは原作の実測（空で 2.0〜2.55、載せて 2.0）の間
PDEF.ghhop = { from: 'valken', ...foeJet(2.625, 0x1C00), o: () => ({ ...grown(29, () => ({}), PXM) }), walk: climb(1.6), dash: climb(2.6), jump: [11.9, 0.15], acc: [null, 0.0405, PXM, 0x2600 / 65536] };   // 面 1-5c の跳ぶ機体（57 px）：絵の高さ 29 px
PDEF.ghaeg = { from: 'ghbig', o: r => { const { guardBox } = ghPlate([-2, 20, -28, 54], 27)(r); return { guardBox }; }, walk: climb(1.4), dash: climb(2.1), jump: [7.5, 0.105] };   // 面 4-6 の盾の機体エイジス（54 px）。盾は構えなくても、いつも前にある（$C2:9923 の札 3 の箱）
PDEF.ghbrd = { from: 'ghbig', walk: climb(1.6), dash: climb(2.6), jump: [7.5, 0.105] };   // 面 4-2 の銃の機体（54 px）。速さと跳ぶ速さは定義 $C2:AFCE
PDEF.ghspr = { from: 'valken', ...foeJet(2.625), o: () => ({ ...grown(33, () => ({}), PXM) }), walk: climb(1.4), dash: climb(2.1), jump: [16, 0.15], acc: [null, 0.07, PXM, 0x2600 / 65536] };   // 面 4-3 の跳ぶ機体：絵の高さ 33 px。速さは定義 $C2:B506
PDEF.ghhow = { from: 'ghbig', walk: climb(1.4), dash: climb(2.1), jump: [4.4, 0.105] };   // 面 4-4 の曲射砲の機体（41 px）。速さと跳ぶ速さは定義 $C2:B17E
PDEF.ghvlt = { from: 'gh5', ...foeJet(3.56, 0x1B00), o: bearing([19, 31, -31, 49], 50, 80), walk: climb(1.9), dash: climb(2.85), jump: [5.2, 0.105] };   // 面 4-4 のヴァルチャー（102 px ＝ 14 m）：形はツェルネンコと同じとする【案】。速さと跳ぶ速さは定義 $C2:BDBF
PDEF.ghtub = { from: 'ghbig', jump: [4.9, 0.334] };   // 面 4-2 のミサイルの機体（53 px）
PDEF.ghlow = { from: 'gh5', ...foeJet(2.625), o: () => ({ ...grown(40, () => ({}), PXM) }), walk: climb(1.4), dash: climb(2.1), jump: [5.5, 0.334] };   // 面 3-1 の背の低い砲撃機（41 px）：絵の高さ 40 px
PDEF.ghgen = { from: 'gh5', ...foeJet(2.625), walk: climb(1.9), dash: climb(2.85) };   // ジェノスの機体：絵の高さ約 54 px。速さは定義 $C2:C202
PDEF.ghsak = { from: 'gh5', ...foeJet(2.625), o: ghPlate([1, 15, -26, 42], 28), walk: climb(1.45) };   // 面 4-8 の盾の博士サカタの機体：絵の高さ 54 px。歩く速さは原作の実測。いつも盾を前に出す
PDEF.ghmend = { from: 'gh5', ...foeJet(2.6, 0x1400), walk: climb(1.6), dash: climb(2.6), jump: [4.2, 0.334] };   // エミルの補給機（51 px）：絵の高さ 46 px。速さは原作の定義 $C2:DB19
PDEF.ghbom = { from: 'ghhop', ...foeJet(2.625), o: () => ({ ...grown(26, () => ({}), PXM) }), walk: climb(1.6), dash: climb(2.6), jump: [7.7, 0.15] };   // 面 6-2 の自爆する機体（18 px）：絵の高さ 26 px。速さと跳ぶ速さは定義 $C2:BBBD。形と跳ぶばねは、背の近い ghhop から【案】
PDEF.ghbis = { from: 'ghspr', o: ghPlate([15, 14, -18, 36], 19), walk: climb(1.4), dash: climb(2.1), jump: [12, 0.15] };   // 面 6-4 のビショップの機体（46 px）：速さは定義 $C2:BBFD。盾の箱は構えた絵から【案】。形と跳ぶばねは、背の高さの近い ghspr と同じとする【案】
PDEF.ghbal = { from: 'ghbig', o: ghPlate([21, 12, -18, 30], 27), walk: climb(1.4), dash: climb(2.1), jump: [7.5, 0.105] };   // 面 6-7 のバルミングの機体（47 px）：速さと跳ぶ速さは定義 $C2:BC85。盾にする腕の箱は、構えた絵から【案】
PDEF.ghroy = { from: 'ghbig', walk: climb(1.4), dash: climb(2.1), jump: [5.9, 0.105] };   // 面 10-3 の近衛兵（47 px）：絵の高さ 55 px。速さと跳ぶ速さは定義 $C2:C498
PDEF.ghspd = { from: 'ghbig', o: () => ({ ...grown(63, () => ({}), PXM) }), walk: climb(1.9), dash: climb(2.85), jump: [7.5, 0.105] };   // 面 10-3 の 4 本足の機体（63 px）：速さと跳ぶ速さは定義 $C2:C138。前後の足をそれぞれ 1 本とみなし、形は ghbig を大きくした物とする【案】
PDEF.ghedl = { from: 'ghspd', jump: [8.8, 0.105] };   // 面 10-3 の近衛隊長の機体（63 px）：速さと跳ぶ速さは定義 $C2:C308。形は ghspd と同じとする【案】
PDEF.ghsch = { from: 'ghbig', o: () => ({ ...grown(64, () => ({}), PXM) }), walk: climb(1.9), dash: climb(2.85), jump: [7.5, 0.105] };   // 面 7-1 のシヴァルツの機体（47 px）：絵の高さ 64 px。速さと跳ぶ速さは定義 $C2:B74A。形は ghbig を大きくした物とする【案】
PDEF.ghmar = { from: 'ghbig', walk: climb(1.4), dash: climb(2.1), jump: [7.5, 0.105] };   // 面 7-12 の空母の守備機（47 px）：絵の高さ 49 px。速さと跳ぶ速さは定義 $C2:BAE7（水中用の BA9B と同じ値）
PDEF.ghdiv = { from: 'ghbig', walk: climb(1.4), dash: climb(2.1), jump: [7.5, 0.105] };   // 面 7-1 の水中用の機体（47 px）：絵の高さ 52 px。速さと跳ぶ速さは定義 $C2:BA9B
PDEF.ghrok = { from: 'ghspr', o: ghPlate([11, 17, -15, 23], 18), walk: climb(1.4), dash: climb(2.1), jump: [16, 0.15] };   // 面 6-3 の肩にロケット砲の機体（35 px）：速さは定義 $C2:B090、腕の盾の箱は $C2:98B5。形と跳ぶばねは ghjun と同じ【案】
PDEF.ghsprt = { from: 'ghspr', walk: climb(1.2) };   // 面 7-7 のルヴェンの機体：絵の高さ 38 px、走る速さは実測。形と跳ぶばねは、背の高さの近い ghspr と同じとする【案】
PDEF.ghgrt = { from: 'ghbig', o: bearing([19, 19, -31, 45], 47, 92), walk: climb(1.9), dash: climb(2.85), jump: [6.4, 0.105] };   // 面 8-2 のグラントの機体（92 px）：背の高さ・速さ・跳ぶ速さは定義 $C2:C17E。形は ghbig を大きくした物とする【案】
PDEF.ghbro = { from: 'ghbig', o: () => ({ ...grown(85, () => ({}), PXM) }), walk: climb(1.9), dash: climb(2.85), jump: [5, 0.105] };   // 面 7-7 のブロンテス（88 px）：絵の高さ 85 px。速さと跳ぶ速さは定義 $C2:BE3B。形は ghbig を大きくした物とする【案】
PDEF.ghkel = { from: 'ghspr', walk: climb(1.4), dash: climb(2.1) };   // 面 9-4 の臼砲の小型の機体（36 px）：形は、同じ背の高さの ghspr と同じとする【案】
PDEF.ghcsr = { from: 'gh5', ...foeJet(2.625), o: () => ({ ...grown(58, () => ({}), PXM) }), walk: climb(1.4), dash: climb(2.1) };   // 面 9-4 の背に砲を積んだ機体（61 px）：形は 5 番の機体を大きくした物とする【案】
PDEF.ghtug = { from: 'gh5', ...foeJet(2.625), o: () => ({ ...grown(50, () => ({}), PXM) }), walk: climb(1.4), dash: climb(2.1) };   // 面 9-8 の荷台を引く機体（50 px）：形は 5 番の機体と同じとする【案】。荷台は車輪で自分の重さを支えるので、体の重さには数えない。速さは定義 $C2:B26A
PDEF.ghjun = { from: 'ghspr', walk: climb(1.4), dash: climb(2.1), jump: [16, 0.15] };   // 面 6-1 の迷彩の機体（31 px）：絵の高さ 38 px。速さは定義 $C2:B056。形と跳ぶばねの強さは、同じ背の高さの ghspr と同じとする【案】
PDEF.ghchf = { from: 'gh5', ...foeJet(2.625), o: bearing([3, 22, -30, 61], 32, 63), walk: climb(1), dash: climb(1.4) };   // 面 6-1 の隊長機（63 px）：形は 5 番の機体を大きくした物とする【案】。速さは定義 $C2:B2AA
PDEF.ghrvn = { from: 'ghmend', o: () => ({ ...grown(38, () => ({}), PXM) }) };   // ルヴェンの機体：絵の高さ 38 px。速さは補給機と同じとする【案】
PDEF.ghant = { from: 'valken', flies: 1, o: vHull(11, [-16, -11, 16, 13]), acc: [0.0703, 0, PXM] };   // アニタの飛ぶ機体：箱は絵の大きさ。横に動く力は、原作の宙の機体と同じ 0.0703 px/f² とする【案】
PDEF.ghaxm = { from: 'ghspr', o: () => ({ ...grown(38, () => ({}), PXM) }), walk: climb(1.6), dash: climb(2.6) };   // アクセルの機体：絵の高さ 38 px。身軽なので、跳ぶ機体 ghhop の速さとする【案】
PDEF.ghluk = { from: 'ghmend' };   // 面 5-9 のルークの機体（51 px）：絵の高さ 46 px。速さ・加速・跳ぶ速さは定義 $C2:DC3E で、補給機と同じ値
PDEF.ghzer = { from: 'gh5', ...foeJet(3.56, 0x1B00), o: () => ({ ...grown(80, () => ({}), PXM) }), walk: climb(1.9), dash: climb(2.85), jump: [7.2, 0.105] };   // 面 3-7 の大型兵器ツェルネンコ（86 px ＝ 12 m）：形は 5 番の機体を大きくした物とする【案】。速さと跳ぶ速さは定義 $C2:C28E
PDEF.gharc = { from: 'gh5', ...foeJet(2.6), lean: 0.1, walk: climb(1.6), dash: climb(2.6), jump: [5.2, 0.054], acc: [null, 0.0405 * 2, PXM, 0x2600 / 65536] };   // 2 倍：高さを保ちながら昇り降りする分【案】
// 機体を降りた人（src/ride.js）：機体と同じ物理の体を、人の大きさにした物（全高 14 px ＝ 1.96 m。ヘルメットと靴を入れて【案】。原作の絵は 16 px）。重さは相似で決まり、装備ごと約 130 kg
//  歩き 0.469 px／f（実。走りは無い）。原作は脚だけで 5.1 m 跳ぶが、人の脚では跳べないので、脚の跳びは約 0.4 m にし、背負った小型の噴射で原作の 5.1 m まで上がる【案。K の確認待ち】
//  後から変える値：jump・dip 脚の跳ぶ力と沈む深さ [m]、acc の 2 つ目 噴射で昇る加速（px／f²。0.1484 で 1 G ＝ 推力は重さの 2 倍）、fuel 噴ける長さ [s]
//  gunM・rcMax：反動を受ける腕と銃の重さ [kg] と、下がる行程 [m]【案】
PDEF.crew = { from: 'valken', o: () => ({ ...grown(14, () => ({}), PXM), gunM: 8, rcMax: 0.2 }), man: 1, walk: [0.469, PXM], jump: [4, 0.05], dip: 0.12, acc: [0.01, 0.1484, PXM, 0x2600 / 65536], fuel: 0.39 };
PDEF.ghkage = { from: 'crew', walk: climb(2.6) };   // カゲミツ（RD98）：人と同じ背たけの小さい機械。足まわりは人の物を借り、速さは自機に付いて行ける値【案】
// 噴射の強さを原作の加速から決める（段階 4。決定 2026-12-16：機体ごとに原作の加速から。換算は a [m/s²] ＝ a [px／f²] × 1 px の長さ × 60²）。
//  acc：[横のいちばん大きい加速, 上へのいちばん大きい加速（px／f²）, 1 px の長さ m]。主噴射は真下へしか噴けないので、
//  横へ a で押しながら浮くには、傾き θ ＝ atan(a ÷ g) と推力 √(g² ＋ a²)。上へ a で昇るには推力 g ＋ a。その大きい方（g は 1 G。機体の値なので面の重力によらない）
//  無重力では、押す加速 zgA（どの向きも同じ）を横と上の大きい方にし、背中と肩の噴射口の推力を同じ割合で変える（3 基の割り振り zgAlloc が出せるように）
//  横の加速が null の行は、傾きをもとの組のままにする（原作が宙で噴くのは上へだけの機体）
//  both：原作の空の段が横と上を同じ拍に速める機体（レイノス2 の人型の噴射で上がる段 thrust。l2scene の humStep が q.vx と q.vy を同じ行で速める）。
//   横 a と上 b を同時に出すには、推力 √(a² ＋ (g ＋ b)²)、傾き atan(a ÷ (g ＋ b))
function thrustFromAcc(r, acc, both) { const a2 = acc[3] ? G0 / (acc[3] * acc[2] * 3600) : 1, ax = acc[0] * a2 * acc[2] * 3600 / G0, ay = acc[1] * a2 * acc[2] * 3600 / G0;
  if (both) { r.thrust = Math.hypot(ax, 1 + ay); r.boostLean = Math.atan2(ax, 1 + ay); } else { r.thrust = Math.max(Math.hypot(1, ax), 1 + ay); if (acc[0] != null) r.boostLean = Math.atan(ax); }   // acc[3]：原作の重さ（px／f²）。空の段を airK の時間で進める物は、加速も κ² 倍（1 G の世界での値）
  zgThrust(r, Math.max(ax, ay) * G0); }
// 無重力で押す加速 a [m/s²] と、それを出せる背中と肩の噴射口の推力。k：推力の余裕（主噴射が上へ飛ぶのに使われ、背中と肩だけで押しながら脚の引きずりも支える機体は、1 では足りない）
//  roll：車輪で進む間に、背中の噴射で足してよい加速（a の何倍か）。省けば余裕の分まで
function zgThrust(r, a, k = 1, roll = k) { r.zgA = a; r.zgMax = a * k; r.aRoll = a * roll; const F = r.M * r.zgMax; r.tBack = F / Math.cos(Math.PI - r.bpHalf); r.tSho = F; }
const PSETS = {};   // 機体ごとの値の組（setWorld のたびに作り直す。機体は newWorld(組) で複製を持つ）
// 大きさだけが k 倍の機体が、同じ重力で同じ形の動きをする値（相似）：長さは k 倍、時間は √(長さ ÷ 重力) なので √k 倍。重力で変わる値（表 BY_G：重力の p 乗）は k の（a − p）乗になる。a は値の長さの次数（表 LEN。無い物は 0）
//  STEP：脚の決まりの長さ [m]（k 倍）。base：もとの形が自分で書いている値（無い物は基準の値）
const LEN = { aWalk: 1, vWin: 1, hRiseV: 1, vTrip: 1, vGive: 1, leanK: -1 }, STEP = ['jPrep', 'hDip', 'hDipB', 'jMargin', 'hDrop', 'gProbe', 'floorGone', 'footReset', 'nearPad', 'stepMax', 'stepReach', 'footUp', 'swingLift', 'landTol', 'rollHalf'];
function alike(k, base) { const o = {}, put = (n, p) => { const u = k ** p, v = base[n] || BASE[n]; o[n] = Array.isArray(v) ? v.map(q => q * u) : v * u; }; for (const p in BY_G) for (const n of BY_G[p]) put(n, (LEN[n] || 0) - p); for (const n of STEP) put(n, 1); return o; }
function buildPsets() {
  for (const k in PDEF) { const d = PDEF[k], r = cloneP(d.from ? PSETS[d.from] : BASE);
    if (d.o) Object.assign(r, d.o(r)); r.I = r.M * r.gyr * r.gyr; zgThrust(r, r.zgA, r.zgMax / r.zgA, r.aRoll / r.zgA) /* 受け継ぐのは押す加速。推力は、この機体の質量で決め直す */; if (d.walk) { const v = [].concat(d.walk[0]); r.vWalk = pxf(v[0], d.walk[1]); r.upK = v.map(u => u / v[0]); } if (d.jump) { const [f, tap] = [].concat(d.jump), one = BASE.fLeg1 / BASE.fLeg2; r.fJump = f; r.fLeg2 = Math.max(BASE.fLeg2, f); r.fLeg1 = r.fLeg2 * one; r.jDeep = d.dip ?? (r.hStand - r.hCrouch); r.jPrep = tap || r.jDeep; } r.dashJump = d.dashJump ? d.dashJump[0].map((h, i) => h / d.dashJump[1][i]) : [1, 1]; if (d.dash) { const [q, px, back] = d.dash, v = [].concat(q); r.vDash = pxf(v[0], px); r.dashK = v.map(u => u / v[0]); r.vBack = pxf(back ?? v[0], px); } if (d.heat) [r.fuelT, r.fuelRe, r.fuelAir, r.fuelHot] = d.heat.map(h => L2HEAT.max / h / 60); if (d.fuel) r.fuelT = d.fuel; r.flies = d.flies ? 1 : 0; if (d.dashJet) { r.vAir = pxf(d.dashJet[0], d.dashJet[1]); r.coast = d.dashJet[2] || 0; } r.dashJet = d.man ? 0 : r.vAir; r.glide = d.glide ? 1 : 0; if (d.keen) { r.keen = d.keen; r.zgKb = BASE.zgKb * d.keen; } if (d.lean) r.boostLean = d.lean; if (d.acc) thrustFromAcc(r, d.acc, d.accBoth); if (r.flies) zgThrust(r, r.zgA + G0); if (d.zg) zgThrust(r, d.zg[0] * d.zg[1] * 3600, d.zg[2], d.zg[3]); if (d.zgTop) r.zgTop = d.zgTop[0].map(v => pxf(v, d.zgTop[1]));
    r.man = d.man || r.man || 0; r.spike = d.spike || r.spike || 0; r.cobra = d.cobra ? 1 : 0; r.hRoll = rollH(r, d.low); r.hStop = [-1, 1].map(d => stopH(r, d)); r.standX = Math.min(0, footMax(r, r.hCrouch)); PSETS[k] = r; }
}
// ローラーで走る時の股関節の高さ：後ろの足を、かかとを着けたままいちばん遠くへ置ける、いちばん低い高さ ＝ 足首の高さ ＋ 足首をいっぱいに曲げた脛の高さ ＋ まっすぐの大腿。
//  これより低いと、後ろへ伸ばす途中で足首の範囲を超え、かかとが浮いて支えが前へ狭まる（加速が落ちる）。立つ高さより高くはしない（設計の見直し 61）
// 足を置いてよい、いちばん前の所（股関節から、向いている側へ m）：腰の高さ h で、それより前だと足首が範囲を超え、足裏を平らに置けない（かかとだけで立つ）。
//  逆関節は膝が後ろにあるので、足を前へ出すほど脛が寝る。かかとだけだと前へ押されて、止まるために前へ出した足が逆に機体を前へ進める（設計の見直し 89）。正関節は膝が前にあり、この限りに届かない（無限）
function footMax(P, h) { const a = -P.jAnkle[0], dy = h - P.ankle - P.shin * Math.cos(a), q = P.thigh * P.thigh - dy * dy; return P.knee < 0 && q > 0 ? P.shin * Math.sin(a) - Math.sqrt(q) : Infinity; }
// 着いている足の裏の角（つま先上がりが ＋。up：向いている側へ見た床の傾き）。膝の曲がる側と逆へ下がる床では、足の裏を床の面に沿わせる。
//  膝の曲がる側へ上がる床では水平のままつま先（逆関節はかかと）で立つ：沿わせると脛が膝の側へ寝て、足首が範囲を超え、足を体の後ろに残せない
const soleAng = (P, up) => P.knee * Math.min(0, P.knee * Math.atan(up));
// 高さ h の腰から、向いている側へ X m の所に置いた足（床の傾き up）で立てるか：1 足の裏が全部着く、2 端（腰の後ろの足はつま先、前の足はかかと）だけで立つ、0 脚が届かないか足首が範囲の外
//  bend：膝の範囲も見る。深く沈む跳びの溜めで使う。歩く足を置く所 stepAt では見ない（見ると、逆関節の大きい機体の歩き出しが 1 秒遅れる。設計の見直し 164）
function stands(P, h, up, X, bend) {
  const s = X > 0 ? -1 : 1, fo = soleAng(P, up), S = Math.sin(fo), C = Math.cos(fo), end = s < 0 ? -P.heel : P.toe, Y = h - X * up;
  // 股関節から (ax, −dy) の足首に脚が届き、膝と、足の裏の角 fi での足首が範囲の中か
  const ok = (ax, dy, fi) => { const d = Math.hypot(ax, dy); if (d > P.legMax) return false; const a1 = Math.atan2(ax, dy) + P.knee * Math.acos(Math.min(1, (P.thigh * P.thigh + d * d - P.shin * P.shin) / (2 * P.thigh * d))); const a2 = Math.atan2(ax - P.thigh * Math.sin(a1), dy - P.thigh * Math.cos(a1)); return (!bend || P.knee * wrap(a1 - a2) <= P.jKnee[1]) && fi - a2 >= P.jAnkle[0] && fi - a2 <= P.jAnkle[1]; };
  if (ok(X - P.ankle * S, Y - P.ankle * C, fo)) return 1;
  for (let t = 0.1; t < 1.3; t += 0.15) { const fi = fo - s * t; if (ok(X + end * (C - Math.cos(fi)) - P.ankle * Math.sin(fi), Y - end * (S - Math.sin(fi)) - P.ankle * Math.cos(fi), fi)) return 2; }
  return 0;
}
// 高さ h の腰から、側 d（向いている側が 1）へ、足がいちばん遠くで立てる所 [m]
const footFar = (P, h, d) => { let n = 0; while (n < 40 && stands(P, h, 0, d * (n + 1) / 10, true)) n++; return n / 10; };
// 平らな床で、高さ h の腰から側 d へ、車輪の足（届く範囲の rollReach まで）が床を押せるいちばん先 [m]：足の裏が全部着くなら先の端まで、端だけで立つなら手前の端まで
function pressFar(P, h, d) {
  let far = 0;
  for (let x = P.rollReach * Math.sqrt(Math.max(0, P.legMax ** 2 - (h - P.ankle) ** 2)); x > 0; x -= 0.05) { const q = stands(P, h, 0, d * x, true); if (q) far = Math.max(far, q === 1 ? x + (d > 0 ? P.toe : P.heel) : x - (d > 0 ? P.heel : P.toe)); }
  return far;
}
// 車輪で、側 d へ踏ん張って止まる時の腰の高さ：走る高さ hRoll と、落とした高さ hRollB のうち、強く止まれる方。前へ倒れずに出せる減速は、重心から床を押せる先までの長さと、重心の高さの比
//  腰を落とすと足は遠くへ届くが、膝の逆の側では足首が範囲を超えて足の裏が浮く。長い足の裏で立つ逆関節（盾持ち）は、高いままの方が強く止まれる
function stopH(P, d) { const k = h => (pressFar(P, h, d) + d * P.hip[0]) / (h - P.hip[1]); return k(P.hRollB) > k(P.hRoll) ? P.hRollB : P.hRoll; }
// 足を、膝の逆の側へ踏み出す時に置く所（股関節から、膝の逆の側へ m）。lead：釣り合いのための歩幅（この限りまで）、h：腰の高さ、go：足が着いている間に体が膝の逆の側へ進む長さ、need：床の力の点を置きたい所。
//  着いた時・半ば・離れる時の 3 点で、膝の逆の側へどこまで床を押せるか sup を足し、それがいちばん大きい所を選ぶ。遠くへ出すほどよいのではない：遠すぎると足首が範囲の端に来て、つま先（かかと）だけで立ち、押せる所が逆に手前になる
function stepAt(P, h, up, lead, go, need) {
  const k = P.knee, C = Math.cos(soleAng(P, up)), end = k < 0 ? P.heel : P.toe, other = k < 0 ? P.toe : P.heel, U = {};
  // 足が股関節から膝の逆の側へ n / 10 m の時に押せる、いちばん先：足の裏が全部着くか、端だけで立つか、届かないか
  const sup = n => { if (n in U) return U[n]; const x = n / 10, q = stands(P, h, up, -k * x); return U[n] = q === 1 ? x + other * C : q === 2 ? x - end * C : -P.legMax; };
  const N = Math.round(lead * 10), g = Math.round(go * 5); let best = -Infinity, at = lead;
  for (let n = N; n > -10 && n > N - 40; n--) { const u = Math.min(need, sup(n)) + Math.min(need, sup(n + g)) + Math.min(need, sup(n + 2 * g)); if (u > best + 1e-6) { best = u; at = n === N ? lead : n / 10; } }
  return at; }
// 床に着く時の足：歩きより速い勢いなら、入力がなくても車輪で受けて全力で止める（足では追いつけない）。着地する時も、床に立って出る敵も同じ（設計の見直し 89）
//  足で受け持てる速さ footV：進む向きに押している間は歩きの最高速。止まる（押さない・逆へ押す）間は、歩いて止まれる速さ vStep までで、それより速い機体は車輪に替えて止める（設計の見直し 149）。車輪へ移るのは 1.15 倍から
// 車輪の力だけで、床の傾き slope（進む向きへ上りが＋）を、進む向きへ速まりながら上れるか：車輪の駆動と摩擦の弱い方が、坂に引かれる分より強い
const wheelUp = (P, gM, slope) => { const c = 1 / Math.hypot(1, slope); return Math.min(P.aDrive, P.mu[0] * gM * c) > gM * slope * c; };
const footV = (P, push) => push ? P.vWalk : Math.min(P.vWalk, P.vStep), landOn = (P, vx, push) => Math.abs(vx) > 1.15 * footV(P, push) ? 'RL' : 'ST';
//  low：[車輪で走る間に頭が下がる px, 1 px の長さ]（表 PDEF の欄。原作の撃たれる箱の上の端の下がり）。しゃがんだ高さより下へは落とさない（残りは前へかがむ分）
function rollH(P, low) { const h = Math.min(P.hStand, P.ankle + P.shin * Math.cos(P.jAnkle[1]) + P.thigh); return low ? Math.min(h, Math.max(P.hCrouch, P.hStand - low[0] * low[1])) : h; }
// 姿勢を変えきるまでの時間（姿勢の制御 kp から）。先の床に合わせる動きは、この時間だけ手前から始める
const poseTime = P => 4 / Math.sqrt(P.kp);
// 今出してよい速さ：この先 e おきの各点 i を通る速さの 2 乗の限り lim(i) を、全部守れるいちばん速い速さ
//  slow(i)：点 i の所で、速さの 2 乗を 1 m ごとに落とせる量。late：落とし始めるまでに進む長さ。dk(i)：点 i で床の傾きが下へ折れる量
//  床が下へ折れる所（坂の終わり）では、体は縦の勢いのまま床を離れ、長さ 2·v²·dk ÷ gM だけ飛ぶ。飛んでいる間は速さを落とせないので、着く所までの限りに、床を離れる前に収める
//  車輪で走る間（roadCap）は dk を渡さない：足が滑る急な坂は車輪では登れず、勢いで越えるので、飛ぶ前から落とすと登りきれない
function paceCap(v, e, late, gM, lim, slow, dk = () => 0) {
  const Q = [], V = [], at = i => i < V.length ? V[i] : Infinity;   // V[i]：点 i を通ってよい速さの 2 乗
  for (let i = 0, W = 0, land = late; W < v * v; i++) { const fly = 2 * Math.max(0, dk(i)) / gM, b = i * e < late ? 0 : slow(i) * e; Q[i] = [lim(i), b, fly]; land = Math.max(land, i * e + fly * v * v); if (i * e >= land) W += b; }
  for (let i = Q.length - 1; i >= 0; i--) { const [top, b, fly] = Q[i]; V[i] = Math.max(0, Math.min(top, at(i + 1) + b)); if (!fly) continue;
    let low = V[i], best = 0; for (let n = 1; best < low; n++) { best = Math.max(best, Math.min(low, i + n < Q.length ? n * e / fly : Infinity)); low = Math.min(low, at(i + n)); }   // low：長さ n·e まで飛ぶ間に守る限り
    V[i] = best; }
  return Math.sqrt(at(0));   // 速さの 2 乗が 0 に丸まるほど遅ければ、見る点が無く、限りも無い
}
// 歩いて坂へ入る速さの限り：先の坂（stepReach ごとの傾き）を上る速さ（upRate）まで、歩いて止まる強さで落とす
function climbCap(m, x, y, d, gM) {
  const P = m.P, v = m.vx * d, L = P.stepReach, e = L / 4, h = [y];
  const k = i => { for (let j = h.length; j <= i + 4; j++) h[j] = floorAlong(x + d * (j - 1) * e, h[j - 1], x + d * j * e, m.ign); return (h[i + 4] - h[i]) / L; };
  return paceCap(v, e, v * poseTime(P), gM, i => (P.vWalk * upRate(P.upK, k(i))) ** 2, () => 2 * P.bWalk * gM, i => i < 4 ? 0 : k(i - 4) - k(i));
}
// 歩きから跳ぶ時の横の速さの限り：床を離れて上がりきるまでに通る所で、進む側の胴の下の角が、坂や段の上を越えていける速さ。届かない高さの壁は見ない。
//  角が引っかかると、離れたあとは床の力で止められず、前へ回って倒れる。引っかかっても倒れない速さ vTrip より下へは落とさない（段に上がれなくなる）
function jumpCap(m, x, y, d, want, gM) {
  const P = m.P, up = Math.sqrt(m.jPrep ? legE(P, P.jPrep + m.jD) : m.jE), top = up * up / (2 * gM);   // up：立った高さを過ぎる時の縦の速さ。溜めの間は、今のしゃがみ方から見積もる
  const corner = x + d * Math.abs((d * m.facing > 0 ? P.box[2] : P.box[0]) - P.hip[0]), low = y + P.hStand - (P.hip[1] - P.box[1]); let cap = Infinity, H = 0;   // H：角が始めの高さ low からどれだけ上がれば通れるか
  for (let l = 0; l <= Math.abs(want) * up / gM; l += P.stepReach / 4) {
    while (H <= top && solidAt(corner + d * l, low + H)) H += 0.1;
    if (H > top) break;
    if (H) cap = Math.min(cap, l * gM / (up - Math.sqrt(up * up - 2 * gM * H)));
  }
  return Math.max(cap, P.vTrip);
}
// 宙で着く時に、足を構える所（股関節の真下から横へ。i：左 0・右 1）。ふつうは、立つ所（standX）。
//  足より先に、胴の下の角が、一歩で上がれない高さの台の縁に当たる時は、その側の足を台の上へ向ける。角だけが縁に乗ると床の力が体を回し、宙の噴射では止められない
const LAND_T = 0.3;   // 着く何秒前から脚を構えるか。台も、この間に角が通る所まで見る
function landAim(m, i, hx, hy, gM) {
  const P = m.P, s = i ? 1 : -1, go = s * m.vx, wide = Math.abs(s * m.facing > 0 ? P.box[2] : P.box[0]), low = hy - P.hip[1] + P.box[1], e = P.landTol / 2;   // go：その側へ寄る速さ。low：胴の下の角の高さ
  const late = h => h > 0 ? 2 * h / (Math.sqrt(m.vy * m.vy + 2 * gM * h) - m.vy) : 0;   // h だけ落ちるまでの時間
  const top = x => { const r = groundRect(x, hy, m.ign); return r ? topOf(r, x) : -Infinity; }; let h0 = top(hx);   // h0：1 つ手前の床の高さ。坂のように続いて上がる床は、縁ではない
  if (m.vy < 0) for (let q = e; q < wide + Math.max(0, go) * LAND_T; q += e) {
    const h = top(hx + s * q), rise = h - h0; h0 = h; if (rise <= P.stepMax || q - wide > go * late(low - h)) continue;
    const f = m.feet[i], fx = f.mass ? f.px : f.x, fy = f.mass ? f.py : f.y; if (fy < h - P.landTol && s * (fx - hx) < q) break;   // 足がもう台の面より下にある：横から台の中へ入ると、床に押し出されて体が跳ね上がる
    const at = q + P.landTol - go * late(hy - P.lAir - h);   // 伸ばした足が台の高さへ来る時の、縁の少し内側
    return at > 0 ? s * Math.min(at, P.legMax) : m.lf * P.standX;   // at ≤ 0：それまでに腰が台の上へ来る
  }
  return m.lf * P.standX;
}
// 脚が沈みきる前に受け止められる、床へ寄る速さの 2 乗：2 × 沈みしろ × 脚の力の加速。f：脚の力（ふだんは両脚 fLeg2。片脚なら fLeg1）
const legStop = (P, gM, f = P.fLeg2) => 2 * (P.hRoll - P.hMin) * (f * G0 - gM);
// 宙から着く床へ、脚が受けきれる速さで着くための制動 [ax, ay]（m/s²）。要らなければ null
//  今の速さのまま落ちた時に、腰が床から脚の長さまで近づく所で、床の面に直角に寄る速さ vn を見る。残りの道のりで噴射（zgA）が落とせる分だけ、手前では速くてよい。沈みしろは縦に測るので、面に直角には c 倍。押す向きは床の面に直角：面に沿う速さは変えない
const LAND_STEP = 1 / 60;   // 道筋を探す刻み [秒]
function landBrake(m, hip, gM) {
  const P = m.P, stop2 = legStop(P, gM), v2 = m.vx * m.vx + m.vy * m.vy; let x0 = hip[0], h0 = groundAt(hip[0], hip[1], m.ign);
  for (let t = LAND_STEP; t < Math.sqrt(v2) / P.zgA; t += LAND_STEP) {
    const x = hip[0] + m.vx * t, y = hip[1] + m.vy * t - gM * t * t / 2, h = floorAlong(x0, h0, x, m.ign); x0 = x; h0 = h;
    if (y - h > P.hStand) continue;
    const k = slopeOf(groundRect(x, h + 0.05, m.ign)), c = 1 / Math.hypot(1, k), vn = c * (k * m.vx - m.vy + gM * t), over = vn - Math.sqrt(stop2 * c + 2 * P.zgA * vn * t);
    if (over <= 0) return null;
    const a = Math.min(P.zgA, WALL_KB * over); return [-a * k * c, a * c];
  }
  return null;
}
// 車輪で走れる速さの限り。前方で床の傾きが dk だけ上へ変わる所では、体の縦の速さを v·dk 変える間に、脚が hRoll から hMin まで縮みきらないこと：(v·dk)² ≤ 2 × 沈みしろ × 両脚の力の加速。
//  床が脚の届かない深さへ急に落ちる所（崖）より先は、手前の傾きが続くとみなす：体はそこで床を離れるので、下の床を続きの坂と見ない
//  そこまでに、止まる時と同じ強さで落とせる分 W（速さの 2 乗）だけ、手前では速くてよい。車輪の止める力は、下り坂では重さの坂に沿う分だけ弱まり、上り坂では強まる（足が滑る急な下りでは、落とせずに増える）。傾きは沈みしろの 2 倍の長さごとの平均で見る（それより短い出っぱりは脚で受け流す）
function roadCap(m, x, y, gM) {
  const P = m.P, v = Math.abs(m.vx), d = sgn(m.vx), low = P.vWalk / 2, L = 2 * (P.hRoll - P.hMin), e = L / 4;
  if (v <= low) return Infinity;
  const top = legStop(P, gM), kNow = slopeOf(groundRect(x, y + 0.05, m.ign)) * d, h = [0, 1, 2, 3, 4].map(i => y - kNow * (4 - i) * e); let off = false;   // h[4]：今の足もと。手前は今の坂が続いているとみなす。off：崖を過ぎた
  const k = i => { for (let j = h.length; j <= i + 8; j++) { const y1 = off ? 0 : floorAlong(x + d * (j - 5) * e, h[j - 1], x + d * (j - 4) * e, m.ign); off = off || y1 < h[j - 1] - (P.hStand - P.hRollB); h[j] = off ? 2 * h[j - 1] - h[j - 2] : y1; } return (h[i + 8] - h[i + 4]) / L; };   // 点 i から先の傾き
  const bend = i => k(i) - k(i - 4);
  return Math.max(low, paceCap(v, e, v * poseTime(P), gM, i => bend(i) > 0 ? top / bend(i) ** 2 : Infinity,
    i => { const q = bend(i), c = 1 / Math.hypot(1, k(i - 4)); return off && !q ? Infinity : 2 * c * (Math.min(P.aBrake, P.mu[0] * gM * c) + gM * k(i - 4) * c); }));   // 崖の先まで見終えたら、そこで見るのをやめる
}
// これから通る床に合わせる、体の縦の速さ。望む速さ v を、先の各点で腰が床から脚の届く高さ（沈みきらない hRollB から、立った hStand まで。今それより外なら今の高さ）に入る範囲へ収める。近い点を先に守り、両立しない遠い点は近づいてから合わせる
function roadV(m, hip, yS, go, v, mean) { const P = m.P, h = hip[1] - yS; let lo = -Infinity, hi = Infinity;
  for (const q of [0.125, 0.25, 0.5, 0.75, 1]) { const y = mean(f => floorAlong(f.x, f.y, hip[0] + go * q, m.ign)) - hip[1], t = P.seeT * q, l = (y + Math.min(P.hRollB, h)) / t, u = (y + Math.max(P.hStand, h)) / t;
    [lo, hi] = [clamp(l, lo, hi), clamp(u, lo, hi)]; }
  return clamp(v, lo, hi); }
// 進む先の床が、体の姿勢を戻しきる時間（姿勢のばね kp で、傾きが 1 割より小さくなるまで）のうちに、脚の届かない深さへ落ちるか。離れたあとは床の力で回りを止められないので、傾きは床にいる間に戻す
function edgeNear(m, x, y) { const P = m.P, d = sgn(m.vx), far = x + m.vx * poseTime(P);
  for (let l = x; (far - l) * d > 0; l += d) { const h = floorAlong(x, y, l + d, m.ign); if (!solidAt(l + d, h + 0.05) && groundAt(l + d, h + 0.05, m.ign) < h - (P.hStand - P.hRollB)) return true; }
  return false; }
// 体の角がこれから当たりうる坂：腰の下から進む側へ、姿勢を変えきる時間のうちに通る所までの、いちばん急な上り（d の向きを正とする）
function noseSlope(m, x, y, slope, d) {
  if (!d) return slope;
  const P = m.P, side = Math.abs((d * m.facing > 0 ? P.box[2] : P.box[0]) - P.hip[0]), go = Math.max(0, m.vx * d) * poseTime(P); let k = d * slope;
  for (let l = 0, h = y; l <= go; l += side) { const n = floorAlong(x + d * l, h, x + d * (l + side), m.ign); k = Math.max(k, (n - h) / side); h = n; }
  return d * k;
}
// 四角 r の横の面（i：0 左・1 右）が、高さ y で外に出ているか。坂の四角は端の高さまでしか横の面が無い。隣の四角の上の面が端で y より高ければ、その面は地形の中の継ぎ目
const bareSide = (r, i, y) => { const x = r[i], out = x + (i ? SEAM : -SEAM); if (topOf(r, x) < y || solidAt(out, y)) return false; const n = groundRect(out, y); return !n || topOf(n, x) < y; };
const WALL_STEP = 0.5;   // 宙で先の壁を探す歩み [m]
const WALL_KB = 30;   // 壁の前で落とす時に、速さの差 1 m/s あたりで押す強さ [1/s]。ふだんの zgKb では追いつかず、速いまま当たる
const WALL_GAP = 0.15;   // 体の点からこの近さ [m] に壁の横の面がある時は、触れているとみなす（当たりのばねで、1 刻みごとに触れたり離れたりする）
const BODY_GAP = 0.5;   // 坂の変わり目で、体の位置がずれてもよい幅（m）。隙間は、ずれの sin（傾きの差）倍だけ変わるので、胴の角はその分だけ先の坂から離しておく
// 胴の両側の角が床に触れない範囲へ傾きを収める。傾けなくても角が触れる急な坂では、触れない所まで反らす。
// 股関節から坂までの垂直距離と、股関節から胴の角までの長さで限界を求める。slope：胴の角が当たりうる坂、now：今立っている坂。
function floorTilt(m, angle, slope, height, now) {
  const P = m.P, down = P.hip[1] - P.box[1], beta = Math.atan(slope), gap = height * Math.cos(beta) - BODY_GAP * Math.abs(Math.sin(beta - Math.atan(now)));
  for (const d of [1, -1]) {
    const x = Math.abs((d * m.facing > 0 ? P.box[2] : P.box[0]) - P.hip[0]), radius = Math.hypot(x, down); if (gap >= radius) continue;
    const lim = Math.asin(Math.max(-1, gap / radius)) - Math.atan2(down, x) - d * beta; angle = d > 0 ? Math.max(angle, -lim) : Math.min(angle, lim);
  }
  return angle;
}
// 今の胴の傾きで、傾き slope の床に胴の角が触れない、いちばん低い腰の高さ（floorTilt の逆）
function floorHip(m, slope) {
  const P = m.P, down = P.hip[1] - P.box[1], beta = Math.atan(slope); let h = 0;
  for (const d of [1, -1]) { const x = Math.abs((d * m.facing > 0 ? P.box[2] : P.box[0]) - P.hip[0]); h = Math.max(h, Math.hypot(x, down) * Math.sin(Math.atan2(down, x) + d * (beta - m.th)) / Math.cos(beta)); }
  return h;
}
// 基準の値を面の重力 g で作る。長さは変えず、重力で変わるのは：体を支える動きの速さ（ばね ∝ g、減衰と速さ ∝ √g、歩幅の時間 ∝ 1/√g。振り子の拍子に合わせる）、歩きの加速（∝ g）、傾きの割合（∝ 1/g）
const BY_G = { 1: ['kz', 'kzRoll', 'kp', 'aWalk'], 0.5: ['cz', 'czRoll', 'kd', 'kv', 'vWin', 'hRiseV', 'hRiseK', 'vTrip', 'vStep', 'vGive'], '-0.5': ['kCap', 'tSwing', 'tWalk', 'seeT'], '-1': ['leanK'] };
let WORK = 'v', WG = 0;   // 今の世界の作品（GAME_U の行）と、値の組を作った重さ。重力 G と同じく、全部の世界で 1 つ
function setWorld(g, game = 'v') {
  G = WG = g; WORK = game;
  for (const key in BASE) delete BASE[key];   // 前の値を残さない（機体の組だけにある欄が基準へ混ざらないように）
  Object.assign(BASE, cloneP(B), pxLen(BODY, PXM), { I: B.M * B.gyr * B.gyr, artPx: PXM });
  for (const e in BY_G) for (const k of BY_G[e]) BASE[k] = Array.isArray(B[k]) ? B[k].map(v => v * Math.pow(g / G0, +e)) : B[k] * Math.pow(g / G0, +e);
  buildPsets();   // 機体ごとの組（歩きの速さ vWalk も組の値。案 C）
}
setWorld(9.8);
function setGravity(g) { G = g; } // 無重力（0）などに使う。setWorld と違い、脚の調整値は変えない
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// 遊びの乱数（面ごとの種 s.seed を進めて [0, 1) を返す）。全部の面がこの 1 つを使う（設計の見直し 5 回目の 2.1）。式は今までの写しと同じ線形合同。
//  割る数は 2^31（0x80000000）にそろえた：前の写し 4 つは 0x7fffffff で割っていて、ちょうど 1 が出ることがあった。
// 面の係の拍子：原作の 1 フレーム（1/fps 秒）ごとに fn を呼ぶ。端数は o.acc にフレームの数で残す（1/240 秒の刻みなら 0.25 ずつで、秒で数えるより丸めの誤差が出ない。どの係もこれを使う。段階 3、設計の見直し 7 回目）
//  k：端数を持つ欄の名前（係は acc。敵の操縦者は pacc。敵の acc は加速の値なので別の名前）
function perFrame(o, dt, fps, fn, k = 'acc') { o[k] = (o[k] || 0) + dt * fps; while (o[k] >= 1) { o[k] -= 1; fn(); } }
// 操縦者の拍子（考えた入力を持ち続ける物）：原作の 1 フレームに 1 回だけ think() で入力を考え、間の呼び出しには考えた入力をそのまま返す（原作も入力は次の拍まで持ち続ける。stepSuit は跳ぶの押した瞬間を自分で作るので、同じ入力を返しても二度は跳ばない）。端数は o.pacc（フレーム）、覚えた入力は o.held
function heldPerFrame(o, dt, fps, think) { o.pacc = (o.pacc || 0) + dt * fps; if (o.pacc < 1 && o.held) return o.held; o.pacc -= 1; return (o.held = think()); }
// 計画を追う操縦（段階 4）：原作の決まった動きは、そのまま「計画」として動かし（位置と速さ）、機体はそれを自分の噴射と脚で追う。物理の力は足さない。
//  chasePad(機体 m, 計画の速さ tv [m/s], 計画との位置の差 dp [m]（計画 − 機体。省けば速さだけ追う）) がパッドを返す。
//  目標の速さ ＝ 計画の速さ ＋ 位置の差を最短の時間で詰める速さ（その向きへ動いているとき、止まりきれる速さ √(2・止める加速・|差|)。止める加速は機体の値から：brakeAcc）。
//  原作の決まりを機体の今の状態にかけない（原作は整数の位置で比べる所があり、物理の小さな速さで決まりが逆へ転ぶため。計画はいつも原作の状態で動く）。
//  無重力：上下も噴射口で（my）。
//  重力の中（K の決定 2026-12-20「案 A：操縦者が主噴射を 0〜1 でしぼる」）：主噴射は機体の下へ噴くだけなので、欲しい力（1 kg あたり。横 H・上 U）を先に決め、機体をその向きへ傾け、今の姿勢で出せる分だけ噴く。
//   1. 欲しい加速 ＝（目標の速さ − 今の速さ）÷ τ。τ は chaseTau（横と縦で別）：姿勢が変わるより早くは力の向きを変えられない
//   2. 上：U ＝ G ＋ 縦の加速（0〜推力）。横：H は、傾き boostLean で U に足りる分（U・tan boostLean）と推力の残り（√(推力² − U²)）まで。縦が先で、横のために余分に上へ飛ばない。
//      ただし横に要る分 Hn（傾き boostLean で出せる加速の半分まで）は残す：縦が推力を全部使うと、壁の前で横に止まれない（設計の見直し 90）
//      下の側も同じ：止まりきれる速さの範囲 win の中を追う時（chaseWay）は、落ちながらでも Hn に足りる分 Hn ÷ tan boostLean は噴く。0 まで落とすと、体が計画より上に居る間は横の力が出ず、折り返せない（設計の見直し 166）。win の無い追い方は床の手前で止まらないので入れず、床が近いほど傾きを弱める（landEase）
//   3. 傾き：atan(H ÷ U)。U が小さい時（落ちている時）は B.chaseLeanU × G で割る：出せる力が小さいのに大きく傾けない（U が 0 へ近づくとまっすぐへ戻る）
//   4. しぼり throttle：欲しい力の、今の噴射の向きの成分 ÷ 推力（0〜1）。傾きすぎて噴射の向きが外れていれば 0（逆さで下へ噴かない）
//   胴が横から壁に当たっている時は、その壁の側へは傾けない（見直し 44・50）
//  足が着いている間は噴けない（stepSuit）ので、横は脚で歩き、脚で跳ぶのは、欲しい上の速さが跳んだ速さ legV に 0 より近い時だけ
//  m が無い（機体がまだ作られていない最初の 1 歩）ときは止まっていると見て、噴かない
//  brakeAcc：機体 m が、差を詰める向き d（±1）へ動いているのを止める加速。無重力は押す加速 zgA。重力の中の横は浮いたまま傾いて出せる g・tan(傾き)、
//  縦は上へ動くのを止めるのが重力 g、下へ動くのを止めるのが噴射の余り（推力 − g）
//   free：どの向きへも噴いて動ける体（無重力か、重さのある所を 3 基の噴射で飛ぶ機体。表 PDEF の欄 flies）。重さを支える分は先に取る
const free = P => G === 0 || !!P.flies;
const sideJet = P => (P.keen || P.glide) && P.dashJet && !free(P);   // 重さのある宙で、横へは体を傾けず、背中と肩の噴射で進む機体か（keen：床でも。glide：宙だけ）
const weightOf = m => G * (1 - (m.buoy || 0));   // 体に効いている重さ（水が支える分 buoy を引く）
const holdOf = m => m.pack ? 0 : weightOf(m);   // 飛ぶ体が、自分の噴射で支える重さ（背負う噴射器があれば、それが支える）
const brakeAcc = (m, axis, d) => { const P = m.P, g = weightOf(m); return free(P) ? P.zgA - holdOf(m) : axis === 0 ? (sideJet(P) ? P.zgA : g * Math.tan(P.boostLean)) : d > 0 ? g : G0 * P.thrust - g; };
// 空の時間の速さ κ（段階 4-1。決定 2026-12-16 A「跳ぶ高さを原作に合わせる」から）：原作の重さ g0 px／f²（1 px の長さ px m）の空の動きを、今の重さ G の世界で同じ高さ・同じ形にするには、
//  原作の時間を κ ＝ √(G ÷ g0) 倍の速さで進める（速さは κ 倍、加速は κ² 倍。原作の重さは本物の 6〜13 倍なので κ は 0.3 ほど）。原作の決まりで空を動く計画が使う
//  場面の原作の重さ（px／f²）は 1 つの値：作品のふつうの重さ GAME_U の欄 g0 と、世界の重さとの比で決まる（ご決定 2026-12-16「作品のふつうの重力を 1 G とし、ほかは原作の比」）。設計の見直し 130
//   origG(g)：世界の重さ g m/s²（省けば今の重さ）の時の原作の重さ。atOrig(g0)：原作の重さ g0 の場面の、世界の重さ（setGravity へ渡す）。作品は setWorld が決める
//   airK(g0)：g0 は、場面とは別の自分の重さで動く計画（持ち上げの力を引いた重さなど）だけが渡す。無重力では、重さで時間が決まらないので 1
const origG = (g = G) => GAME_U[WORK].g0 * g / G0;
const atOrig = g0 => G0 * g0 / GAME_U[WORK].g0;
function airK(g0 = origG()) { return G > 0 ? Math.sqrt(G / (g0 * GAME_U[WORK].px * 3600)) : 1; }
//  foot：計画が地上の段にいる（段階 4-1）。地上では横を脚で追い、噴射は使わない（跳ぶのは計画が跳んだ時＝空の段になってから）
// 計画の位置 (x, y)（胴の中心）のうち、立った体が入れる所：横は壁から胴の幅の半分、縦は地面から立った胴の高さより近くへは行けない。計画は点で動く（原作の当たりの点）ので、壁や地面のすぐ近くは体では届かない。
//  操縦者が追う所を選ぶだけで、計画そのものは変えない。返す 3 つ目は縦を地面から上げたか（計画の縦の速さが体の追う所の速さではない）
function bodyAt(m, x, y) { const P = m.P, r = P.box[2], R = solidAt(x + r, y), Q = solidAt(x - r, y), y0 = groundAt(x, y) + P.hStand - P.hip[1];
  if (R && !Q) x = Math.max(R[0] - r, Math.min(m.x, R[0])); else if (Q && !R) x = Math.min(Q[1] + r, Math.max(m.x, Q[1])); return [x, Math.max(y, y0), y < y0]; }
// 飛ぶ体の通り道（無重力）：体の今の所から横 x1 まで、体の高さ（足もとから頭まで）が入る地形のすき間を、胴の幅の半分ずつの列でたどり、[胴の中心が入れる縦の下, 上, 届く横の位置] を返す。
//  列ごとに、今までの区間と重なるすき間のうち、体の今の縦にいちばん近い物を選んで区間を狭める。重なる物が無くなったらそこまで。
//  lim：縦に行ってよい範囲 [下, 上]（世界の m。地図の下の端と上の端 fieldY）。体の丈ごとこの中に入る。地図の上の外は空なので、渡さないと天井の上へ抜ける道も選ぶ（設計の見直し 88）
const fieldY = s => s && s.Y && s.H ? [s.Y(s.H), s.Y(0)] : [-Infinity, Infinity];
//  can(横の長さ, 縦の差, すき間)：その列へ体が入って行けるか（渡さなければいつも入れる）。入れない列は、重なるすき間が無いのと同じに、その手前までとする（設計の見直し 90）
//  水平のまま飛ぶ機体（flies）が何かに当たって傾いている間は、箱の角が下と上へ出る分だけ、すき間を狭く見る：水平の時の高さのままだと、角が段に掛かって起き直れず、そこで止まる
const cornerOut = (m, end) => { const b = m.P.box, y = b[end], s = Math.abs(Math.sin(m.th)), c = Math.abs(Math.cos(m.th)); return Math.max(0, Math.max(-b[0], b[2]) * s + Math.abs(y) * c - Math.abs(y)); };
function wayTo(m, x1, lim = [-Infinity, Infinity], can = () => true) { const P = m.P, tilt = P.flies && m.th, r = P.box[2], up = P.head + (tilt ? cornerOut(m, 3) : 0), dn = P.hStand - P.hip[1] + (tilt ? cornerOut(m, 1) : 0), d = Math.sign(x1 - m.x) || 1, n = Math.ceil(Math.abs(x1 - m.x) / r);
  let y = m.y; const off = g => Math.max(g[0] - y, y - g[1], 0); let lo = lim[0] + dn, hi = lim[1] - up, xr = m.x;
  for (let i = 0; i <= n; i++) { const x = m.x + d * i * r, occ = [], gaps = []; for (const q of rectsAt(x)) if (!q[4] && x + r > q[0] && x - r < q[1]) occ.push([botOf(q, x) - up, topOf(q, x) + dn]);
    occ.sort((a, b) => a[0] - b[0]); let b = -Infinity; for (const o of occ) { if (o[0] > b) gaps.push([b, o[0]]); b = Math.max(b, o[1]); } gaps.push([b, Infinity]);
    const g = gaps.map(g => [Math.max(lo, g[0]), Math.min(hi, g[1])]).filter(g => g[0] < g[1]).sort((a, b) => off(a) - off(b))[0];
    if (!g || i && !can(i * r, off(g) * (g[0] > y ? 1 : -1), g)) break; [lo, hi] = g; xr = x; if (!i) y = clamp(y, lo, hi); }   // y：今いる列のすき間に収めた今の縦（腰が沈んだ分を、段と数えない）
  return [lo, hi, xr]; }
// 跳ぶ蹴りの、残りの長さ [s]：上がる速さ v から、足が離れる速さ vE まで、重さを引いた脚の力 fJump で速くなる間（終わりの直前は 0.03 秒で止める：割る数が 0 に近づくため）
const kickT = (P, gM, v, vE) => Math.max(0.03, (vE - v) / (P.fJump * G0 - gM));
// 噴いて上がる時の胴の傾き：主噴射の力が重心を通る向き（噴射の口は重心の後ろ下にあるので、少し反る）から、入力の向きへ boostLean
const boostTh = (m, mx) => -(Math.atan2(m.P.noz[1], m.P.noz[0] * m.facing) + Math.PI / 2) - mx * m.P.boostLean;
// m.cold：噴射に火を入れない間（面が決める。火気の使えない所）。主噴射も、背中と肩の噴射も出ず、脚と車輪と、火の要らないバーニアだけで動く
const canBoost = (m, inp) => inp.jump && !m.cold && inp.throttle !== 0 && m.fuel > 0 && !m.hot && (inp.ram || !roofNear(m));   // しぼり 0 は、噴かずに脚だけで跳ぶ（敵）。勢いだけで頭が天井に届く間は噴かない（自機も敵も）。天井を割って進む操縦は、入力の欄 ram を立てる
const legV = (P, d = P.jPrep) => Math.sqrt(2 * Math.max(0, P.fJump * G0 - G) * (P.hLift - P.hStand + d) + 2 * G * d);   // 立ち姿から脚で跳んだ時に足が離れる速さ：重さを引いた脚の力 × 蹴る長さ（しゃがみ jPrep から伸びきり hLift まで）＋溜めで沈んだ速さの分。歩き・車輪から跳ぶ時も、この速さに達したら蹴り終える（原作の跳ぶ速さは機体ごとに 1 つ。設計の見直し 59）
// 跳ぶ勢い（重さ 1 kg あたりのエネルギー × 2。1 G では、立った高さからの跳ぶ高さ × 2G）：立ち姿から溜めの深さ d で跳んだ時に、脚が伸びきった所で持つ量。蹴りは、今の速さと高さがこの量に達したら終える（歩き・車輪から跳んでも同じ高さになる。設計の見直し 73）
const legE = (P, d) => legV(P, d) ** 2 + 2 * G * (P.hLift - P.hStand);
// 速さの差を詰める時間 [横, 縦]：縦は、しぼりがすぐ効くので姿勢の戻しの固有の時間。横は、機体を傾けてから力が出るので、傾きの遅れ（姿勢の戻しの 減衰 ÷ ばね）の 4 倍より速く詰めると行き過ぎる
//  （遅れ T の力で速さを時間 τ で詰める動きは T·s² ＋ s ＋ 1/τ ＝ 0。τ ＝ 4T が行き過ぎない一番速い値。位置の差を詰める 1 ÷ 4τ と同じ決まり）
//  無重力は、姿勢によらずどの向きへも噴けるので、遅れは無い（0）
//  横へ背中と肩の噴射で進む機体（sideJet）は傾けずに力が出るので、横も縦と同じ時間
const chaseTau = P => { const u = 1 / Math.sqrt(P.airKp); return free(P) ? [0, 0] : [sideJet(P) ? u : 4 * P.airKd / P.airKp, u]; };
// 残り a を詰める速さ（止める加速 b、速さの差を詰める時間 tau）：近い所は残りに比例（1 ÷ 4τ は行き過ぎない一番速い値）、遠い所は止まりきれる速さ √(2b・残り)。2 つは傾きも同じになる所でつなぐ
//  closeD はその逆：速さ v から止まるのに要る長さ
const closeV = (a, b, tau) => { const n = 16 * tau * tau * b, l = Math.abs(a); return Math.sign(a) * (l < n ? l / (4 * tau) : Math.sqrt(2 * b * (l - n / 2))); };
const closeD = (v, b, tau) => { const n = 16 * tau * tau * b; return v < 4 * tau * b ? 4 * tau * v : v * v / 2 / b + n / 2; };
// 今の速さから止まる所の横の位置 haltX（設計の見直し 135）：敵の操縦者が「自分は的のどちら側にいるか」を決める時に、今の位置の代わりに見る。原作の機体は 14〜30 f で止まるので今の位置で決めても行き過ぎないが、2 本の脚で出せる止まる強さは原作の 1/4〜1/10（見直し 133）で、そのままでは画面の外まで行き過ぎる。
//  床の上は歩いて止まる長さ walkD。宙は、方向を離すと背中と肩の噴射で落とす機体（欄 dashJet があって惰性で進まない）は、その長さ jetHaltD、ほかは傾いて止まる長さ closeD。早めに向きを返すだけで、力は足さない
const walkD = (P, v, v1 = 0, g = G) => (v * v - v1 * v1) / (2 * P.bWalk * g) + (v - v1) * P.tWalk;   // 歩く速さ v から v1 まで落とすのに要る長さ（重さ g の床）
// 背中と肩の噴射で止まる長さ：今の速さの k 倍、強くても zgA で落とす（床は P.kv、宙は P.zgKb。どちらも噴射の式と同じ）ので、速さ c = zgA / k まで一定に落ち、そこからは 1/k 秒の割合で細る
const jetHaltD = (P, v, k = P.kv) => { const c = P.zgA / k; return v > c ? (v * v + c * c) / (2 * P.zgA) : v / k; };
const airBrake = m => m.P.dashJet && !m.P.coast && !free(m.P) ? m.P.zgA : brakeAcc(m, 0);   // 宙で横の速さを落とす強さ：方向を離すと背中と肩の噴射で落とす機体はその強さ、ほかは傾いて出せる強さ
const haltD = (P, v) => { if (P.keen) return jetHaltD(P, v); const f = Math.min(v, footV(P)); return (v * v - f * f) / (2 * P.aBrake) + walkD(P, f); };   // 止まるまでの長さ：足で止まれる速さを超える分は車輪で落とす
// 着地が見込めるときは、脚で止まれる距離を使って進行方向を決める。
const haltX = (m, landing = false) => {
  const v = Math.abs(m.vx), air = G === 0 || (!landing && inAir(m));
  const d = !air ? haltD(m.P, v) : G > 0 && m.P.dashJet && !m.P.coast ? jetHaltD(m.P, v, m.P.zgKb) : closeD(v, brakeAcc(m, 0), chaseTau(m.P)[0]);
  return m.x + sgn(m.vx) * d;
};
// 跳ぶと、溜めて蹴り終え、足が床を離れるまでの時間
const leapT = m => Math.sqrt(2 * m.P.jPrep / G) + kickT(m.P, G, 0, legV(m.P));
// 今の速さのまま（床にいる時は、ここで跳んで）進むと、着くまでに胴か頭の片側の角だけが、壁や床に当たって体が回るか。跳ぶ時は、足が床を離れるまで床の上を進む。宙で好きな向きへ押せる機体は、よけられるので見ない
const pathHits = m => {
  if (free(m.P)) return false;
  const P = m.P, b = P.box, air = inAir(m), u = air ? m.vy : legV(P), t0 = air ? 0 : leapT(m), wide = sgn(m.vx) * Math.max(-b[0], b[2]), top = Math.max(b[3], P.head);
  for (let t = 0; ; t += 1 / 60) {
    const x = m.x + m.vx * (t0 + t), y = m.y + u * t - G * t * t / 2, floor = groundRect(x, y, m.ign);
    for (const h of [b[1], top]) if (solidAt(x + wide, y + h)) return !solidAt(x - wide, y + h);   // 反対の角も当たるなら、平らに当たるので回らない
    if (u < G * t && (!floor || topOf(floor, x) >= y - P.hStand + P.hip[1])) return false;
  }
};
// 足が床を離れるまで今の回る速さのままでも、体が立っているか。溜めの間は脚の力を抜くので、回りは止められない
const leapReady = m => Math.abs(wrap(m.th + m.om * leapT(m))) < m.P.leanMax;
// 立った体の足もとから床までの高さ
const legRoom = m => m.y - groundAt(m.x, m.y, m.ign) - (m.P.hStand - m.P.hip[1]);
// 噴いて降りる間、横入力に掛ける割合。落下を止める距離に姿勢を戻す間の降下を足し、床までの高さがそれより低いほど弱める。
function landEase(m) {
  const P = m.P, down = -m.vy;
  if (down <= 0 || free(P)) return 1;
  const a = brakeAcc(m, 1, -1), stop = a > 0 ? down * (down / (2 * a) + chaseTau(P)[0]) : Infinity;
  return clamp(legRoom(m) / stop, 0, 1);
}
function chasePad(m, tv, dp, foot, win) {
  if (!m) return { mx: Math.sign(tv[0]), my: G === 0 ? Math.sign(tv[1]) : 0, jump: false };
  const P = m.P, vel = [m.vx, m.vy], brake = i => Math.max(0, brakeAcc(m, i, Math.sign(dp[i]))), err = k => [0, 1].map(i => { const u = tv[i] + (dp ? k(dp[i], brake(i), i) : 0); return (win ? clamp(u, win[i][0], win[i][1]) : u) - vel[i]; });   // win：出してよい速さの範囲 [[横の下, 上], [縦の下, 上]]（chaseWay が渡す）
  // 止める強さは、無重力では噴射の半分と見る（chaseWay と同じ）：残りの半分は、計画そのものの加速に付いていく分。全部で見ると、計画が動きを変えるたびに行き過ぎて揺れた（設計の見直し 93）。地上の段（foot）は脚で止めるので、そのまま
  // 床の上でも、止まれなくなる前に、上がれない壁の手前で押すのをやめる（宙で行く先のすき間までに止まりきれる速さに抑える chaseWay と同じ決まり。計画は点で、壁の前でぴたりと止まる）
  //  車輪で走る間は、体の側が壁の手前で噴射で落とす（stepCore の slow）ので、押したままでよい
  if (foot && !m.feet.some(f => f.st === 'RL') && blockedAhead(m, m.x, sgn(m.vx), haltD(P, Math.abs(m.vx)) + P.box[2], footAt(m), Math.abs(m.vx))) return { mx: 0, my: 0, jump: false };
  const fly = free(P); if (fly || foot) { const [ex, ey] = err((d, b) => closeV(d, fly ? b / 2 : b, 0)); return { mx: Math.sign(ex || (fly ? 0 : tv[0])), my: fly ? Math.sign(ey) : 0, jump: false }; }   // 地上で差がちょうど無い拍（計画を体へ置き直した時）は、計画の向きへ押し続ける：1 拍でも離すと、ダッシュが切れて足の歩きに替わる
  const gB = weightOf(m), tau = chaseTau(P), e = err((d, b, i) => closeV(d, b, tau[i]));
  if (m.dbg.sup) { const u = e[1] + m.vy; return { mx: Math.sign(e[0]), my: 0, jump: u > legV(P) / 2, rise: u * u / (2 * G) }; }
  if (sideJet(P)) { const u = e[0] + m.vx, T = G0 * P.thrust; return { mx: e[0] * u > 0 ? clamp(u / P.dashJet, -1, 1) : P.coast ? Math.sign(e[0]) * 0.02 : 0, my: 0, jump: gB + e[1] / tau[1] > 0, throttle: clamp((gB + e[1] / tau[1]) / T, 0, 1) }; }   // 縦は主噴射のしぼり、横は背中と肩：目標の速さへ押し、速すぎれば離して止める（離すと惰性で進む機体は、逆へ軽く押して止める）
  const T = G0 * P.thrust, Hn = Math.min(Math.abs(e[0] / tau[0]), brakeAcc(m, 0, 1) / 2), U = clamp(gB + e[1] / tau[1], win ? Hn / Math.tan(P.boostLean) : 0, Math.sqrt(T * T - Hn * Hn)), hm = Math.min(U * Math.tan(P.boostLean), Math.sqrt(T * T - U * U));
  let H = clamp(e[0] / tau[0], -hm, hm); if (m.wallN && (e[0] + m.vx) * m.wallN <= 0) H = 0;   // 壁に触れていて、目標の速さが壁から離れる向きでない（今の速さとの差で見ると、触れている間のごく小さな速さで決まりが転ぶ。設計の見直し 90）

  const a = m.th + Math.atan2(P.noz[1], P.noz[0] * m.facing) + Math.PI / 2, throttle = clamp((U * Math.cos(a) - H * Math.sin(a)) / T, 0, 1);   // a：噴射の向きの傾き（噴射口が重心の真下に来る時が 0）
  const up = (m.th - a) / P.boostLean, mx = H === 0 && m.wallN && up * m.wallN < 0 ? up : Math.atan2(H, Math.max(U, P.chaseLeanU * G)) / P.boostLean;   // up：機体が壁に沿ってまっすぐ立つ入力。胴が壁に触れ、横に行く気が無い時に使う。入力 0 だと、噴射の向きに合わせて傾こうとする首振りが、壁で傾けない胴を壁へ押しつけ、摩擦で止まった（設計の見直し 72）
  return { mx: clamp(mx, -1, 1) * (win ? 1 : landEase(m)), my: 0, jump: throttle > 0, throttle, lean: true }; }   // lean：mx は、押す向きでなく体を傾ける量。win のある追い方（chaseWay）は、床の手前で止まれる速さで降りる
// 床の上を、横の速さ v（m/s）で車輪で走り続ける入力（設計の見直し 145）
//  paceTau：車輪が速さの差を詰める時間（stepCore の係数 3 の逆数）。paceB：止まる強さ（車輪のブレーキの半分。残りの半分は、画面や坂に付いていく分）
const paceTau = 1 / 3;
const paceB = P => P.aBrake / 2;
const pacePad = (m, v) => ({ mx: clamp(v / m.P.vDash, -1, 1), dash: true });
// 飛ぶ体で計画（速さ v m/s、位置 to m）を追う（設計の見直し 90）：計画は点で、床や壁の前でぴたりと止まる。体は止まるのに長さが要るので、行く先のすき間（wayTo）の端までに止まりきれる速さより速くは追わない。
//  止める強さは噴射の半分ずつ（縦と横を同時に止める分）。見る先は、今の速さから止まるのに要る長さ。縦は、計画の所までの列のすき間に入る。横は、体が入れない列の手前で止まる：着くまでにその列の高さへ動けるか。計画の所より先では、計画の高さで入れるかも。すき間の外に出ていれば、範囲の端が逆向きの速さになり、中へ戻る。lim は wayTo と同じ
// flight がある機体は軸ごとの速度上限 max [m/s] と加速度 acc [m/s²] を使う。
function chaseWay(m, v, to, lim, flight) {
  if (!m) {
    const pad = chasePad(m, v, null);
    if (flight) pad.flight = { target: v, acc: flight.acc };
    return pad;
  }
  const P = m.P, tau = chaseTau(P), b = (i, d) => (flight ? flight.acc : brakeAcc(m, i, d)) / 2, sx = Math.sign(m.vx || v[0]) || 1, ahead = m.x + sx * (closeD(Math.abs(m.vx), b(0, sx), tau[0]) + P.box[2]);
  const near = sx * (to[0] - m.x), [lo, hi] = wayTo(m, m.x + sx * clamp(near, 0, sx * (ahead - m.x)), lim), y = clamp(to[1], lo, hi);
  const rise = (l, h) => { const a = b(0, sx), u = Math.abs(m.vx), t = a > 0 ? (Math.sqrt(u * u + 2 * a * l) - u) / a : 0, d = Math.sign(h); return d * m.vy * t + b(1, -d) * t * t / 2 >= d * h; };   // 横に l 進む間（今の速さから速めながら）に、縦に h 動けるか
  const xr = wayTo(m, ahead, lim, (l, h, g) => rise(l, h) && (l <= near || y >= g[0] && y <= g[1]))[2], vx = sx * (ahead - xr) > 1e-6 ? closeV(xr - m.x, b(0, sx), tau[0]) : sx * Infinity;
  const win = [sx > 0 ? [-Infinity, vx] : [vx, Infinity], [closeV(lo - m.y, b(1, -1), tau[1]), closeV(hi - m.y, b(1, 1), tau[1])]];
  if (flight) {
    const target = v.map((speed, i) => clamp(clamp(speed, ...win[i]), -flight.max, flight.max));
    return { mx: Math.sign(target[0] - m.vx), my: Math.sign(target[1] - m.vy), flight: { target, acc: flight.acc } };
  }
  return chasePad(m, v, [to[0] - m.x, to[1] - m.y], false, win); }
// 計画を体の近くに留める（段階 5。K の決定待ちのカードのおすすめ A【案】、設計の見直し 33）：原作の横の速め方（滑りは重さの 3〜10 倍）は 1 G の世界の車輪では出せず、計画だけが先へ行く。
//  計画と体の離れが体の腰の高さ hStand をこえたら、計画の位置を体の所へ置き直す（計画の段と数えはそのまま。原作の決まりは置き直した所から続く）。力は足さない
//   速さも体の値にするのは、地上の段と、下の must の時と、無重力。重さの中の宙では計画の速さを残す：原作の決まりは速さを少しずつ変えて折り返すので、体の速さに戻すと、いつまでも折り返せない（検証 630.2）
//  縦は計画が地上の段（foot。chasePad と同じ）のときだけ置き直す：空の段の縦は決定 A で原作の高さに合っていて、離れるのは跳び始めの一時だけ（置き直すと上がる段が体の遅れで切れる）
//  体の側は、立った体の高さ（足もと＋hStand − hip[1]）で比べて置く（しゃがんだ体の胴の中心に置くと計画の足が地形に入る）。
//   足もとは下の footAt と、体の下の地面の上面の、高い方（足は地面に少しめりこむことがある）
//  vpf：計画の速さの単位 1 あたりの m/s、sy：計画の縦の向き（原作の向き＝下が＋なら −1）。置き直したら true
//  地上の段では縦の速さを 0 にする（地上の段は地面の上にいる段。上向きの速さが残ると着く決まり（下向きの時だけ）が働かず、坂を上る間に計画の足が地形に入って止まる。
//   体の下向きの速さだけを写す形も試したが、試合 3 人目の体が計画から大きく離れた。落ちる時は計画の重さで 0 から落ちる）
//  must：計画が地形の中へ入った時。離れの大きさによらず、縦も横も体の所へ置き直す（体は地形の中へ入れないので、体が正しい。設計の見直し 101）
//  横に動ける範囲 lo〜hi（胴の中心の x、m）の端で機体を止める 2 つの面（世界の欄 sides の形。step の中の説明）。自機（game.js の sides）と、レイノス2 の人型機（l2scene.js の mapSides）が使う
// 自機だけの壁の面（w.sides の 1 つ。n：内側を向いた向き、at：面の位置）から、立った体の端が内側へどれだけ離れているか [m]（過ぎていれば負）。体の傾きによらない：中心がどこまで行けるかの決まり
const sideGap = (m, { n: [nx, ny], at }) => { const { box: b, head } = m.P; return nx * (m.x - at) + ny * (m.y - at) - (nx ? Math.max(-b[0], b[2]) : ny > 0 ? -b[1] : head); };
function sideFaces(P, lo, hi) { const hw = Math.max(-P.box[0], P.box[2]); return [{ n: [1, 0], at: lo - hw }, { n: [-1, 0], at: hi + hw }]; }
//  無重力：足で立つ高さは無いので、横も縦も同じく、胴の中心どうしで比べて置き直す（設計の見直し 106。足もとから測ると、足の縮んだ体では置き直すたびに計画が上へずれる）
// 体の足もとの縦：体を支えている足（支える足が無ければ両足）の低い方。段の角から外へ垂れた足や振り出した足は、足もとではない
const onLeg = f => f.st === 'ST' || f.st === 'RL';   // 床に着いている足か
const planted = m => m.feet.some(onLeg);   // どちらかの足が床に着いているか
const footAt = m => { const on = m.feet.filter(onLeg); return Math.min(...(on.length ? on : m.feet).map(f => f.y)); };
//  計画の位置は、物の位置と同じ点（cen の物は胴の中心、ほかは足もと）。up は、その点から立った体の胴の中心までの高さ
function pullPlan(q, e, m, vpf, sy, foot, must) { if (!m) return false; const hf = m.P.hStand - m.P.hip[1], up = e.cen ? 0 : hf, far = Math.max(m.P.hStand, m.P.box[2]);   // far：離れてよい長さは体の大きさ（脚の長さか、胴の幅の半分の大きい方）
  if (free(m.P)) { if (!must && Math.hypot(q.x - e.x, q.y + up - m.y) <= far) return false; q.x = e.x; q.y = m.y - up; q.vx = m.vx / vpf; q.vy = sy * m.vy / vpf; return true; }
  const y = Math.max(footAt(m), groundAt(e.x, m.y)) + hf - up;
  if (!must && Math.hypot(q.x - e.x, foot ? q.y - y : 0) <= far) return false; q.x = e.x; if (foot || must) q.vx = m.vx / vpf; if (foot) { q.y = y; q.vy = 0; } else if (must) { q.y = y; q.vy = sy * m.vy / vpf; }
  for (let r; (r = solidAt(q.x, q.y + up - hf + 1e-3)) && r[2] > q.y + up - hf;) q.y = r[2] + hf - up;   // 置いた計画の足もとが地形の中なら、その地形の上面へ（計画は地形の外にいる。横だけ置き直すと、坂の段の中へ入ることがある）
  return true; }
const rnd = s => (s.seed = (Math.imul(s.seed, 1103515245) + 12345) & 0x7fffffff) / 0x80000000;   // 掛け算は整数のまま（Math.imul）。ふつうの掛け算では下の桁が落ち、約 1 万回で同じ並びに戻る（検証 600.1）
const dice = (s, n) => Math.floor(rnd(s) * n);   // 0〜n−1 の整数のくじ
const sgn = v => v < 0 ? -1 : 1;
function wrap(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
// 地形：水平な上面を持つ箱の集まり [x0, x1, 上面y, 下面y]（m、y は上向き）
let SOLIDS = [[-1e6, 1e6, 0, -50]];
let ENEMIES = []; // 面に置く敵のひな形 [{x, y, hp, kind}]
function setEnemies(a) { ENEMIES = a; }
//  地形は 2 つに分けて受け取る：map＝動かない地図の箱、a＝ほかの箱（動く当たり・壊れる物・試験の床。中身を書きかえてよい）。順は map が先
//  点で引く所は rectsAt(x) を使う：横 COL m ずつの列ごとに、かかる箱の一覧を、初めて引いた時に作って覚える。一覧の順は元のまま。列の両どなりの箱も入れてあるので、x から横 COL までの幅を見る所（wayTo の胴の幅）も使える
let MAP = [], COLS = new Map(); const COL = 4;
//  FORE：種類 3 の足場を除いた一覧（種類 3 が無ければ null）、BARE：空の一覧。どちらも［ほかの箱, 地図の箱, 列の覚え］で、inTerr が使う
let FORE = null; const BARE = [[], [], new Map()];
function setSolids(a, map = []) { SOLIDS = a; MAP = map; COLS = new Map(); const near = r => r[4] !== 3; FORE = a.every(near) && map.every(near) ? null : [a.filter(near), map.filter(near), new Map()]; }
// 別の世界を作って調べる仕事 fn をして、全部の世界で 1 つの設定（重さ・作品・地形・敵のひな形）を元に戻す。遊んでいる途中の世界は、そのまま続けられる
function aside(fn) { const g = WG, game = WORK, q = [G, ENEMIES, SOLIDS, MAP, COLS, FORE]; try { return fn(); } finally { setWorld(g, game); [G, ENEMIES, SOLIDS, MAP, COLS, FORE] = q; } }
function rectsAt(x) { if (!MAP.length) return SOLIDS; const k = Math.floor(x / COL); let c = COLS.get(k);
  if (!c) COLS.set(k, c = MAP.filter(r => r[1] >= (k - 1) * COL && r[0] <= (k + 2) * COL).concat(SOLIDS)); return c; }
// 5番目の値が 1 の箱は「すり抜け足場」：上から乗れるが、下からは通り抜け、胴体は当たらない。下＋ジャンプで降りられる
// 5番目の値が 3 の箱は、2 と同じだが、奥にある物の上の足場（ヴァルケンの母艦の甲板）：支えるのは自機と、乗っている物（欄 aboard）だけ（下の inTerr）
// 5番目の値が 2 の箱は、すり抜け足場と同じだが降りられない（ヴァルケン ステージ3 の壊せる足場 42。解析 82 の 3.2）
// 8 番目の値 r[7] は「動く地形」の速さ [vx, vy]（m/s。段階 4-3）：面の係が箱を毎拍 r[7]×拍の長さだけ動かし、物理は乗っている足を一緒に運び、当たりの速さを箱に対して数える（下の step・FRAME）
// 自機だけに当たる壁は、ここ（地形の一覧 SOLIDS）に入れない：世界の欄 w.sides に置く（step の中の説明。設計の見直し 82〜85）
function groundRect(x, yMax, ign = null) { // x の位置で、yMax 以下にある一番高い上面の箱（無ければ null）。ign：降りようとしているすり抜け足場の上面（その足場には乗らない。機体の m.ign）。true なら、すり抜け足場の全部
  let g = -1e9, b = null;
  for (const r of rectsAt(x)) if (x >= r[0] && x <= r[1]) { const t = topOf(r, x); if (t <= yMax && t > g && !(r[4] && ign !== null && (ign === true || Math.abs(t - ign) < 0.05))) { g = t; b = r; } }
  return b;
}
// 弾や爆弾が x の所で y0 から y1 へ落ちる間に、上から当たる、すり抜け足場（無ければ null）。昇る物と、横へ進む物には当たらない
function shelfAt(x, y0, y1) { const r = y1 < y0 ? groundRect(x, y0) : null; return r && r[4] && topOf(r, x) >= y1 ? r : null; }
const stopAt = (w, x, y0, y1, up = 0) => solidAt(x, y1 + up) || (GAME_U[w.game].shelf ? shelfAt(x, y0, y1) : null);   // 弾と光の線が、x の所で y0 から y1 へ進んで止まる地形。up：固い所を見る点の、上へのずれ
const NOFLOOR = -1e9;   // 床が無い時の高さ
function groundAt(x, yMax, ign = null) { const r = groundRect(x, yMax, ign); return r ? topOf(r, x) : NOFLOOR; }   // その上面の高さ（無ければ NOFLOOR）
// 地形の中の点 (x, y) から、上へたどって外に出る面の高さ（重なった箱の継ぎ目は越える。地形の外の点なら y のまま）。SEAM：継ぎ目とみる幅 m
const SEAM = 0.02, FACES = [[0, 1], [0, -1], [-1, 0], [1, 0]];   // FACES：四角の上・下・左・右の面の、外を向いた向き
const standable = (P, r) => Math.abs(slopeOf(r)) <= P.mu[0] * gripOf(r);   // 四角 r の上の面に、足の静止摩擦だけで立っていられるか
function topOut(x, y) { for (let r = solidAt(x, y); r; r = solidAt(x, y + SEAM)) y = topOf(r, x); return y; }
function botOut(x, y) { let r = null; for (let q = solidAt(x, y); q; q = solidAt(x, y - SEAM)) y = botOf(r = q, x); return [y, r]; }   // 同じく下へ。外に出る面の高さと、その四角
const flatOf = r => 1 / Math.hypot(1, slopeOf(r)), flatUnder = r => r[8] === undefined ? 1 : 1 / Math.hypot(1, (r[9] - r[8]) / (r[1] - r[0]));   // 上の面・下の面までの近さ：縦の深さ 1 m が、面に直角に測って何 m か（平らなら 1）
// 動く地形（段階 4-3。決定 2026-12-16「動く当たりを物理で」の計画 4-3）：足で立っている床が動いていれば、その拍の機体の動きは床の座標で解く（ガリレイの変換。力も重さも同じで、床の加速は拍ごとの速さの差として機体にかかる）。
//  FRAME：今の拍の座標の速さ（床の上なら床の速さ、ほかは 0）。rectV：箱の、今の座標での速さ（止まった地形も、床の座標では −FRAME で動いて見える）
let FRAME = [0, 0];
const rectV = r => [(r && r[7] ? r[7][0] : 0) - FRAME[0], (r && r[7] ? r[7][1] : 0) - FRAME[1]];
// 床の滑りやすさ：箱の欄 grip（無ければ 1）を摩擦に掛ける。値は面の表の欄 grip から（設計の見直し 80。レイノス2 の床の材質：検証 364・365）
const gripOf = r => r && r.grip || 1;
// 力 (X, Y) のうち、傾き β（cB・sB：その cos・sin）の床が返せる分。力は床の面で分ける：面に直角の押す力 Fn と、面に沿う力 Ft。Ft は摩擦（係数 mu）と、車輪なら車輪の力 wheel までしか出ない。Fn は変えない（面からの高さの動きは Fn だけで決まる。設計の見直し 139）
//  足も車輪も手も、滑り出す手前で力を止める（脚と車輪の力は操縦で決められる。滑らせても、動く摩擦に落ちて弱くなるだけ。設計の見直し 162）。slip：止めている間（表示と砂ぼこり）
const holdOn = (cB, sB, mu, wheel) => (X, Y) => { const Fn = Math.max(0, Y * cB - X * sB), Ft0 = X * cB + Y * sB, lim = mu * Fn, Ft = clamp(wheel ? clamp(Ft0, ...wheel) : Ft0, -lim, lim), slip = Math.abs(Ft0) > lim;
  return Ft === Ft0 ? { X, Y, slip } : { X: Ft * cB - Fn * sB, Y: Fn * cB + Ft * sB, slip, cut: true }; };
function floorOf(m) {   // 立っている足（ST・RL）の下の動く床。踏みかえ（SW）だけの拍は前の床のまま（step）（r[7] のある箱）と、その時の箱の位置。次の拍に、箱が動いた分だけ機体を運ぶ（拍の刻みが面の拍より細かくても、運ぶのは箱が本当に動いた分）
  for (const f of m.feet) if (onLeg(f)) { const r = groundRect(f.x, f.y + 0.05, m.ign); if (r && r[7]) return { r, x: slid(r), y: r[2] }; }
  return null; }
const slid = r => r[0] + (r.run || 0);   // 床の面が、横のどこまで動いたか。欄 run：箱は止まったまま、面だけが流れた長さ m（走る艦から見た地面。field.js の belt）
function carry(m, dx, dy) { m.x += dx; m.y += dy; for (const f of m.feet) { f.x += dx; f.y += dy; if (f.x0 != null) { f.x0 += dx; f.y0 += dy; } if (f.mass) { f.px += dx; f.py += dy; } } }
function shiftV(w, vx, vy, n0, dt) { const m = w.m; m.vx += vx; m.vy += vy; for (const f of m.feet) if (f.mass) { f.pvx += vx; f.pvy += vy; } if (n0 != null) for (let i = n0; i < w.shots.length; i++) { const s = w.shots[i]; s.vx += vx; s.vy += vy; s.x += vx * dt; s.y += vy * dt; } }   // n0 から後ろ＝この拍に出た弾（床の座標で動いた 1 拍の分も戻す）
// 上面は傾いていてもよい（r[5], r[6] = 左端・右端の高さ。なければ水平）
function topOf(r, x) { return r[5] === undefined ? r[2] : r[5] + (r[6] - r[5]) * clamp((x - r[0]) / (r[1] - r[0]), 0, 1); }
// 足もとの床を x0 から x1 まで、つながった上の面をたどった高さ（坂の続きも、坂から平らへも）。段や穴で面がとぎれたら、そこの高さのまま。体を支える高さは「足の着いた点」でなく、この腰の真下の床で測る（坂で、足を踏みかえるたびに高さがとばない）
//  地図の箱は重なっている（平らな長い床の上に、坂の箱が載る）ので、今の箱の途中から上がり始める箱があれば、そちらへ移る
function floorAlong(x0, y0, x1, ign) { let r = groundRect(x0, y0 + 0.05, ign), x = x0, h = y0; const d = Math.sign(x1 - x0);
  for (let i = 0; r && d && i < 16; i++) { const end = d > 0 ? Math.min(r[1], x1) : Math.max(r[0], x1); let q = null, at = end;
    for (let c = x; ; c += d * COL) { const u = (end - c) * d > 0 ? c : end;
      for (const t of rectsAt(u)) { const e = d > 0 ? t[0] : t[1], hr = topOf(r, e); if (t !== r && (e - x) * d >= 0 && (at - e) * d > 0 && Math.abs(topOf(t, e) - hr) < 0.05 && topOf(t, e + d * 0.1) > topOf(r, e + d * 0.1) + 1e-3 && !(t[4] && ign !== null && (ign === true || Math.abs(hr - ign) < 0.05))) { q = t; at = e; } }
      if (q || u === end) break; }
    h = topOf(r, at); if (q) { r = q; x = at; continue; }
    if (end === x1) return h;
    q = groundRect(end + d * 1e-3, h + 0.05, ign); if (!q || q === r || topOf(q, end) < h - 0.05) return h; r = q; x = end; }
  return h; }
// 坂を上る時の歩く速さの、平らな所との比：歩きの表 upK・ダッシュの表 dashK（坂の傾き 0・1/2・1・2 での比。間はまっすぐつなぐ）を、進む向きに見た傾き u で引く。下りと、1 つの数の機体は 1
const UP_AT = [0, 0.5, 1, 2];
function upRate(K, u) { if (!(u > 0) || K.length < 2) return 1; let i = 1; while (i < 3 && u > UP_AT[i]) i++; return K[i - 1] + (K[i] - K[i - 1]) * clamp((u - UP_AT[i - 1]) / (UP_AT[i] - UP_AT[i - 1]), 0, 1); }
const slopeOf = r => r && r[5] !== undefined ? (r[6] - r[5]) / (r[1] - r[0]) : 0;   // 上の面の傾き
// 速さ (vx, vy) の点が、床の上の面から離れていく速さ（面に直角でなく縦で測る。坂は床の傾き、動く床は床の速さを引く）
const offTop = (r, vx, vy) => { const v = rectV(r); return vy - v[1] - (vx - v[0]) * slopeOf(r); };
// その速さで床 r に着いて、面に直角な速さを受け止めた後の、床に対する横の速さ（平らな床では、横の速さのまま。下り坂へ落ちると速くなり、上り坂へ落ちると遅くなる）
const alongTop = (r, vx, vy) => { const v = rectV(r), s = slopeOf(r); return (vx - v[0] + (vy - v[1]) * s) / (1 + s * s); };
function botOf(r, x) { return r[8] === undefined ? r[3] : r[8] + (r[9] - r[8]) * clamp((x - r[0]) / (r[1] - r[0]), 0, 1); }   // 下の面（r[8], r[9] = 左端・右端の高さ。天井の坂。なければ水平 r[3]）
// 地図の四角（px、y は下が正。[x0, y0, x1, y1, 種類, 左の上, 右の上, 左の下, 右の下]。傾きの欄は傾いた物だけ）を、世界の四角（m）に直す。H：地図の高さ px、px：1 px の長さ。どの面の係もこれを使う
const mapRect = (r, H, px) => { const y = v => (H - v) * px, o = [r[0] * px, r[2] * px, y(r.length > 5 ? Math.min(r[5], r[6]) : r[1]), y(r[3]), r[4] || 0]; if (r.length > 5) o.push(y(r[5]), y(r[6])); if (r.length > 7) { o[8] = y(r[7]); o[9] = y(r[8]); } return o; };
// 地図の四角の一覧（px。W × H px の地図）を、世界の四角にする。3 作品のどの面の係もこれを使う（設計の見直し 86）：
//  地図の端に触れる地形は、四方とも外へ F px 続く：歩く物が地図の外で底なしに落ちたり、天井や壁の外へ抜けたりしないように【案】。端に触れる地形が無い所は、外も空いている。
//  F は、128 f ごとにしか向きを決めない機体が行き過ぎる長さ（最高速 1.44 px/f で 184 px）より長く。坂は、端の高さの平らな四角を横に足す。下から抜けられる床は横にだけ続く
//  自機が地図の中から出られない壁は、ここでは作らない：game.js の sides が置く（物と弾は原作と同じく通りこして、画面の外で消える。検証 353.2）
const mapRects = (rects, W, H, px, F = 320) => rects.flatMap(r => { const [a, b, c, d, k] = r, up = b <= 0 && !k ? -F : b, dn = d >= H && !k ? H + F : d;
  if (r.length <= 5) return [[a <= 0 ? -F : a, up, c >= W ? W + F : c, dn, k]];
  const w = r.length > 7, q = r.slice(); if (!w) q[3] = dn; const o = [q]; if (a <= 0) o.push([-F, r[5], 0, w ? r[7] : dn, k]); if (c >= W) o.push([W, r[6], W + F, w ? r[8] : dn, k]); return o; }).map(r => mapRect(r, H, px));
function thinAt(x, y, k) { for (const r of rectsAt(x)) if (r[4] && (!k || r[4] === k) && x >= r[0] && x <= r[1] && Math.abs(topOf(r, x) - y) < 0.05) return true; return false; }
// 歩いて行く先（向き d、床の上を長さ len まで）に、一歩で上がれない（stepMax より高い）段や壁があるか。ys から床を列でたどる。つながった坂は、どれだけ急でも段ではない（設計の見直し 92）
//  体の高さより深く落ちる所（崖）からは、速さ v で飛び出して落ちる弧をたどり、床に着いたらまた床をたどる。len は床の上で速さ v を落としきる長さなので、宙で落とせる強さ airBrake がその強さより弱い分（slip）だけ、見る先を延ばす
//  床から浮いた箱：足が下をくぐっても胴は当たるので、天井が頭（tall：今の姿勢での高さ）より低くなる縦の面も壁と見る。床と同じく、つながって下がる天井は、どれだけ急でも壁ではない
function blockedAhead(m, x0, d, len, ys, v = 0) { const P = m.P, tall = frame(m).loc([0, P.head])[1] - ys, n = Math.ceil(len / (P.stepReach / 4)) || 1, dx = len / n, slip = v > 0 ? 1 - Math.min(1, 2 * len * airBrake(m) / (v * v)) : 1; let roof = roofAt(x0, ys + P.stepMax);
  for (let i = 0, was = x0, g = ys, fly = null, end = n; i <= end; i++) { const x = x0 + d * dx * i, top = g + P.stepMax;
    if (fly) { const y = groundAt(x, top); g = fly.y - G / 2 * ((x - fly.x) / v) ** 2; if (y >= g) { g = y; fly = null; } else if (y === NOFLOOR) return false; else end += slip; }   // 前の点の高さから下を見るので、間で床を突き抜けない
    else g = Math.max(g, floorAlong(was, g, x, m.ign));
    const over = roof; roof = roofAt(x, g + P.stepMax);
    was = x; if (solidAt(x, g + P.stepMax) || roof < g + tall && over - roof > P.stepMax) return dx * i || 1e-6;
    if (fly) continue;
    const y = groundAt(x, g + P.stepMax);
    if (y > g - P.hStand) g = y; else if (v > 0 && y !== NOFLOOR) { fly = { x, y: g }; end += slip; } else return false; }
  return false; }
// x0 から len 先までの間で、床 ys から一段で上れる最初の段（無ければ null）。段は、縁のすぐ手前の床より高い平らな面（坂を上りきった先の平地は段ではない）。
//  速いほど先まで見るので、途中の段を飛ばさないよう歩幅より細かくたどる
function nextStep(P, x0, len, ys, ign) { const n = Math.ceil(Math.abs(len) / (P.stepReach / 4)), top = ys + P.stepMax;
  for (let i = 1; i <= n; i++) { const r = groundRect(x0 + len * i / n, top, ign); if (r && !r[4] && r[5] === undefined && r[2] > ys + 0.05 && r[2] > groundAt(len > 0 ? r[0] - 1e-6 : r[1] + 1e-6, top, ign) + 0.05) return r; }
  return null; }
// 体の無い、決まりで位置を直に進める飛ぶ物を、地形で止める（原作の飛ぶ機体の共通の当たり $82:A2E6。検証 283・386・388 章。設計の見直し 94・95）。half：体の半分の高さ（m）、px：1 px の長さ、vx：横の速さ（符号だけ見る）
//  壁（中心が入った）：進んで来た側の面の外 1 px へ押し出す（$82:86F0・$8706）。天井（体の上が入った）：天井の下へ戻す（$82:8736）。床（体の下が入った）：床の上 1 px へ戻し、true を返す（$82:8752。呼ぶ側が縦の速さを 0 にする）。
//  壁と天井では、原作も速さを変えない（押し続ける）。横から低い段に入った時は、体の下が先に入るので段の上へ上がる（実機でも同じ）
function flyLand(e, half, px, vx) { const r = solidAt(e.x, e.y); if (r) e.x = vx > 0 ? r[0] - px : r[1] + px;
  const c = solidAt(e.x, e.y + half); if (c && botOf(c, e.x) > e.y) e.y = botOf(c, e.x) - half;
  const g = groundAt(e.x, e.y); if (!(g > -1e8 && e.y - half < g)) return false; e.y = g + half + px; return true; }
// 頭の上のすき間（m）：胴の上の当たりの点（頭と両肩。当たりの点の並びと同じ）から、まっすぐ上の天井まで。いちばん狭い所。壁に触れて地形に入っている点は見ない。すり抜け足場は天井でない
function roofAt(x, y) { let h = Infinity; for (const r of rectsAt(x)) if (!r[4] && x > r[0] && x < r[1] && topOf(r, x) > y) h = Math.min(h, botOf(r, x)); return h; }   // 点の上の、いちばん低い下の面（点を含む地形があれば、点より下の値になる）
function headRoom(m, fr) {
  const b = m.P.box, head = fr.loc([0, m.P.head]);
  const room = ([x, y]) => {
    // 先に肩が低い天井の下に入るとき、続いて通る頭の高さも見込む。
    const top = (x - m.x) * m.vx > 0 ? Math.max(y, head[1]) : y;
    const gap = roofAt(x, y) - top;
    return gap < 0 ? Infinity : gap;
  };
  return Math.min(room(head), room(fr.loc([b[0], b[3]])), room(fr.loc([b[2], b[3]])));
}
// 敵の操縦者の「跳ぶ」は脚だけ（stepSuit）。足が離れたあとも噴くのは、しぼり throttle を付けた時だけ（検証 430）。
// 脚で跳び、そのまま噴き続ける敵。
function flyPad(m, o, targetX) {
  if (!o.jump || !inAir(m)) return o;
  const pad = { ...o, throttle: 1 }, h = legRoom(m);
  if (targetX != null && h > 0) {
    // 立った高さを越えたら、今から制動したときの停止位置を基準に切り返す。
    const stopX = haltX(m);
    pad.mx = clamp((targetX - stopX) / Math.max(Math.abs(stopX - m.x), PXM), -1, 1);
  }
  pad.mx *= landEase(m);
  return pad;
}
const roofNear = m => G > 0 && inAir(m) && m.vy > 0 && m.vy * m.vy >= 2 * G * headRoom(m, frame(m));   // 宙で、噴かなくても勢いだけで頭が天井に届く。この間は噴かない（canBoost。噴き足すと頭を強く打って倒れる）
// 床で縦の速さ vy（上が正）を返す（$82:E9AA。検証 593.2。プ＋実）：下へ動いていて点 (x, y) が地形の中なら、符号を反対にした速さ。使うのは場面 9 の投げる物とステージ1 の最後の敵の砲台
const offFloor = (vy, x, y) => vy < 0 && solidAt(x, y) ? -vy : vy;
// 向き d（±1）の壁か、せり出した天井へ、当たってよい速さ vTrip で着けるように、今出してよい速さ [m/s]。背中と肩の噴射の半分（zgA / 2）で落とせる分を見こむ（残りの半分は、主噴射や効くまでの遅れの分）。体の点ごとに、着く時の高さで見て、手前の坂は上へたどる。触れていれば 0
function wallPace(m, fr, d) {
  const P = m.P, b = P.box, side = d > 0 ? 0 : 1, vx = Math.abs(m.vx), far = Math.max(0, (vx * vx - P.vTrip * P.vTrip) / P.zgA) + WALL_GAP; let near = Infinity;
  for (const q of [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]], [0, P.head]]) { const [x, y] = fr.loc(q); let up = 0;
    for (let u = WALL_GAP; u < Math.min(near, far + WALL_STEP); u += WALL_STEP) { const v = y + up + (vx > P.vTrip ? m.vy * u / vx : 0), r = solidAt(x + d * u, v); if (!r) continue;
      if ((r[side] - x) * d > -WALL_GAP && bareSide(r, side, v) || (r[9] - r[8]) * d < 0 && topOf(r, x + d * u) - v > v - botOf(r, x + d * u)) { near = u; break; }
      up += topOf(r, x + d * u) - v + SEAM; } }
  return near <= WALL_GAP ? 0 : Math.sqrt(P.vTrip * P.vTrip + P.zgA * near);
}
function solidAt(x, y) { for (const r of rectsAt(x)) if (!r[4] && x > r[0] && x < r[1] && y < topOf(r, x) && y > botOf(r, x)) return r; return null; }


// ── 無重力：噴射口 3 基への割り振り ──
// 機体の座標（前が +x、上が +y。左向きのときは呼ぶ側で左右を反転する）で、欲しい力 (Dx, Dy) と回す力 tau を、主噴射・背中・肩の 3 基に割り振る。
// 各基が出せる力は「向きの範囲（扇）× 上限」の中だけ。出せないときは、回す力を優先して力のほうを縮める。
// 解き方：各基の力を、扇と上限の中へ射影しながら誤差を減らす（射影勾配法）。背中の扇（270°）は上半分と下半分に分けて解く。
const ZG_L = 1.2; // 回す力の誤差を力の誤差と比べるための長さ [m]
//  扇は半角 h が 90°以下なので、中か外かと、縁への射影は、内積と外積だけで出せる（三角関数は扇ごとに 1 回）
function zgSec(p, c, h, T) { return { p, T, cx: Math.cos(c), cy: Math.sin(c), ax: Math.cos(c + h), ay: Math.sin(c + h), bx: Math.cos(c - h), by: Math.sin(c - h) }; }   // 扇：a は中心から左回りの縁、b は右回りの縁
function zgProj(o, x, y, s) { // 点 (x, y) を、扇 s（向き c ± h・大きさ T 以下）へ射影して o に入れる
  if (s.ax * y - s.ay * x > 0 || s.bx * y - s.by * x < 0) { const up = s.cx * y - s.cy * x > 0, ex = up ? s.ax : s.bx, ey = up ? s.ay : s.by, d = Math.max(0, x * ex + y * ey); x = d * ex; y = d * ey; }   // 扇の外：近い方の縁へ
  const r = Math.sqrt(x * x + y * y), k = r > s.T ? s.T / r : 1; o[0] = x * k; o[1] = y * k; }
// レイノス2 の無重力。気流に対する各軸の目標は通常 4 px/f、加速中 8 px/f（l2zgboost.py --axes）。
// 次の 1 f で速度差を埋める力と、目標速度で受ける抵抗に釣り合う力を求める。
// 実際に出せる力は 3 基の噴射の位置・角度・上限と姿勢から zgAlloc が決める。
function l2FlightAcc(input, speed, air, drag, boost, horizontal) {
  const target = input * L2_CRUISE * (boost ? 2 : 1);
  // 通常の横移動だけ、同方向に速すぎる時は入力を離した時と同じ弱い制動。
  const coast = horizontal && !boost && (speed - air - target) * input > 0;
  const limit = coast ? L2_COAST : L2_ACCEL * (boost ? 4 : 1);
  return clamp((air + target - speed) * 60 + drag * target, -limit, limit);
}
function zgThrusters(P, e, gain = 1) { // 照準の上げ角 e（機体の座標で）での 3 基の位置・扇・上限
  const mc = Math.atan2(-P.noz[1], -P.noz[0]); // 主噴射：噴射口から重心へ向かう向きが中心（今の試作と同じ）、±gimbal
  const ce = Math.cos(e), se = Math.sin(e), ox = P.st[0] - P.sho[0], oy = P.st[1] - P.sho[1];
  return [
    { p: P.noz, c: mc, h: P.gimbal, T: P.M * G0 * P.thrust },
    { p: P.bp, c: 0, h: P.bpHalf, T: P.tBack * gain },
    { p: [P.sho[0] + ce * ox - se * oy, P.sho[1] + se * ox + ce * oy], c: -Math.PI / 2 + e, h: Math.PI / 2, T: P.tSho * gain },
  ];
}
const ZG_IT = 80, ZG_EPS = 0.01;   // 繰り返しの上限と、止める変化（N。3 基とも 1 回の変化がこれより小さければ解けている）
function zgSolve(TH, D, tau, F0, half, cost) { // half: 背中の扇の上半分（+1）か下半分（-1）
  const sec = TH.map((t, i) => i === 1 ? zgSec(t.p, half * t.h / 2, t.h / 2, t.T) : zgSec(t.p, t.c, t.h, t.T)), LL = ZG_L * ZG_L;
  let F = F0.map((f, i) => { const o = [0, 0]; zgProj(o, f[0], f[1], sec[i]); return o; }), Fn = [[0, 0], [0, 0], [0, 0]], tk = 1; const Y = F.map(f => f.slice());
  let L = 3 + cost; for (const t of sec) L += (t.p[0] * t.p[0] + t.p[1] * t.p[1]) / LL;
  const st = 1 / L; let ex = 0, ey = 0, et = 0;
  const err = X => { ex = -D[0]; ey = -D[1]; et = -tau; for (let i = 0; i < 3; i++) { ex += X[i][0]; ey += X[i][1]; et += sec[i].p[0] * X[i][1] - sec[i].p[1] * X[i][0]; } };
  for (let it = 0; it < ZG_IT; it++) {
    err(Y); const kt = et / LL, tn = (1 + Math.sqrt(1 + 4 * tk * tk)) / 2, b = (tk - 1) / tn; let ch = 0;
    for (let i = 0; i < 3; i++) { const y = Y[i], f = F[i], n = Fn[i], q = sec[i];
      zgProj(n, y[0] - st * (ex - kt * q.p[1] + cost * y[0]), y[1] - st * (ey + kt * q.p[0] + cost * y[1]), q);
      const dx = n[0] - f[0], dy = n[1] - f[1]; ch = Math.max(ch, Math.abs(dx), Math.abs(dy), Math.abs(n[0] - y[0]), Math.abs(n[1] - y[1])); y[0] = n[0] + b * dx; y[1] = n[1] + b * dy; }
    const t = F; F = Fn; Fn = t; tk = tn; if (ch < ZG_EPS) break;
  }
  err(F);
  return { F, eF: Math.hypot(ex, ey), eT: Math.abs(et) };
}
// 返す値：{ F: 3 基の力, s: 欲しい力のうち出せた割合, half }。prev は前回の結果（続きから解くと速く、向きが飛ばない）。main が false なら、主噴射は使わず背中と肩だけで割り振る
function zgAlloc(P, D, tau, e, prev, gain = 1, main = true) {
  const TH = zgThrusters(P, e, gain), Dm = Math.hypot(D[0], D[1]); if (!main) TH[0].T = 0;
  // 大推力時も、噴射量を抑える項が姿勢の誤差より強くならないようにする。
  const cost = 1e-3 / Math.max(1, gain / 2);
  const ok = r => r.eF <= Math.max(300, 0.02 * Dm) && r.eT <= 400;
  const F0 = prev && prev.F ? prev.F : [[0, 0], [0, 0], [0, 0]];
  let best = null;
  for (const half of (prev && prev.half === -1 ? [-1, 1] : [1, -1])) {
    let r = zgSolve(TH, D, tau, F0, half, cost);
    if (ok(r)) { best = { F: r.F, s: 1, half }; break; }
    let lo = 0, hi = 1, got = null; // 力を縮めて、回す力を保ったまま出せる最大を探す
    for (let k = 0; k < 6; k++) { const s = (lo + hi) / 2; r = zgSolve(TH, [D[0] * s, D[1] * s], tau, got ? got.F : F0, half, cost); if (ok(r)) { lo = s; got = { F: r.F, s, half }; } else hi = s; }
    if (!got) { r = zgSolve(TH, [0, 0], tau, F0, half, cost); got = { F: r.F, s: 0, half }; } // 力は出せない。回す力だけ、出せるぶんを出す
    if (!best || got.s > best.s) best = got;
  }
  best.TH = TH;
  return best;
}

// 面をまたいで持ち越す物の入れ物：v＝ヴァルケンの武器（原作どおり持ち越す）、won＝結末を分ける目標を果たした場面（vscene.js が書く）
const newCarry = () => ({ v: null, l: null, gate: null, wing: {}, task: '', hp: 1, found: [] /* この任務で拾った装備（ガンハザード） */, score: { v: 0, l: 0 }, count: 0, won: {}, flag: {}, warned: 0, seed: 20261130, clock: 0 });   // clock：任務の経過（H 時からの秒。自機が動き出す前はマイナス。src/order.js の時計）。v・l：武器の一式（ヴァルケン・レイノス。中身は game.js の GAMES が入れる）。hp：自機の耐久力の割合。warned：耐久が少ない警告の会話を、もう出した（1 ＝ 満タン。機体を替えても使えるように、J ではなく上限に対する割合。検証 363）。score：ヴァルケンの得点（下の VPTS）。flag：面をまたぐ物語の印（レイノス2 の任務 3 の late3 など）。seed：レイノスの、面が替わっても続く乱数の種（面の状態の欄 luck から引く）
// 積んだ装甲の重さ：機体の重さを、値の組の k 倍にする。力（脚・噴射・車輪・制動）は変わらないので、重さの倍数か加速で書いた値は k で割る。だから重いほど、跳び・走り出し・上昇が鈍る
//  形は同じとして、慣性も k 倍。姿勢の戻しなどの制御の強さは変えない（出せる力の上限の中で働く）。何度呼んでも、いつも値の組から数えた k 倍（m.load）になる
const FORCES = ['fLeg1', 'fLeg2', 'fJump', 'thrust', 'rcs', 'aWalk', 'aDrive', 'pw', 'aBrake', 'bWalk', 'drag'];
const bareM = m => m.P.M / (m.load || 1);   // 積んだ装甲を除いた重さ：外から受ける力を「自機の重さの何倍」で書いた所が使う（重くなっても、受ける力は同じ）
// 機体の値の組に数を掛ける（t：欄の名前 → 倍）。何度呼んでも、いつも元の値から数えた倍になる
function tuneTo(m, t = {}) { const was = m.tuned || {}; for (const k in { ...was, ...t }) m.P[k] *= (t[k] || 1) / (was[k] || 1); m.tuned = t; }
function setLoad(m, k) { const r = k / (m.load || 1), P = m.P; m.load = k; P.M *= r; P.I *= r; for (const f of FORCES) P[f] /= r; }
function newWorld(ps = PSETS.valken) {   // ps：機体の値の組（PSETS の 1 つ）。機体は組の複製を持つ（自機の値を画面や試験が書きかえても組は変わらない）。無ければ基準の機体ヴァルケン
  const mp = cloneP(ps), w = {
    t: 0,
    carry: newCarry(),   // 面をまたいで持ち越す物（newCarry）。画面の版では game.js が面をまたいで同じ物を入れる
    m: {
      P: mp,   // 機体の値の組（段階 3：機体の値は機体に持つ。物理の関数は m.P を読む）
      x: 0, y: mp.hStand - mp.hip[1], vx: 0, vy: 0, th: 0, om: 0, facing: 1, lf: 1, aim: 0,
      feet: [{ x: mp.hip[0] + mp.standX, y: 0, st: 'ST', t: 0, x0: 0 }, { x: mp.hip[0] + mp.standX, y: 0, st: 'ST', t: 0, x0: 0 }],
      jump: false, jumpT: 0, ign: null, ignT: 0, acmd: 0, press: 0, aAct: 0, vcmd: 0, downT: 0, burnT: Infinity, steps: 0, getup: 0, hp: 0, hpMax: 0, chips: 0, lv: 1, fuel: 1, cdMG: 0, cdCN: 0, rc: 0, rcv: 0, aRc: 0, shoved: 0, boost: false, gim: 0,
      dbg: { p: 0, pReq: 0, cop: 0, Fx: 0, Fy: 0, lo: 0, hi: 0, slip: false, cp: 0, sup: 2 },
      ev: [], // このステップで起きた出来事（描画・効果用。物理の 1 刻みごとに消える。原作のフレームの拍子で考える操縦者は見ないで、数え steps を見る）
    },
    shots: [], blasts: [], turn: { c: 0, b: null } /* 順番待ちの爆発（stepTurns） */, items: [], loose: [], note: null, downs: 0, seed: 1,   // blasts：傷の続く爆発（blastAdd）。seed：弾の動きの乱数（rnd）の種
    aMag: 0,   // aMag：磁石の靴が床を引く強さ [m/s²]（場所の値。無重力の床のある場面が入れる。0 で切れている）
    enemies: ENEMIES.map(e => Object.assign({ cd: 1 + (e.x * 7.3 % 2.6), hp0: e.hp }, e)),
  };
  setGame(w, 'v'); fullHp(w, 256);   // 遊びでは、作品と耐久力を game.js の applyMech が入れ直す
  return w;
}
// ── 作品の単位（2026-12-16 案 H）：自機の耐久力と受ける傷は J で持つ。原作の数（耐久力 256・傷 28 など）は「作品の単位 × J」──
//  hit：自機の耐久力・受ける傷の 1 あたり、en：敵の耐久力 1 あたり。どちらもバルカンの威力 1 あたりの J（DMGJ）の何倍か
//  ヴァルケンはバルカンの単位。レイノスは 1 ＝ バルカン 18（敵の耐久力は原作の値 ＋ 1。解析 04 の 11 章）。レイノス2 は傷 1 ＝ L2K（MG-100 の中の段 26 ＝ バルカン 18。決定 2026-12-16）
//  敵の耐久力は原作の数のまま持ち、弾のエネルギーを w.enJ で割って減らす（enDmg。換算はそこ 1 か所）
function setGame(w, g) { w.game = g; w.dmgJ = GAME_U[g].hit * DMGJ; w.enJ = GAME_U[g].en * DMGJ; w.hurtSum = 0; }   // hurtSum：受けた傷の合計 J（loseJ が足す。レイノス2 の画面の DP＝$2FFC40＋$2FFC42。検証 56.1）。hurtK：受ける傷の倍率の決まり（作品の係が入れる。レイノス2 は自機の動きの状態で変わる：vscene.js の L2HURT）
// 耐久力を満たす：n は面の作品の単位の数。hpK は別の作品の機体で出たときの倍率（機体の耐久力 J ÷ 面の作品の機体の耐久力 J。画面の applyMech が入れる）
function fullHp(w, n) { const m = w.m; m.hp = m.hpMax = n * w.dmgJ * (w.hpK || 1); }
// 自機が傷を受ける（n は面の作品の単位）。無敵（w.ghost）と、面の成功が決まったあと（w.over。game.js の judge）は loseJ が受けない
function hurt(w, n) { const m = w.m; if (m.hp <= 0) return; if (!loseJ(w, n * w.dmgJ)) return; m.ev.push(['hit', m.x, m.y]); if (m.hp <= 0) m.ev.push(['dead', m.x, m.y]); }
// 耐久力を E [J] 減らす（自機の傷はすべてここを通る）。作品の単位の J は割り切れない数（例 2613.33 J）なので、ちょうど 0 になるはずの残りが計算の丸めで 1e-11 J ほど残ることがある。耐久力の 1e-9 未満の残りは 0 とみなす
//  傷のあとの無敵：作品の iframe（GAME_U）の行 [受けた傷がこれ以上なら, 何 f] の間は傷を受けない。sum：同じフレームの傷は足し合わせる。無ければ、同じフレームの次の傷から受けない（レイノス2 は 1 発ごとに数えを書く：200 以上 17 f、50 以上 9 f。$06033208〜$06033248。敵の L2HIT と同じ値。プ、実は 128 の傷が 10 f おき。検証 298・599.2）（ヴァルケン 24 f：$82:93E9 の数え $7E196A。解析 82 の 1 章。プ＋実）。押す力はこの間も効く（呼ぶ側が別に入れる）
//  受けたら true。フレームは 1/60 秒（w.t から）
// 無敵（w.ghost。画面の無敵と試験）の意味は 1 か所にまとめてここに書く（設計の見直し 27）：負けない＝傷を受けない（loseJ）・押されない（pushMe）・世界の外や画面に置いていかれても失敗にならない（game.js の out、stage2.js）。体はそこにある（弾も触れる物も当たる）。ただし無重力の地形だけはすり抜け、磁石の靴も切れる（試験で運ぶため。下の step。地図の外へ出ないよう stage2・stage3 が位置で止める）
// 耐久力を J で失う。無敵（w.ghost）は失わず、押されもしないが、体はそこにある（弾は体に当たって止まる）
// 世界のフレームの時計（原作の全体の時計にあたる。レイノスの $804C など。検証 186・187）：世界の時刻 w.t を 60 Hz のフレームの数にしたもの。時計に合わせて変わる物はこれを見る
// BURST の段（検証 186）：印は始め $10、次からは表 $7680（10 12 11 13 14 10 11 12）の 1 つだが、どれも $10 を含み、段 1 が時計の 4 の倍数で終わるので下の桁は効かない（時計 256 通りで同じ。2 回目からの段 2 はいつも 16 f）。
//  原作は段 0 が 1〜17 f（平均約 5）、1 回目の段 1・段 2 は時計に合わせて短くなりうる
const BURST = { mark: 0x10, down: 12 };
function clockOf(w, offset = 0) { return Math.floor((w.t - offset) * 60 + 1e-6); }
// 自機の耐久の自然な戻り（作品の表 REGEN。場面の係が原作の 1 f に 1 回呼ぶ）：rate[番号 − from − 2 × 段] を貯め、256 に達するたびに 1 回分の耐久を戻す。段 ＝ 耐久 ÷ 満タン × 段の数 steps（切り捨て）。番号は no(一式の fit)：機体の番号 mend で引くのはレイノス2 の表だけ（ほかの作品の機体は LEYNOS 2 の番号）。1 回の量は fit の heal（無ければ 1）。hold：傷を受けてから戻り始めるまでの f［ふつう, 会心］。pow：一式の力 m.wv.pow が 0 なら戻らない（力を持たない一式では見ない）
//  l：レイノス（$10100。128 f に 1）。l2：レイノス2（検証 297.2。プ $06027492・表 $06025535 ＋実：耐久 40 から 300 f で 86 戻る）。強い印は会心の時に付く（$060331B4：24/16 倍にした所で ＋5 ← 4。プ。待ち 115 f は検証 302.2 の実）
const REGEN = { l: { rate: [2], from: 0, no: () => 0, steps: 1, hold: [0, 0] }, l2: { rate: [41, 44, 47, 50, 53, 56, 59, 62, 64, 66, 67, 69, 71, 73, 75, 78, 80, 83, 85, 88, 91, 95, 98, 102, 107, 111, 116, 122, 128, 135, 142, 151, 160, 171, 183, 197, 213, 233], from: 6, no: f => f.mend ?? 20, steps: 8, hold: [64, 112], pow: 1 } };
//  hurting：傷を受けて戻りを待つ間か（0 いいえ、1 ふつうの傷、2 会心）。計器の文（src/note.js）も同じ数えで出る（検証 302.2）
function hurting(w) { const R = REGEN[w.game], c = w.hurtCrit ? 1 : 0; return R && w.hurtF != null && clockOf(w) - w.hurtF < R.hold[c] ? 1 + c : 0; }
function regen(w) { const m = w.m, R = REGEN[w.game]; if (m.hp <= 0 || hurting(w) || (R.pow && m.wv && m.wv.pow <= 0)) return;
  const F = m.wv && m.wv.fit || {}, q = Math.min(R.steps - 1, Math.floor(m.hp / m.hpMax * R.steps));
  w.heal = (w.heal || 0) + R.rate[R.no(F) - R.from - 2 * q];
  if (w.heal < 256) return;
  w.heal -= 256;
  m.hp = Math.min(m.hpMax, m.hp + (F.heal ?? 1) * w.dmgJ);
}
// aboard：面の始まりに乗り物の中にいる間（game.js の ENTER の ride）。体は乗り物の中なので、傷も押す力も受けない（原作は、自機がまだ出ていない）
// waiting：面や試合の始まりで、相手も待つ間（w.enter の欄 all）。相手の操縦と、撃つ処理は休む。noIn：始まりの動きをしない世界（試験の enter: false）
const waiting = w => !!(w.enter && w.enter.all);
const bothWait = (w, hold) => { if (!w.noIn) w.enter = { E: {}, off: 1, hold, hums: [], all: 1 }; };
const aboard = w => !!(w.enter && w.enter.ride);
// 損傷を次に数える時刻は胴・盾・味方ごとに持つ。接触と力積はこの判定の前に処理する。
function acceptDamage(w, target, f, energy, unit = w.dmgJ) {
  const K = GAME_U[w.game].iframe, safe = target.safe;
  if (safe && f < safe[1] && !(K.sum && f === safe[0])) return false;
  // 割ってから比べると、損傷 50 が 49.999… に丸まる。両辺を同じ単位で比べる。
  const q = K.rows.find(row => energy >= row[0] * unit);
  if (q && safe?.[0] !== f) target.safe = [f, f + q[1] + 1];
  return true;
}
function loseJ(w, E) { if (w.ghost || aboard(w) || w.over && !w.over.why || spent(w.m)) return false; const m = w.m, f = clockOf(w); if (w.hurtK) E = w.hurtK(w, E / w.dmgJ) * w.dmgJ;
  if (!acceptDamage(w, w, f, E)) return false;
  w.hurtF = f; w.hurtN = E / w.dmgJ; m.hp -= E; w.hurtSum += E; if (m.hp < m.hpMax * 1e-9) m.hp = Math.min(m.hp, 0); return true; }
const hpN = w => w.m.hp / w.dmgJ;   // 耐久力を面の作品の単位で（表示と試験の出力）

// 自機側の弾が敵の箱に入っているか（敵の種類ごとの箱）
// ── 敵の当たりの箱（弾が当たる範囲）。[左, 下, 右, 上]：敵の位置からの m（2026-12-16 案 F：当たりは箱だけで決める）──
// 物が箱を持てばそれ：hb ＝ 箱の並び（原作の箱の行から pxBoxes で作る。どれかに入れば当たり）。mirB：向き face が左なら横を返す（レイノス2。$060209A2。ヴァルケンは向きを見ない）。持たない物は種類の表 KINDS の box。
//  物理の体を持つ機体は、箱でなく体の形で当たる（hitEn）
// ── 物の種類の表 KINDS（段階 3。structure-proposal 2.2）。物理が自分で動かす種類の行。表に無い種類は '_'（固定砲台）──
//  form：PLAN 6.2 の 3 形（mech＝脚のある機体・body＝剛体・terrain＝地形に付く物）。pilot：機体の操縦者（既定。物が en.pilot を持てばそちら）
//  step：mech 以外を 1 歩動かす関数。box：当たりの箱 [左, 下, 右, 上]（m。前の EN_BOX）。円盤・箱・砲台は原作の表の箱（pxBox。検証 190：砲台 $83:9301 は 48×48、箱 $83:CDD0 は 20×20、円盤 $83:8014 は 32×32、どれも位置が中心）。suit・walker の box は物理の体を持つ機体では使わない（hitEn は胴体の形）
//  item：アイテムの箱（壊すとアイテムを出す。誘導弾はねらわない）。barY：開発用の耐久力の表示を上げる量（絵の px）
//  ext な物（面の係が自分で動かす物）は、操縦者が無ければ物理は動かさない
// 原作の当たりの箱（横の始め, 幅, 縦の始め, 高さ。物の位置からの px、縦は下が＋。ヴァルケン $82:84F4 の表の 1 行。検証 190）を、試作の箱 [左, 下, 右, 上]（m、上が＋）へ。
//  px：1 px の長さ。dy：試作の置き場を原作の位置から下げた px（箱は原作の位置に付くので、その分上へ）
//  箱の 5 つ目が 1 なら、弾を止めて傷を通さない板（ガンハザードの札 3 の箱）
function pxBox(b, px, dy = 0) { return [b[0] * px, -(b[2] + b[3] - dy) * px, (b[0] + b[1]) * px, -(b[2] - dy) * px, ...(b[4] ? [1] : [])]; }
//  boxes：箱の並び（どれかに入れば当たり）。書き方は 原作の 1 行 [横の始め, 幅, 縦の始め, 高さ]・その行の並び・真ん中の箱 [横の半分, 縦の半分]（＝[−a, 2a, −b, 2b]）
function pxBoxes(q, px, dy) { return !q.length ? [] : (Array.isArray(q[0]) ? q : [q.length === 2 ? [-q[0], 2 * q[0], -q[1], 2 * q[1]] : q]).map(b => pxBox(b, px, dy)); }
const KINDS = {
  suit: { form: 'mech', hp: 160, pilot: suitPilot, box: [-16 * PXM, -5 * PXM, 16 * PXM, 45 * PXM], barY: 56 },
  walker: { form: 'mech', hp: 80, pilot: walkerPilot, box: [-16 * PXM, -5 * PXM, 16 * PXM, 45 * PXM], barY: 56 },
  saucer: { form: 'body', step: stepSaucer, box: pxBox([-16, 32, -16, 32], PXM), barY: 10, v: pxf(1.5, PXM), up: 48, gap: 140, arc: [0x30, 0xCF], len: 0x20, shot: 5, dmg: 6 },   // 円盤（種類 18）：1.5 px/フレーム、140 フレームごとに撃つ。弾 2.5 px/フレーム・威力 6 は原作
  box: { form: 'terrain', step: stepItemBox, box: pxBox([-10, 20, -10, 20], PXM, 9), gives: en => [boxKind(en.sub == null ? 2 : en.sub)], barY: 12 },   // 置き場は原作の位置から 9 px 下（stage1・2・3、vscene の itemBox）
  _: { form: 'terrain', step: stepTurret, box: pxBox([-24, 48, -24, 48], PXM), barY: 0, shot: 5, dmg: 14, hp: 72 },   // 固定砲台：間隔・向きの範囲は置き場の副番号ごと（GUN0A）。弾 2.5 px/フレーム、耐久力 72 は原作のプログラムから。弾の傷 14 は原作の実測（設計の見直し 13）
};   // 円盤・箱・砲台の箱は原作の表（検証 190）
const kindOf = en => KINDS[en.type] || KINDS._;
const NEAR = { x: 35.5, y: 24.3 };   // 自機が近いとみる範囲（ヴァルケンの画面ほど。砲台は撃つ、眠る操縦者は起きる、円盤はこの 1.3・1.6 倍で動く）
function enBoxes(en, L = en.hb || [kindOf(en).box]) { return en.mirB && en.face < 0 ? L.map(([l, d, r, t, ...plate]) => [-r, d, -l, t, ...plate]) : L; }
const enBox = en => { const L = enBoxes(en); return L.length ? L.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]) : [0, 0, 0, 0]; };   // 箱の並びを全部囲む 1 つ
// 絵の下の端が物の位置に来る物か（位置が足もと）：機体と、箱が位置から上だけにある物。ほかの物と、箱の無い物（絵だけのシャトルなど）は、絵のまん中が位置
function onFeet(e) { const b = enBox(e); return kindOf(e).form === 'mech' || (b[1] >= 0 && b[3] > b[1]); }
// 弾が抜ける物（欄 thru：1 か、そうである間 true を返す関数）。原作の当たりの箱が空の物で、触れても何も起きない：奥から近づく・昇って来る・現れる間（検証 477・478・569）、爆発、絵だけの部品、弾に当たらない味方。
//  弾が当たって止まるが、傷を受けず光りもしない物は欄 hard（harmEn が見る。検証 568・569）
const isThru = en => typeof en.thru === 'function' ? en.thru(en) : !!en.thru;
function hitEn(en, x, y) { if (isThru(en)) return false; const PS = en.w && en.w.m && PSETS[en.pset || en.type]; if (PS) return bodyHit(en.w.m, PS, x, y);   // 物理の体を持つ機体は、自機と同じく機体の形（胴体と脚）で当たる
  const dx = x - en.x, dy = y - en.y; return enBoxes(en).some(b => dx > b[0] && dx < b[2] && dy > b[1] && dy < b[3]); }
// 敵の当たりが世界の箱 [左, 下, 右, 上]（m）と重なるか（自機の touchMe と同じ見方）
function boxOver(en, b) { if (isThru(en)) return false; const PS = en.w && en.w.m && PSETS[en.pset || en.type]; return PS ? !!shapeBox(en.w.m, PS, b) : enBoxes(en).some(e => boxMeet([en.x + e[0], en.y + e[1], en.x + e[2], en.y + e[3]], b)); }
// 機体の当たりの形は 1 つ：胴体（値の組 PS の box と頭の点 head。胴体座標）と、脚（legPose の関節の線に太さ legR を付けた物）。自機も、物理の体を持つ敵も、弾にも触れる物にも同じ形を使う。
//  胴体の形から：ユーザーの方針 2026-12-16（試作 218）。脚まで：ユーザーの決定 2026-12-22（検証 309 章：原作は 3 作品とも足もとまで当たる。設計の見直し 62）。しゃがむ・跳ぶの姿勢は、関節からそのまま出る
const firm = m => !inAir(m) && !m.fallen && !m.jump && Math.abs(m.vx) < FIRM, FIRM = 1;   // 止まって立っているか（乗り降り・修理）。FIRM：止まっているとみる速さの上限 m/s【案】
const inAir = m => m.feet.every(f => f.st === 'AIR');   // 足が全部浮いている（原作の「空中」の印。操縦者が見る）
function toBody(mm, x, y) { const c = Math.cos(mm.th), s = Math.sin(mm.th), rx = x - mm.x, ry = y - mm.y; return [mm.facing * (c * rx + s * ry), -s * rx + c * ry]; }   // 世界の点を胴体座標（前・上）へ
function trunkHit(mm, PS, x, y) { const [lx, ly] = toBody(mm, x, y), b = PS.box; return lx > b[0] && lx < b[2] && ly > b[1] && ly < Math.max(b[3], PS.head); }
// 脚の線：足ごとに [足, 股関節, 足首, [大腿, 脛, 足]]。足の線は足首を通って足裏と平行（足首の高さと太さ legR がほぼ同じなので、下の端が足裏になる）。線は [x0, y0, x1, y1]
function legLines(mm) { const h = frame(mm).hip; return mm.feet.map(ft => { const q = legPose(mm, ft), a = [q.ax, q.ay], u = [mm.lf * Math.cos(q.foot), Math.sin(q.foot)], e = l => [a[0] + l * u[0], a[1] + l * u[1]], b = e(-mm.P.heel), t = e(mm.P.toe); return [ft, h, a, [[...h, q.kx, q.ky], [q.kx, q.ky, ...a], [...b, ...t]]]; }); }
const legFar = (mm, x, y) => { const P = mm.P; return Math.hypot(x - mm.x, y - mm.y) > Math.hypot(...P.hip) + P.lAir + P.toe + P.legR; };   // 脚の届かない遠さ（脚の形を求める前に外す）
// 点が当たった脚：[足, 股関節, 股関節の側の割合 u（足首 0〜股関節 1）]。外れなら null
function legHit(mm, PS, x, y) { if (legFar(mm, x, y)) return null;
  for (const [ft, h, a, L] of legLines(mm)) for (const [x0, y0, x1, y1] of L) { const dx = x1 - x0, dy = y1 - y0, t = clamp(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1e-9), 0, 1);
    if (Math.hypot(x - x0 - dx * t, y - y0 - dy * t) < PS.legR) { const ux = h[0] - a[0], uy = h[1] - a[1]; return [ft, h, clamp(((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy || 1e-9), 0, 1)]; } }
  return null; }
function bodyHit(mm, PS, x, y) { return trunkHit(mm, PS, x, y) || !!legHit(mm, PS, x, y); }
// 当たった弾の力積：胴体なら当たった点へ。脚は重さの無い棒なので、両端（股関節 h と足 a）に分かれる：棒の上のてこの割合 k で分け、線 a–h から外れて当たった分の回す力は、両端の横向きの力の組 c で釣り合わせる（全体の運動量と回る勢いは変わらない。設計の見直し 158）。
//  足の側の分は、床に着いた足なら床が、宙で振れる足（f.mass）なら足の重さが受ける。運んでいる途中の足など、動きが決まっている足は受けられないので、全部を股関節へ
// 股関節へ伝える力積を [a b; c d] で表す。残りを足首に渡す。
// 同じ配分で、脚の途中にある接触点の速度と衝突時の慣性も求める。
function legLoad(m, x, y) {
  const L = trunkHit(m, m.P, x, y) ? null : legHit(m, m.P, x, y);
  if (!L) return null;
  const [foot, h, k] = L;
  if (foot.st !== 'ST' && !foot.mass) return { h, a: 1, b: 0, c: 0, d: 1 };
  const [ax, ay] = foot.mass ? [foot.px, foot.py] : [foot.x, foot.y + m.P.ankle];
  const X = h[0] - ax, Y = h[1] - ay, l2 = X * X + Y * Y || 1e-12;
  const rx = (x - ax - k * X) / l2, ry = (y - ay - k * Y) / l2;
  return { foot, h, a: k + Y * ry, b: -Y * rx, c: -X * ry, d: k + X * rx };
}
function strike(m, x, y, jx, jy, leg = legLoad(m, x, y)) {
  if (!leg) return impulse(m, x, y, jx, jy);
  const { foot, h, a, b, c, d } = leg;
  const qx = a * jx + b * jy, qy = c * jx + d * jy;
  impulse(m, ...h, qx, qy);
  if (foot?.mass) {
    foot.pvx += (jx - qx) / m.P.mFoot;
    foot.pvy += (jy - qy) / m.P.mFoot;
  }
}
// 車（脚の無い、地面を走る物。物の欄 car に表 VCAR の行。試作 603）：重さのある 1 つの点として、位置から h px 下で地面に乗る。地面にいる間だけ、床の摩擦 μ×重さ までの力で、走る速さ walk（平らと坂。機体の VK_WALK と同じ並び）× mx へ寄せる。浮いている間は落ちるだけ。前の half px の先で、続きの床から h px 上が壁なら止まる（坂は壁ではない）。下から抜けられる床は、足もとより上にあれば乗らない（背の高い車が下をくぐる）
//  VCAR：tank 場面 7 の種類 38（組 $83:A21B）、jeep 場面 12 の種類 6C（組 $83:C1E9）、ghvan ガンハザード面 1-1 のトレーラー（走る速さは実、half は絵の長さ）、ghquad・ghtank 面 2-5 の 4 本足の機体と戦車（同じ）。ghslp・ghslh 面 5-5 のスレイプニルの体と、外れた頭。h は物の ＋10、half は撃たれる箱、walk は組の ＋0E〜（プ＋実）。M 重さ kg【案】
const VCAR = { tank: { h: 16, half: 32, walk: [0.625, 0.5, 0.4375, 0.375], M: 30000 }, jeep: { h: 8, half: 12, walk: [1.0625, 1.125, 0.5, 0.375], M: 1500 }, ghvan: { h: 17, half: 38, walk: [0.7], M: 12000 }, ghquad: { h: 20, half: 22, walk: [1.35], M: 7000 }, ghtank: { h: 41, half: 44, walk: [1.35], M: 45000 }, ghsap: { h: 17, half: 50, walk: [1.35], M: 30000 }, ghmid: { h: 57, half: 47, walk: [1.4], M: 60000 }, ghheli: { h: 24, half: 40, walk: [0], M: 9000 }, ghbsn: { h: 41, half: 36, walk: [0], M: 12000 }, ghgaunt: { h: 40, half: 56, walk: [0], M: 14000 }, ghfly: { h: 11, half: 17, walk: [0], M: 3000 }, ghescap: { h: 16, half: 32, walk: [0], M: 8000 }, ghjav: { h: 22, half: 38, walk: [0], M: 8000 }, ghspot: { h: 16, half: 8, walk: [0], M: 1200 }, ghfive: { h: 40, half: 30, walk: [0], M: 9000 }, ghjet: { h: 16, half: 34, walk: [0], M: 4000 }, ghzert: { h: 30, half: 26, walk: [0], M: 24000 }, ghzerl: { h: 43, half: 20, walk: [0], M: 20000 }, ghcam: { h: 17, half: 44, walk: [0], M: 10000 }, ghbug: { h: 11, half: 12, walk: [1.25], M: 1800 }, ghapc: { h: 12, half: 33, walk: [1.75], M: 14000 }, ghbmr: { h: 19, half: 19, walk: [0], M: 1500 }, ghhvt: { h: 70, half: 50, walk: [0], M: 24000 }, ghslp: { h: 76, half: 40, walk: [1.75], M: 90000 }, ghslh: { h: 24, half: 24, walk: [0], M: 12000 },
  sled: { h: 6, half: 24, walk: [0], M: 7000, mu: 0.4 } };   // sled：動けない機体を載せて引く、鉄のそり（機体ごとの重さ。mu は鋼と舗装の動摩擦。src/tow.js）
function carStep(e, mx, dt) { const C = e.car, h = C.h * PXM, d = 4 * PXM, at = x => { let g = groundAt(x, e.y); while (g > e.y - h + Math.max(d, -e.vy * dt) && thinAt(x, g)) g = groundAt(x, g - 0.06); return g; }, on = e.y - h <= at(e.x) + PXM / 2;
  if (on) { const a = at(e.x - d), b = at(e.x + d), up = a > -1e8 && b > -1e8 ? sgn(mx) * (b - a) / (2 * d) : 0, v = mx * pxf(C.walk[0], PXM) * upRate(C.walk.map(u => u / C.walk[0]), up), f = (C.mu ?? B.mu[0]) * G * dt; e.vx += clamp(v - e.vx, -f, f); }
  e.vy = on && e.vy <= 0 ? 0 : e.vy - G * dt; const nx = e.x + e.vx * dt, nose = nx + Math.sign(e.vx) * C.half * PXM; if (e.vx && solidAt(nose, Math.max(e.y, on ? floorAlong(e.x, at(e.x), nose) + h : -1e9))) e.vx = 0; else e.x = nx;
  e.y += e.vy * dt; const g = at(e.x); if (g > -1e8 && (e.y - h < g || on && e.vy <= 0 && e.y - h < g + d)) { e.y = g + h; e.vy = 0; } }   // 坂を下る間も地面から離れない（4 px までの段）
// 車が今の速さから摩擦で止まる所の横の位置（機体の haltX と同じ役）
const carHaltX = e => e.x + e.vx * Math.abs(e.vx) / (2 * (e.car.mu ?? B.mu[0]) * G);
// 弾と拳が、当たった物を押す：機体は当たった所で受け（strike）、車は重さの中心で受ける
// 体を投げ出す：脚を固めて、胴も宙の足も同じ速さだけ変える（胴だけを押すと、残された足に引かれて、体が前へ回る）
function hurl(en, vx, vy) { const m = en.w ? en.w.m : en; m.vx += vx; m.vy += vy; if (en.w) for (const f of m.feet) if (f.mass) { f.pvx += vx; f.pvy += vy; } }
function shove(en, x, y, jx, jy) { if (en.w) strike(en.w.m, x, y, jx, jy); else { en.vx += jx / en.car.M; en.vy += jy / en.car.M; } }
// 胴体の箱（頭まで）の、世界での外接の箱 [x0, y0, x1, y1]
function bodyBox(mm, PS) { const c = Math.cos(mm.th), s = Math.sin(mm.th), b = PS.box, top = Math.max(b[3], PS.head);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const lx of [b[0], b[2]]) for (const ly of [b[1], top]) { const u = mm.facing * lx, x = mm.x + c * u - s * ly, y = mm.y + s * u + c * ly;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return [x0, y0, x1, y1]; }
const boxMeet = (q, b) => q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1];
// 線分が箱の内部を通る区間。始点を 0、終点を 1 とする。辺をなぞるだけなら当たらない。
function boxTimes(x0, y0, x1, y1, b, r) { let t0 = 0, t1 = 1;
  for (const [p, d, lo, hi] of [[x0, x1 - x0, b[0] - r, b[2] + r], [y0, y1 - y0, b[1] - r, b[3] + r]]) { if (Math.abs(d) < 1e-9) { if (p <= lo + 1e-9 || p >= hi - 1e-9) return null; continue; }
    const a = (lo - p) / d, c = (hi - p) / d; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); if (t1 - t0 <= 1e-9) return null; }
  return [t0, t1];
}
// 脚や盾の線が箱と重なる所の外接の箱。
function lineBox([x0, y0, x1, y1], b, r) {
  const times = boxTimes(x0, y0, x1, y1, b, r);
  if (!times) return null;
  const [t0, t1] = times;
  const X = [x0 + (x1 - x0) * t0, x0 + (x1 - x0) * t1], Y = [y0 + (y1 - y0) * t0, y0 + (y1 - y0) * t1]; return [Math.min(...X) - r, Math.min(...Y) - r, Math.max(...X) + r, Math.max(...Y) + r]; }
// 機体の形が世界の箱 [左, 下, 右, 上]（m）と重なる所の、体の側の箱（胴体、無ければ脚）。重ならなければ null
function shapeBox(mm, PS, b) { const q = bodyBox(mm, PS); if (boxMeet(q, b)) return q; if (legFar(mm, clamp(mm.x, b[0], b[2]), clamp(mm.y, b[1], b[3]))) return null;
  for (const L of legLines(mm)) for (const l of L[3]) { const k = lineBox(l, b, PS.legR); if (k) return k; } return null; }
// 自機の形が世界の箱と重なるか。触れる物の当たりは全部これを通る（設計の見直し 24）
function touchMe(w, b) { return !!shapeBox(w.m, w.m.P, b); }
const thickOf = s => Array.isArray(s.thick) ? spanOf(s, s.thick) : s.thick;   // 弾の太さ（縦横の半分 m）。出てからの時間で変わる弾は [出てからの f まで, 太さ] の並び
const spotOf = (x, y, r) => r ? [x - r, y - r, x + r, y + r] : [x, y];   // 攻撃の当たる所：広さ（縦横の半分 m）があれば世界の箱、無ければ点（struck の at の 1 つ）
const boxAt = (e, b = enBox(e)) => [e.x + b[0], e.y + b[1], e.x + b[2], e.y + b[3]];   // 物の箱（位置からの差）を世界の箱に。b を渡さなければ、箱の並びを囲む 1 つ
// 物が自機に触れているか（設計の見直し 70・150）：触れた世界の箱を返す（押す係 knockMe に渡す）。触れていなければ null。見るのは撃たれる箱 hb。
//  原作が触れる判定だけに別の箱を使う物は、欄 tb（箱の並び。hb と同じく原作の行から pxBoxes で作る）を持つ。原作が点で見る物は touchPt
const touchEn = (w, e) => { if (isThru(e)) return null; for (const b of enBoxes(e, e.tb)) { const q = boxAt(e, b); if (touchMe(w, q)) return q; } return null; };
const touchPt = (w, x, y) => touchMe(w, [x, y, x, y]);
const l2RoundEnergy = pw => keMG() * pw[0] / L2WPN['MG-100'].pw[0];
// 弾が渡す運動量 [N·s]。発射時の反動、弾の質量、運動エネルギーの順に使う。ヴァルケンとレイノスの、物が撃つ弾は質量 slugKg を持つ。
// レイノス2 の弾で運動エネルギーが未設定なら、自機の武器と同じく近距離威力を MG-100 比で換算する。
// 距離別の損傷や相手の装甲は入射運動量を変えない。
function shotP(w, s, speed) {
  if (s.light || !speed) return 0;
  if (s.p != null) return s.p;
  if (s.kg != null) return s.kg * speed;
  const E = s.E ?? (s.pw ? l2RoundEnergy(s.pw) : s.own ? shotE(s) : foeE(w, s));
  return 2 * E / speed;
}
function shotE(s) { return s.E ?? shotDmg(s) * (s.eJ || DMGJ); }
// 敵に与える威力 ＝ 弾のエネルギー ÷ 面の作品の敵の耐久 1 あたりの J（w.enJ）。エネルギーの決め方は弾の種類で 1 つ：
//  原作の近・中・遠の威力を持つ弾（レイノス2。pw）は、的の装甲で数えた傷 × 一式の 1 あたりの J（eJ）。主砲などエネルギーそのもの（E）を持つ弾は E。ほかは威力 × eJ。enJ の無い世界（試験）は原作の威力のまま
// 2026-12-16 訂正：案 H のとき、E も eJ も持たない弾（ヴァルケン・レイノスの自機の弾）の威力を J に直さずに返していて、レイノスの敵（耐久力を原作の数で持つ）が 1 発で倒れていた。今は全部の弾が「エネルギー ÷ w.enJ」
//  作品の単位の J は割り切れない数なので、割った結果を 1e-9 に丸める（3 × 18 × 2613.33… ÷（18 × 2613.33…）が 2.9999999999999996 になり、耐久力 3 の敵に 1e-16 が残るのを防ぐ。自機の loseJ と同じ考え）
// 敵に傷 d を与える（耐久を減らす）。傷の受け方を場面が決める物（レイノス2 の l2harm：撃たれた反応と傷を受けない間。検証 211）は w.harm が受ける
// 倒した（耐久が尽きた）物の後始末。弾・爆発・光の線で同じ：箱はアイテムを出し、ほかは爆発の絵
// ヴァルケンの得点（原作 $01F2:$01F4。画面にはこの 10 倍が出る）：物が倒れた時に、その物の点 en.pts を足す（原作 $82:A916 が物の枠の ＋0C を足す。＋0C はひな形の ＋0C。プ。道具 romtools/valken_score.py）。
//  段のある物（en.stages：次の段の耐久力）は最後の段で足す。表 VPTS は配置表の種類 → 点。表に無い種類は 0。箱の点は KITS の pick、得点で決まる武器は面の表の start（game.js）。検証 315.1
const VPTS = { 0x00: 100, 0x0A: 100, 0x0E: 1, 0x10: 100, 0x12: 100, 0x16: 140, 0x18: 40, 0x1A: 80, 0x1C: 40, 0x1E: 60, 0x20: 60, 0x22: 80, 0x26: 60, 0x2A: 60, 0x2E: 120, 0x30: 2000, 0x32: 200, 0x34: 100, 0x36: 80, 0x38: 120, 0x3A: 150, 0x3C: 500, 0x3E: 80, 0x40: 100, 0x42: 100,
  0x4C: 1000, 0x4E: 800, 0x52: 80, 0x58: 4000, 0x60: 40, 0x64: 400, 0x66: 200, 0x68: 500, 0x6A: 400, 0x6C: 100, 0x76: 100, 0x78: 100, 0x7A: 100, 0x7E: 2000 };
//  24・28・44・46 はひな形に点の値があるが、倒しても入らない
// 倒した数に入る種類（検証 362.2。プ＋実）：数が貯まると、倒した所に箱が落ちる（下の dropCount）。vKind(k)：配置表の種類 k の物が持つ欄（点 pts と、数に入る印 kc）
const VCOUNT = new Set([0x0A, 0x0C, 0x10, 0x12, 0x18, 0x1A, 0x1C, 0x1E, 0x20, 0x22, 0x26, 0x2E, 0x32, 0x34, 0x36, 0x38, 0x3A, 0x3C, 0x3E, 0x52, 0x58, 0x64, 0x66, 0x68, 0x6A, 0x6C, 0x78]);
const vKind = k => ({ pts: VPTS[k] || 0, kc: VCOUNT.has(k) ? 1 : 0 });
// 倒した数で落ちる箱（検証 362.1。プ $84:D53E ＋実）。w.drops：{ rows: 面の表の欄 drops の行 [何機ごと, 中身], loop：終わりまで行くと始めの行へ戻る }。i は今の行、n はこの行で倒した数。やり直しと次の場面では世界ごと新しくなる（原作も場面の始めに入れ直す）
function dropCount(w, en) { const D = w.drops; if (!D || D.i >= D.rows.length || ++D.n < D.rows[D.i][0]) return; putItem(w, en.x, en.y - ITEM.foot, D.rows[D.i][1]); D.n = 0; if (++D.i >= D.rows.length && D.loop) D.i = 0; }
// 箱の中身（$84:D5A2 → $82:E0FC。プ＋実）：重さのある所では上へ v px／f で跳ね、床に落ちて止まる（着くと時間を数え直す）。無重力では出た所にいる。空の動きは原作と同じ高さになる速さ（airK）。置いた箱を壊した時も同じ
//  落とす物は、欄 gives［中身, 出るまでの f］（物の欄か、種類の表 KINDS の欄 ＝ 箱）を持つ。倒した時に必ず 1 つ出す（検証 520.1。プ＋実）
//  y は箱の足もと。foot：中心から足もとまで（箱は ±10 px）。life：消えるまでの f
const ITEM = { v: 3, foot: 10 * PXM, life: 320 };
function putItem(w, x, y, kind, wait = 0) { w.items.push({ x, y, kind, t: -wait / 60, vy: G > 0 ? pxf(ITEM.v, PXM) * airK() : null }); }
//  itemOn：見えているか。128 f を過ぎると 4 f おきに 4 f だけ見える。見えていない間と、上へ跳ねている間は取れない（$82:E11B〜E13E。検証 322.4。プ。試作 427）
const itemOn = it => { const f = Math.floor(it.t * 60 + 1e-6); return f >= 0 && (f < 128 || !!(f & 4)); };
function stepItem(it, dt, G) { it.t += dt; if (it.vy == null || it.t < 0) return; const y0 = it.y; it.vy -= G * dt; it.y += it.vy * dt; const g = groundAt(it.x, y0 + 0.01); if (it.vy < 0 && it.y <= g) { it.y = g; it.vy = null; it.t = 0; } }
function gain(w, n) { if (GAME_U[w.game].score) w.carry.score[w.game] += n; }   // 作品の欄 score：点を carry.score に貯める作品で、画面に出す時の倍（レイノス2 の点は任務ごとの EP で、面の状態の欄 kill が数える）
//  brk：倒れると地図が書きかわる物の、書きかえの仕事（field.js の breakMap。試作 443）
//  onFell：倒れた時に物がすること（部品や中の物を放す。物の欄。試作 382）
//  倒した物の爆発：物の欄 fell → 作品の欄 GAME_U の fell（爆発の組の名前。どの作品も持つ。null は、何も出さないか、係が自分で出す物）
// after（検証 360.2・361・149.1。プ＋実。試作 385）：耐久が尽きても、その場で消えない物の欄 { quiet, go }。耐久を満タンに戻し、爆発と得点のあと go(w, 物) で次の段へ移す。quiet：爆発も得点も無い。go が無ければそのまま動き続ける
//  段の中身はその物の動きが持つ：戻る（ヴァルケン場面 5 の敵・ステージ1 の砲台）、去る（場面 6 の一騎打ち）、残骸として落ちる（種類 64）
function felled(w, en) { if (en.hp > 0) return; const R = en.after; if (R) en.hp = en.hp0; if (!R || !R.quiet) fellShow(w, en); if (en.brk) w.st.breakMap(en.brk); if (R && R.go) R.go(w, en); }
//  倒れた物 1 つの点と数え。倒れ方によらず、どの一覧の物もここを通る（撃たれた時は felled、ボスと一緒に壊れる部品は dieStep）。面の側の数えは、面の状態の欄 kill（レイノス2 の EP・倒した量。検証 586）
function reckon(w, en) { if (en.pts) gain(w, en.pts); if (w.st && w.st.kill) w.st.kill(w, en); }
function fellShow(w, en) { if (!(en.stages && en.stages.length)) { reckon(w, en); if (en.kc) dropCount(w, en); if (!en.ally) w.downs++; } if (en.onFell) en.onFell(w, en); const k = kindOf(en), it = en.gives || k.gives && k.gives(en); if (it) putItem(w, en.x, en.y, ...it); const U = GAME_U[w.game]; const n = en.stands ?? U.stay; if (bang(w, en, en.fell) && n && en.hp <= 0) stayBody(w, en, n); }
// 物 en の爆発を出す。f：形（BLAST・BLASTS の行の名前）。無ければ作品の表 GAME_U の fell（種類の名前 → 物の形 form → ふつうの形 _ の順に引く。種類の表 KINDS は 3 作品で使うので、作品の値はそこに書かない。検証 574.3）。null は出さない。U.fellMid：物のまん中（足もとから cy 上）に出て、倒れた物の速さを受けつがずにその場に残る（ガンハザード。実）
function bang(w, en, f) { const k = kindOf(en), U = GAME_U[w.game]; if (f === undefined) { const T = U && U.fell || {}; f = T[en.type] || T[k.form] || T._; } if (f) blastAdd(w, f, en.x, en.y + (U.fellMid ? en.cy || 0 : k.form === 'mech' ? 4 : 0), { vx0: U.fellMid ? 0 : velOf(w, en)[0] / (60 * U.px), of: en }); return !!f; }
// 自機に触れて（または地図の決まりで）壊れて消える：撃って倒したのではないので、得点も倒した数も入らない。形は欄 rammed（無ければ、倒れた時の fell）。原作で、触れた時も倒れた時と同じ道を通る物は、これではなく felled（検証 518.3。プ）
//  場を片づける（ヴァルケンのボスが出る時と、倒れた時。$84:9BD3・9BE7。検証 577.1。プ＋実）：場にいる敵をみな、その場の爆発 1 つ（音なし）で消す。得点も倒した数も入らない。shots：敵の弾も消す
//   敵の枠に居ない物（飾りの枠の物と弾。欄 deco・free）は残る
function clearField(w, shots) { for (const e of w.enemies) if (e.hp > 0 && !e.ally && !e.deco) { e.hp = 0; bang(w, e, 'vmute'); } if (shots) w.shots = w.shots.filter(s => s.own || s.free); }
function crashed(w, en) { en.hp = 0; bang(w, en, en.rammed !== undefined ? en.rammed : en.fell); }
//  pass（設計の見直し 71。検証 346.6・347。プ＋実）：傷を渡す相手。自分では倒れず、受けた傷をそのまま親へ渡す物（レイノス2 の R11 の残骸、ヴァルケンのステージ1 の最後の敵の付属物）が持つ。傷の量は、当たった物の装甲で決まったあと（enDmg）なので、親の装甲は通らない
//  hitF・hitN：最後に傷を受けた f と、その傷（作品の数）。物の欄 glow：撃たれた時に一緒に光る物の並び（無ければ自分だけ、空なら光らない）。撃たれた時の見せ方（page.html の表 LOOK）だけが読む
// 敵の耐久の持ち方（検証 416.3・416.4。プ＋実。試作 456）：hp は「倒れるまでに要る傷」で、どの物も 0 以下で倒れる。原作の値から作る所は needHp 1 つ。
//  at0：原作で、耐久がちょうど 0 の時に生きているか（1 なら、負になるまで倒れないので 1 多く要る）。作品の既定は GAME_U の欄 at0。ヴァルケンの機体（人型と、その共通の動かし方を使う物）は 0 で倒れるので、出す所が 0 を渡すか、原作の値のまま持つ
//  境目と比べる値（この値より減ったら、など）も needHp を通す。hpOf：物の欄 { hp, hp0 }
function needHp(game, n, at0 = GAME_U[game].at0) { return n + (at0 ? 1 : 0); }
function hpOf(game, n, at0) { const hp = needHp(game, n, at0); return { hp, hp0: hp }; }
// 物を作る（作品 game の、種類の名前 type・原作の耐久 hp・撃たれる箱 box px・ほかの欄）。体の形で当たる機体（値の組 pset を持つ物）の箱は書かない（[]）
const mkOf = game => (type, hp, box, { at0, ...o } = {}) => Object.assign({ ext: 1, type, ...hpOf(game, hp, at0), hb: pxBoxes(box, GAME_U[game].px), vx: 0, vy: 0, t: 0 }, o);
// 場面の出来事で画面がゆれる：残りの f のあいだ、画面の絵だけが形 SWAY の順に 1 f ずつ動く（右と下が ＋の px）。機体も地形も動かない。止める時は n に 0
//  tick：ヴァルケン（$19A6、表 $83:86EF。検証 398.4。プ＋実）。ほかはガンハザードの $C3:154A（読・測）：tremor 崩れる所（表 $C2:FF5C）、deck 走る陸上戦艦（$C2:A394）、jolt 1 度きりの衝撃（$C2:FB94）
const SWAY = { tick: [[0, -1], [0, 1]], tremor: [[-1, -1], [1, 1]], deck: [[0, 1], [0, -1], [0, 0]], jolt: [[1, -1], [1, 2], [-1, -3], [-1, 4], [0, -2]] };
const quake = (w, n = 48, way = 'tick') => { w.quake = clockOf(w) + n; w.sway = way; };
const quaking = w => w.quake > clockOf(w);
const swayAt = w => { if (!quaking(w)) return [0, 0]; const L = SWAY[w.sway]; return L[Math.floor(clockOf(w)) % L.length]; };
// 一瞬だけ世界をゆっくりにする：世界の n f のあいだ、進む速さを way 倍にする（game.js の pace が画面の側へ渡す。力も動きも同じ）。原作のガンハザードの係 $C4:1FED（読・測）
const lull = (w, way, n) => { w.lull = { way, till: clockOf(w) + n }; };
const lullAt = w => w.lull && w.lull.till > clockOf(w) ? w.lull.way : 1;
const hpText = e => Math.ceil(e.hp) + '/' + e.hp0;   // 画面の「耐久」の表示
function hitMark(w, t, d) { for (const q of t.glow || [t]) { q.hitF = clockOf(w); q.hitN = d; } }
function harmEn(w, en, d, center) {
  const t = en.pass || en;
  if (t.hp <= 0 || en.hard || t.hard) return;
  if (!w.harm) t.hp -= d; else if (w.harm(t, d) === false) return;
  // 撃ち落とした物だけを、その時刻の中心に移して破片を出す。
  if (center && t === en && t.hp <= 0) [t.x, t.y] = center;
  hitMark(w, t, d); felled(w, t);
}
function harmAlly(w, en, d) { hitMark(w, en, d); en.hp -= d; felled(w, en); }   // 味方が受ける傷（作品の数）。倒れた時の後始末は敵と同じ
// レイノス2 の傷の式（解析 43、検証 161・162 章。プ：$06033088）：傷 ＝ 四捨五入((威力 × 係数 − 引く値) ÷ 10000)、0 より下は 0。係数と引く値は的の装甲の行 row（弾の種類 ty の列）。
//  威力 pw を持つ弾（レイノス2 の自機の武器・敵の弾の記録）は、当たった時に的の装甲で数える。
//  的の装甲の行は世界の係 w.armOf（レイノス2 の任務が入れる。自機は自機の表、敵は種類の装甲の番号）。係の無い世界（ほかの作品の面）は L2ARM_STD
//  L2ARM_STD：レイノス2 の多くの敵の行 4（damage_tables.json の enemy_armor[4]。どの種類の弾にも [700, 20000]）
const L2ARM_STD = [[700, 20000], [700, 20000], [700, 20000]];
function armDmg(pw, ty, row) { return Math.max(0, Math.round((pw * row[ty][0] - row[ty][1]) / 10000)); }
function armOf(w, t) { return (w.armOf && w.armOf(t)) || L2ARM_STD; }
// 近・中・遠（0・1・2）：弾が出てからのフレーム数 age が境 wdB[0] より小さければ近、wdB[1] より小さければ中（自機の武器：行の 44・45 バイト目。敵の弾の記録は ≤ なので記録の値 ＋1）
function shotStage(s) {
  // 自機用の銃は原作の更新単位で判定する。例えば 4 回目の移動中に当たれば 4。
  const age = s.age || 0, a = s.releaseF == null ? age : Math.ceil(age - 1e-9);
  const b = s.wdB || [Infinity, Infinity];
  return a < b[0] ? 0 : a < b[1] ? 1 : 2;
}
// 射手の陣営によらず、レイノス2 の弾は飛行時間と命中した装甲で損傷を決める。
// 弾の運動エネルギー E は力積に使い、装甲を通した損傷とは分ける。
function impactE(w, s, row) { return s.pw ? shotDmg(s, row) * (s.eJ || w.dmgJ) : shotE(s); }
// 段の差：段のある弾（欄 lv）が、強さの段 rank のもっと高い敵に当たると、差 1 で 1/2、2 からは 1/4 になる（ガンハザード。読 $C4:3651）。段の無い弾（ほかの作品の武器）はそのまま
const tierCut = (s, en) => (s.lv == null || !en.rank ? 1 : 1 / 2 ** clamp(en.rank - s.lv, 0, 2));
function enDmg(w, s, en) { return Math.round(impactE(w, s, armOf(w, en)) * tierCut(s, en) / w.enJ * 1e9) / 1e9; }
function shotDmg(s, row) { if (s.pw) return armDmg(s.pw[shotStage(s)], s.pt || 0, row || L2ARM_STD);   // レイノス2：弾が出てからのフレーム数で、近・中・遠の威力を選ぶ（解析 43。プ：$06021DBA、武器の行の 44・45 バイト目。試作 173〜189 は撃った所からの距離で、境目は【仮】だった）
  return s.wd != null ? s.wd : s.big ? CANNON.dmg : MG.dmg; }   // wd：ヴァルケンの武器の威力（ほかの弾の dmg は敵の弾の威力として別に使われている）
// ── 自分で飛ぶ弾（ミサイル・誘導弾）の飛び方。3 作で 1 つ ──
//  pm はビット：1 速くなる（向きのまま毎 f acc px／f² ずつ、vmax まで。出てから accAt f 目から）、2 追う（弾の体を毎 f turn rad ずつ回す。homeAt f 目から、homeEnd があれば、その手前まで。turnP があれば 1 f ごとにその割合の時だけ）。
//   8 開く（ガンハザードのポッド。$C1:BB85）：速さを保ったまま、向き h を撃つ向き to へ毎 f turn rad ずつ回す。そろったら終わり、残りのビットの飛び方になる
//   4 噴く（ヴァルケンのミサイル。検証 320.2。プ＋実。ガンハザードの特殊武器も）：turn があれば、的の方へ毎 f turn rad まで回す。drag は空気の抵抗で 1 f に失う速さの割合。
//    ヴァルケン：向き h の方へ毎 f acc を速度に足す（慣性のある噴射。向きと進む方は別で、行き過ぎると戻ってくる）。追う（2）が付けば、時計が 2 の倍数の拍に h をそのまま的の方へ。速さの上限は無い
//  曲がる力は、どれも噴射から来る。
//   1 と 2（レイノス2 の自機の誘導弾）：向き h へ噴いた分だけ速度が変わる。原作は速さの向きだけを回すが、それに要る加速は噴射の 3〜60 倍になる。試作は比例航法（homeDir）で噴射の向きを決める
//   2 だけ（レイノスの MISSILE・M.POD）：速さを保って曲がる。進む向きに直角な噴射の分で、加速は 速さ × 曲がる速さ ＝ 17 G
//  base：撃った時の機体の速さ。vmax はこれとの差で数える。h は弾の体の向き
//  的：敵の弾は自機。自機の弾は近い敵 1 つ（倒した物・味方・傷を受けない物・箱を除く）。seek を持つ弾は、画面の中（w.sight。場面が入れる）の敵を、縦横それぞれ ±jit px の乱数を足した距離で選び、その敵がいなくなるまで替えない（レイノス2 $06020C4C。検証 296.2）
//   v（ヴァルケンのミサイル L2・L3。検証 320.2。プ $82:97BD）：近い順でなく、発ごとの順ぐり（s.k 発目は、縦横とも reach px の中にいる敵を並び順に数えた k 番目）。その敵がいなくなるまで替えない
//   g（ガンハザードのホーミング。$C1:C447）：画面の中の敵のうち、並び順で始めの物
const SEEK = { l2: { jit: 128 }, v: { ring: 1, reach: 255 }, g: { ring: 1, reach: Infinity } };
const preyOf = en => en.hp > 0 && !en.ally && !en.hard && !isThru(en) && !kindOf(en).gives;   // 自機がねらう相手になる物
// 照準の先の敵（装置 ENEMY D-ANALYZER）：画面の中で、銃の向きから 32 方向の 1 つ分（11.25 度）の中にいる、いちばん近い物。原作は自動の照準がねらっている敵。試作の照準は手で動かすので、銃の向きで決める【案】
function aimedAt(w, dir = w.m.aim, cone = Math.PI / 16) { const m = w.m, off = en => { const d = Math.atan2(en.y - m.y, en.x - m.x) - dir; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); }, far = en => Math.hypot(en.x - m.x, en.y - m.y);
  return w.enemies.filter(en => preyOf(en) && !(w.sight && !w.sight(en)) && off(en) <= cone).reduce((a, en) => a && far(a) <= far(en) ? a : en, null); }
function seekOf(w, s) { if (!s.own) return lureOf(w, s) || (s.prey && w.enemies.some(e => e.hp > 0 && e.w && e.w.m === s.prey) ? s.prey : w.m.chaff > 0 ? null : w.m); if (s.seek && s.tgt && s.tgt.hp > 0 && w.enemies.includes(s.tgt)) return s.tgt;
  const ok = en => preyOf(en) && !(s.seek && w.sight && !w.sight(en));
  if (s.seek && s.seek.ring) { const R = s.seek.reach * PXM, q = w.enemies.filter(en => ok(en) && Math.abs(en.x - s.x) <= R && Math.abs(en.y - s.y) <= R); return (s.tgt = q.length ? q[s.k % q.length] : null); }
  const J = s.seek ? s.seek.jit * L2_PX : 0, j = () => J ? (rnd(w) * 2 - 1) * J : 0; let best = null, bd = Infinity;
  for (const en of w.enemies) { if (!ok(en)) continue; const d = Math.hypot(en.x - s.x + j(), en.y - s.y + j()); if (d < bd) { bd = d; best = en; } }
  return (s.tgt = best); }
// 噴射の強さ A を、進みたい向き (ux, uy) と、その左横の加速 need に割り振った加速 [横, 上]。横へ使った残りが前へ進む力になり、合わせた強さはいつも A
function splitPush(A, ux, uy, need) { const a = clamp(need, -A, A), f = Math.sqrt(A * A - a * a); return [f * ux - a * uy, f * uy + a * ux]; }
// 的 t へ当てるための噴射の向き。見える向きが回る速さ rate を打ち消す（比例航法）。前の拍に見た的 s.eye があれば、その間の変化から、無ければ止まった的として自分の速さから求める
function homeDir(s, t, A) {
  const dx = t.x - s.x, dy = t.y - s.y, L = Math.hypot(dx, dy) || 1e-9, a = Math.atan2(dy, dx), e = s.eye && s.eye.t === t ? s.eye : null;
  const rate = e ? wrap(a - e.a) * 60 : (dy * s.vx - dx * s.vy) / (L * L), near = e ? (e.L - L) * 60 : (dx * s.vx + dy * s.vy) / L;
  s.eye = { t, a, L };
  const [px, py] = splitPush(A, dx / L, dy / L, rate * L / clamp(L / Math.max(near, 1e-9), HOME_T[0], HOME_T[1]));
  return Math.atan2(py, px);
}
const HOME_T = [0.1, 0.5];   // 横のずれを消すのにかける秒数の下限と上限。その間は、着くまでの時間を使う
function flyShot(w, s, dt) { const a = (s.age || 0) + 1e-6, go = a >= (s.accAt || 0), seek = (s.pm & 2) && a >= (s.homeAt || 0) && a < (s.homeEnd ?? Infinity), c = clockOf(w), tick = c !== s.tc; s.tc = c;
  if (s.pm & 8) { if (!tick) return; const d = wrap(s.to - s.h), v = Math.hypot(s.vx - s.base[0], s.vy - s.base[1]); s.h += clamp(d, -s.turn, s.turn); s.vx = s.base[0] + Math.cos(s.h) * v; s.vy = s.base[1] + Math.sin(s.h) * v; if (Math.abs(d) <= s.turn) s.pm -= 8; return; }
  if (s.pm & 4) { const t = seek && tick && (s.turn || c % 2 === 0) ? seekOf(w, s) : null; if (t) s.h = s.turn ? s.h + clamp(wrap(Math.atan2(t.y - s.y, t.x - s.x) - s.h), -s.turn, s.turn) : a256(dir32(t.x - s.x, t.y - s.y));
    const j = go ? s.acc * 3600 * PXM * dt : 0, keep = s.drag ? (1 - s.drag) ** (60 * dt) : 1; s.vx = s.vx * keep + Math.cos(s.h) * j; s.vy = s.vy * keep + Math.sin(s.h) * j; return; }
  if (s.pm & 1) {   // レイノス2 の誘導弾。的が見えている間（s.eye）は accH、ほかは acc で噴く。弾の体が噴射したい向きへ回りきるまでは、向きの合った分（s.gas）だけ噴く
    if (seek && tick) { const t = seekOf(w, s), to = t && homeDir(s, t, s.accH * 3600 * L2_PX); if (!t) s.eye = null; else { if (!s.turnP || rnd(w) < s.turnP) s.h += clamp(wrap(to - s.h), -s.turn, s.turn); s.gas = Math.max(0, Math.cos(to - s.h)); } }
    const j = go ? Math.min((s.eye ? s.accH * s.gas : s.acc) * 3600 * L2_PX * dt, s.vmax ? s.vmax - Math.hypot(s.vx - s.base[0], s.vy - s.base[1]) : Infinity) : 0; s.vx += Math.cos(s.h) * j; s.vy += Math.sin(s.h) * j; return; }
  const v = Math.hypot(s.vx, s.vy); let h = v > 0 ? Math.atan2(s.vy, s.vx) : s.h || 0;   // レイノスの MISSILE・M.POD
  let fast = v; if (seek) { const t = seekOf(w, s), d = t ? wrap(Math.atan2(t.y - s.y, t.x - s.x) - h) : 0, k = s.turn * 60 * dt; h += clamp(d, -k, k); if (t && s.lock && Math.abs(d) <= k) { fast = s.lock; s.homeEnd = 0; } }   // lock：相手へ向き終えた後の速さ [m/s]。そこで曲がるのをやめる
  s.h = h; s.vx = Math.cos(h) * fast; s.vy = Math.sin(h) * fast; }
// ── 傷の続く爆発（自機の弾）。3 作で 1 つ ──
//  弾が敵か地形に当たった所に残り、世界の時計 clockOf の拍ごとに当たりを見る。r：当たりの点（中心と、上下左右 r px。0 なら中心だけ）。beat・n：時計が beat の倍数の拍を n 回またぐと消える。
//  every：時計がこの倍数の拍に傷を入れる。one：点を含む物 1 つだけ。g：重さで落ちる行の、原作の重さ（px／f²）。世界の重力で落ち、出る速さは airK 倍（傷の拍と長さは変えない。地形は見ない：レイノス $243A・$749C、ヴァルケン $82:9DA8。検証 574.1）。ax・ay：重さと関係なく速さが変わる分（px／f²）。ガンハザードの火の玉と火花は軽いガスなので、上へ噴いた勢いが空気の抵抗で止まると読む（原作の重さと同じ割合で遅くなり、落ち始める前に消える）。air：地形の中では消える
//  all：自機・味方・敵の順に見る（レイノスの爆発は、だれが起こした物でも全部の物に当たる。検証 322・323。プ＋実）。無ければ敵だけ
//   v8：ヴァルケンの敵を倒した時の、輪に広がる 8 つの炎（$84:92FC。検証 398.1。プ＋実）。one：その場の爆発 1 つ（ヴァルケン $82:9D80、レイノス2 $06036938）。l2big：レイノス2 の大爆発（$06036C70。同じ f に 5 つ。ずれは表 $06036CF0 を足していった物。プ。個数と拍は実）。どれも傷は無い
//  出し方は blastAdd(世界, 行の名前, 所, 元の弾や物)。行の種類は 2 つ：爆発そのもの（BLAST）と、いくつかをまとめて出す組（BLASTS）。弾の欄 bl は、行の名前か [物に当たった時, 地形に当たった時] の組（null は無し）
//   s・b：レイノス2（検証 297.3。プ＋実。毎 f 遠の威力。長さ 23 f・35 f）
//   ms：ヴァルケンのミサイル L3（検証 320.2。プ＋実。±48 px・60 f・2 f に 1 回・威力 2）。art：雲の絵（page.html の CLOUD）。box：点でなく、±r の四角と物の当たりの箱の重なりで見る（広い爆発で、点の間の敵を落とさないように）
//   ly16・ly8・ly0・lyrock：レイノス。威力 1 を 16 f か 8 f ごと、25〜32 f で消える（検証 187・322.4。プ＋実。原作 $7A30・$7A24・$7992・$796C）
//   gh で始まる傷のある行：ガンハザードの続く爆発 GHBL（原作 $C1:A1C7。読＋実。docs/GUNHAZARD.md の「続く爆発」）。from：始めの傷の f（爆発の始まりから数え、そこから every ごと。無い行は世界の時計の every の倍数）。d の r・me：広さと、自機と味方が受ける傷（無ければ r・wd）
//   stop：始めの速さが、この f で 0 になるまで一定に落ち、そのあと戻る。rise：いつも上へ流れる速さ（px／f）
//   ember：倒した敵から飛ぶ火の付いた破片（$4E18。プ）。それ自身に傷は無く、drop [f, 行] の拍ごとに爆発を残す
const LYBL = { r: 0, beat: 8, n: 4, every: 16, one: 1, all: 1, g: 0x1587 / 65536, px: LY_PX, se: 'l:1d', d: () => ({ wd: 1 }) }, L2BL = { beat: 1, every: 1, px: L2_PX, d: s => ({ pw: [s.pw[2], s.pw[2], s.pw[2]], pt: s.pt }) };
const VDIE = { r: 0, beat: 1, n: 36, every: 0, d: () => ({ wd: 0 }) };   // px（1 px の長さ）の無い行は、出した作品の長さ GAME_U.px で動く（one などは 2 作品が使う）
//  se：その爆発の音「作品:番号」（作品の混ざる表なので、作品も書く。無ければ面の作品の爆発の音。検証 401.3。プ）
const GHBL = { beat: 1, n: 48, from: 16, every: 8, box: 1, all: 1, px: PXM, drop: [1, 'ghdust'] }, GHF = { ...VDIE, n: 20, px: PXM, art: 'ghfire', se: '' }, GHJET = { ...GHF, ay: -0x2600 / 65536 };
const BLAST = { s: { ...L2BL, r: 16, n: 23, art: 'l2ring', se: 'l2:05' }, b: { ...L2BL, r: 24, n: 35, art: 'l2ring3', se: 'l2:07' }, ms: { r: 48, beat: 2, n: 31, every: 2, box: 1, art: 'vcloud', px: PXM, se: 'v:53', d: () => ({ wd: 2 }) },
  ghbomb: { ...GHBL, r: 24, d: () => ({ wd: 4 }) }, ghown: { ...GHBL, d: s => ({ wd: Math.floor(s.wd / 4), ...s.blast }) }, ghball: GHF, ghjet: GHJET, ghjet68: { ...GHJET, se: 'g:68' }, ghjet69: { ...GHJET, se: 'g:69' }, ghjet8f: { ...GHJET, se: 'g:8f' }, ghwave: { ...GHF, stop: 16, rise: 1 }, ghripple: { ...GHF, n: 21, art: 'ghpop', stop: 16, rise: 1 }, ghpopq: { ...GHF, n: 21, art: 'ghpop' }, ghspk: { ...GHF, n: 1, art: 'ghspk' }, ghpop: { ...GHF, n: 21, art: 'ghpop' }, ghtmin: { r: 16, beat: 1, n: 1, every: 1, box: 1, all: 1, one: 1, art: 'ghspk', se: '', d: () => ({ wd: 11 }) },   // ghtmin：面 2-5 の時限の地雷（傷は実。広さは読 $C1:E2A9・$C2:FCDC）。ghbomb：ガンハザード面 1-3 の爆弾（傷・広さ・音は実）。ghown：自機のグレネードと地雷。ghball：まわりの火の玉（音なし）
  one: VDIE, l2self: { ...VDIE, se: 'l2:70' }, v8: { ...VDIE, art: 'vcloud', se: 'v:69', fxN: 8 }, v1: { ...VDIE, se: 'v:69' }, v29: { ...VDIE, se: 'v:29' }, v36: { ...VDIE, se: 'v:36' }, v53: { ...VDIE, se: 'v:53' }, vmute: { ...VDIE, se: '' }, v8shed: { ...VDIE, n: 1, drop: [1, 'v8chip'] }, vdrift: { ...VDIE, se: '', ride: 1 }, vhit: { ...VDIE, n: 16, art: 'vhit', se: 'v:7e' }, vspark: { ...VDIE, n: 16, art: 'vhit', se: '' }, vglint: { ...VDIE, n: 10, art: 'vglint', se: '' }, ghfire: { ...GHF, se: 'g:67' }, ghburst: { ...GHF, se: 'g:68' }, ghhit: { ...GHF, n: 21, art: 'ghpop', se: 'g:69' }, ghglow: { ...GHF, n: 5, art: 'ghglow', se: 'g:69' }, ghflash: { ...GHF, n: 5, art: 'ghflash', se: 'g:6d' }, ghflashq: { ...GHF, n: 5, art: 'ghflash' }, ghfly: { ...GHJET, n: 9, art: 'ghspark', se: 'g:6d' }, ghgrit1: { ...GHF, g: 0x2600 / 65536, n: 36, art: 'ghgrit1' }, ghgrit2: { ...GHF, g: 0x2600 / 65536, n: 36, art: 'ghgrit2' }, ghchip: { ...GHJET, art: 'ghpop', se: 'g:69' }, ghchips: { ...GHJET, art: '', drop: [4, 'ghpop'] }, v6pil: { ...VDIE, art: 'v6pillar', se: 'v:39' }, vfire: { ...VDIE, n: 16, art: 'vnaptail', se: '' }, vfire53: { ...VDIE, n: 16, art: 'vnaptail', se: 'v:53' }, vfly: { ...VDIE, se: '', g: 0x2600 / 65536 }, l2b: { ...VDIE, se: 'l2:08' }, ly16: LYBL, ly16q: { ...LYBL, se: '' }, ly8: { ...LYBL, every: 8 }, ly0: { ...LYBL, g: 0, air: 1 }, lyrock: { ...LYBL, every: 8, g: 0, air: 1 }, ember: { ...LYBL, beat: 1, n: 20, every: 0, drop: [4, 'ly0'] },
  lplume: { ...VDIE, n: 56, px: LY_PX, ax: -0.25, art: 'lplume' },
  vball: { ...VDIE, n: 8, turn: 2, art: 'vball', se: 'v:69' } };   // 直径が最大 128 px の火の玉（$84:E877。検証 573.1。プ＋実）。turn：順番待ちで進む行（下の stepTurns）。n は絵の段の数（始めの、まだ出ていない段を入れて 8）
//  組：[行, 横のずれ, 縦のずれ, 横の速さ, 縦の速さ, 遅れ f, 散らばる幅 横, 縦]（px・px／f。上が＋。横のずれは飛んで来た向きが＋。散らばる幅：ずれに 0〜幅 の乱数を足す）の並び
//   l2die：強い相手と味方が倒れたあと、その場で 180 f のあいだ 16 f ごとに 1 つ（$06034EFC。検証 402.1。プ、r2 は実も）。run10：場面 10 の走る物が燃え尽きるまで 8 f ごとに 12 個（表 $83:B849。検証 402.2。プ＋実）
//   lygl：GL・MGL の地形（1 f に 1 つ、16 px おきに先へ。検証 321.3。プ＋実。原作は左へ撃つと 3 つ目が 1 つ目の所に戻る。速さを消したあとで向きを見る作りのためなので、左右を同じにした【案】）。ly1・lyw1：上へ跳ねる 1 つ（$7892・$78A8）
//   ly3：$7834（番人の倒れる間、機雷に触れた時、破片を出す物は lyd といっしょに）。ly9：$5418（番人が倒れた時、運ぶ機体の残骸が地面に着いた時、横切る艦は lyd といっしょに。ly3 を 3 か所。物の ＋8 が縦、＋C が横）。lyd：$77F4（ふつうの敵を倒した時。倒した物の横の速さが加わる。8 回に 1 回は 3 つ目が ember）
//   v4：$84:933F（その場の 1 つと、重さで落ちる炎 4 つ。速さは表 $83:89D8。プ）。v8x6：$84:927D（場面 4 の大型機。輪を 4 f おきに 6 回、±32 px の中）。v8gun：場面 8 の砲（輪 1 つのあと、その場に 8 f おきに 8 つ。音は輪だけ）。vburn：場面 8 の部品の段が替わった所（$82:FF1C。160 f、16 f おきに飛ぶ炎 1 つと、くじで輪 1 つと、切れはし 2 つ）。どれも検証 520.2（プ＋実）
//   vball5：ステージ3 の外の区画と、場面 4 のエンジン：その場に火の玉 1 つと、続く 4 f に四方へ 1 つずつ（$84:EAFD、散らばりの表 $83:ED7E。検証 573.1。プ＋実）
//   vball1：ステージ1 の最後の敵が燃える間に出る 1 つ（$82:AB17、散らばりの表 $83:9A1E。横 ±64・縦 −111〜＋16 px）
//   v32x4：原作の種類 00 のうち、樽・場面 11 の砲台・横に細い区画（$84:EAA7。検証 573.2。プ＋実）：v32 を 2 f に 4 つ。2 つ目からは少しずつずれる（ずれは 1 回 0〜7 px の乱数の、まん中の値で置く）
//   v32：砲台・隔壁・足場など、ヴァルケンの据えつけの物（$84:9466。検証 518.2。プ＋実）：32 f のあいだ、±32 px の中に 2 f に 1 つずつ 16 個。vspray：その並びを n 個（音は 2 個に 1 回）
const vfour = x => [['v1', x, 0, 0, 0], ...[[1.5, 3.988], [-0.738, 3.875], [3.141, 1.047], [-1.5, 1.063]].map(q => ['vfly', x, 0, ...q])];
const vspray = (n, a = 'v53', b = 'vmute') => [...Array(n)].map((_, i) => [i % 2 ? b : a, -32, -32, 0, 0, 2 * i, 64, 64]);
const VBALL5 = [[0, 0, 0, 0], [-64, -64, 16, 64], [0, -64, 64, 64], [-64, 49, 16, 16], [0, 49, 64, 16]].map(([x, y, sx, sy], i) => ['vball', x, y, 0, 0, i, sx, sy]);
// ガンハザードの爆発の組（並びの表 $C2:FA2A〜FA6A、記録 $C2:E282・E336・E348。読＋実。docs/GUNHAZARD.md の「爆発の絵」）。GHRISE：1 px／f で昇りながら 4 f おきに 8 つ。ghJets：2 f おきに 6 つ、上へ 4 px／f で飛ばす。ghSpin：2 f おきに 10、向きを決まった角ずつ回しながら 2.5 px／f で飛ばす。始めの 1 つが音を持つ
const GHCHIP = [[-2, 2], [-1, 3], [-1, 2], [0, 4], [1, 4], [1, 2], [2, 1], [2, 0]];   // 弾が壁で砕けた時の、燃える破片の速さ px／f［横, 上］（表 $C2:E2BA。これに 0〜1 のくじを足す）
const GHRISE = [...Array(8)].map((_, i) => [i ? 'ghball' : 'ghburst', -16, 4 * i - 13, 0, 0, 4 * i + (i ? 3 : 0), 32, 32]);
const GHWAVE = [...Array(6)].map((_, i) => ['ghwave', 0, 0, 4 * Math.sin(i * Math.PI / 3), 4 * Math.cos(i * Math.PI / 3)]);
// 地雷の破裂（$C1:A12D）：小さい火の玉の輪。広がりながら、7・15 f 目の所に同じ火の玉を 1 つずつ残す（[f, その時の輪の半径 px]）
const GHRIPPLE = [['ghhit', 0, 0, 0, 0], ...GHWAVE.flatMap(([, , , x, y]) => [['ghripple', 0, 0, x, y], ...[[7, 21], [15, 30]].map(([f, r]) => ['ghpopq', x * r / 4, y * r / 4 + f, 0, 0, f])])];
const ghJets = (w, se) => [...Array(6)].map((_, i) => [i ? 'ghjet' : 'ghjet' + se, -16, -16, 2 * rnd(w) - 1, 4, 2 * i, 32, 32]);
const ghSpin = w => { const a = rnd(w) * 2 * Math.PI, d = (Math.floor(rnd(w) * 16) || 2) * Math.PI / 8; return [...Array(10)].map((_, i) => [i ? 'ghjet' : 'ghjet69', 0, 2 * i, 2.5 * Math.cos(a + i * d), 2.5 * Math.sin(a + i * d), 2 * i]); };
const LY3 = [['ly16', 0, 0, 1, 1], ['ly16', 0, 0, -1, 1], ['ly16', 0, 0, 0, 0]], BLASTS = { lydown: LY3, lydownq: LY3.map(([, ...q]) => ['ly16q', ...q]) /* 音の無い方。倒れたあとの音の頼みは消される（検証 561.2） */, l2down: [['l2self', -7, -5, 0, 0, 0, 14, 10]], ly1: [['ly16', 0, 0, 0, 1.5]], lyw1: [['ly8', 0, 0, 0, 1.5]], l2big: [[0, 0], [-6, 5], [3, 6], [6, -3], [-5, -4]].map(q => ['l2b', ...q, 0, 0]), l2die: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => ['one', -16, 0, 0, 0, 16 * i, 32, 32]), run10: [...Array(12)].map((_, i) => ['vball', 80, -95, 0, 0, 8 * (i + 1), 256, 128]), lygl: [0, 1, 2].map(i => ['ly8', 16 * i, 0, 0, 1.5, i]),
  ghdust: Array(3).fill(['ghspk', -24, -24, 0, 0, 0, 48, 48]), ghpops: [['ghpop', 0, 0, 0, 0]],
  ghripples: GHRIPPLE, ghkill: w => [['ghbomb', 0, 0, 0, 0], ...ghJets(w, '68')], ghmine: w => [['ghtmin', 0, 0, 0, 0], ...ghJets(w, '68')], ghgren: [['ghown', 0, 0, 0, 0], ...GHRISE], ghbarrel: w => [['ghbomb', 0, 0, 0, 0], ...GHWAVE, ...ghJets(w, '68')],
  ghspark: (w, s) => { const q = Math.atan2(-s.vy, -s.vx) + (rnd(w) - 0.5) * Math.PI / 4; return [['ghfly', 0, 0, 2.5 * Math.cos(q), 2.5 * Math.sin(q)]]; }, ghknock: w => [['ghflashq', 0, 0, 0, 0], ...[...Array(6)].map((_, i) => [rnd(w) < 0.25 ? 'ghgrit2' : 'ghgrit1', 0, 0, 2 * rnd(w) - 1, 1 + 2 * rnd(w), i])], ghscrap: w => { const v = GHCHIP[Math.floor(rnd(w) * 8)].map(v => v + rnd(w)); return [['ghfire', 0, 0, 0, 0], ['ghchip', 0, 0, ...v], ['ghchips', 0, 0, ...v]]; },
  ghend: w => [...GHRISE, ...ghSpin(w)], ghruin: w => [['ghbomb', 0, 0, 0, 0], ...ghJets(w, '8f'), ...ghSpin(w)],
  v17core: [...[...Array(9)].map((_, i) => ['v8', 0, 0, 0, 0, 8 * i]), ...vspray(60, 'vfire53', 'vfire') /* $84:9483（下の尾 vfire と同じ） */], v32: vspray(16), v32x4: [[0, 0, 0], [-4, -4, 0], [-4, -4, 1], [0, -8, 1]].flatMap(([x, y, t]) => vspray(16).map(([q, a, b, vx, vy, c, ...s]) => [q, a + x, b + y, vx, vy, c + t, ...s])), vball5: VBALL5, vball1: [['vball', -64, -111, 0, 0, 0, 128, 127]], vball5e: VBALL5.map(([q, x, y, ...r]) => [q, x + 8, y - 40, ...r]) /* エンジンは、置いた点の横 ＋16・下 80 px（$84:E9DF）。ここでは、体のまん中から */, v4: vfour(0), v34: [...vfour(0), ...vfour(16)] /* 場面 7 の飛ぶ機体の残骸が地形に着いた時（$82:B86E・B879） */, v8x6: [0, 1, 2, 3, 4, 5].map(i => ['v8', -32, -32, 0, 0, 4 * i, 64, 64]), v8gun: ['v8', ...Array(8).fill('vmute')].map((q, i) => [q, 0, 0, 0, 0, 8 * i]),
  vburn: w => [...Array(10)].flatMap((_, i, __, [a, b] = scatter(w)) => [['vmute', 0, 0, (a - 0.5) * 8, 0, 16 * i], ['v8shed', 0, 0, 0, 0, 16 * i], ...(!i || b < 0.5 ? [['v8', 0, 0, 0, 0, 16 * i]] : [])]), v17burn: [...Array(320)].map((_, i) => ['vmute', 128, -303, 0, 0, i, 128, 256]),
  plume: w => { const r = rnd(w) * 32; return [['lplume', 16 + rnd(w) * 32, -r, -2.5, (16 - r) / 4]]; },
  ly3: LY3, ly9: [[50, 0], [-50, -8], [0, 8]].flatMap(o => LY3.map(q => [q[0], o[0], o[1], q[3], q[4]])), lyember: w => [['ember', 0, 0, ...EMBER[Math.floor(rnd(w) * 8)]]], lyd: w => rnd(w) < 1 / 8 ? [...LY3.slice(0, 2), ...BLASTS.lyember(w)] : LY3 };
// 倒れた時に爆発といっしょに飛ぶ物（人・樽）。名前は爆発の行と同じ所（欄 fell・rammed の並び）に書く。行の欄は trail と同じで、at：出る点の並び［横, 上］px。重力で落ち、居られる範囲を出ると消える
//  man72：場面 16 の種類 72（$83:F398）。man78：種類 78 の操縦者（$83:F4FC）。drum：種類 76 の箱に触れた時の樽（$83:F3C8、置き場 $83:F433。5 つ目の縦は表の外の値で、画面に出ない）。man6C：場面 12 の種類 6C の操縦者（$83:C2EA）。検証 504.2・507.5。プ、man6C と drum の絵は実
const VFALL = { r: 8, g: 1, life: 0 }, BITS = { lostarm: { pic: 'vlostarm', r: 16, vy: 4, g: 1, life: 80, run: 1 } /* やられた自機が壊れる時に、上へ飛び出して回る腕（$84:84C2 → $82:9622。80 f、4 px／f、場面の重さ $1958 で落ちる。検証 602 の答え。プ＋実） */, man72: { ...VFALL, pic: 'v16man2', vx: [0, 8], vy: [2, 4] }, man78: { ...VFALL, pic: 'v16man2', vx: 6, vy: 2 }, drum: { ...VFALL, pic: 'v16plank', vx: [0, 8], vy: [3.5, 5.5], run: 0.25, at: [[-8, 8], [-16, 8], [0, 21], [-12, 21]] }, man6C: { ...VFALL, pic: 'v12bit', vy: 3 },
  v11chip: { pic: 'v11chip', r: 8, vx: [-8, 0], vy: [0, 8], a: [-0.25, 0.25], life: 18, run: 1, at: [...Array(8)].map(() => [0, 0]) },   // 打ち上がる光の弾（場面 7・11）が体に当たった所から、弾の行く向き（左上）へ速まりながら散る 8 つ（$84:AE0E・$82:B7B1、速さの表 $83:A8AA。試作 599。プ）
  v8chip: { pic: 'v8chip', r: 8, vx: [-1, 1], vy: [0, 2], g: 1, g0: 0x7600 / 65536, life: 0, run: 0.25, at: [[0, 0], [0, 0]] } };   // 場面 8 のシャトルの体が燃える所から、16 f ごとに 2 つ落ちる切れはし（$82:FF77・FF9F、行 $83:FA9F。重さは場面 8 の $1958。試作 599。プ）
// 倒れた物の自分の絵が、16 px 角の切れはしに分かれて飛ぶ（ヴァルケン $84:9392・$82:9AC4。プ＋実：romtools/scratch/verify/vkillfx.py。試作 572）。名前 'shed' を、爆発の行と同じ所（欄 fell・rammed・burst の並び）に書く。
//  切れはしの速さは、物の位置からのずれ px ÷ part px／f（重さのある面では、上へ up px ずらした分だけ上向き）。重さのある面だけ、原作の重さ a で落ち、48 f で消える。世界の重力で同じ弧を描くように、時間を airK 倍（欄 k）で進める。原作は 1 f おきに描くので、画面は半分の濃さで描く。
//  飾りの枠（下の fxFree）は、体の箱の升目の数だけ使う。原作は空きの数だけ出る（足りなければ途中まで）が、試作は空きが 1 つでもあれば全部出す【案】。of：倒れた物、wreck：残骸 w.loose の 1 つなら 1
const SHED = { cell: 16, part: 8, up: 20, a: 0x2600 / 65536, life: 48 };
function shedOf(w, of, wreck) { const y = of.w && of.w.m ? of.w.m.y : of.y;   /* 機体は、原作の物の位置に近い胴の中心から */ const b = shedBox(of, y), n = (i, j) => Math.max(1, Math.round((b[i] - b[j]) / GAME_U.v.px / SHED.cell) - 1), k = airK(SHED.a); fleck(w, null, [0, 0], of.x, y, SHED.life / k, { fxN: n(2, 0) * n(3, 1) * k, shed: { k, of: wreck ? { ...of } : { ...of, hp: of.hp0 || 1 }, wreck, box: b, up: G > 0 ? 1 : 0 }, run: 1, age: 0 }); }
// 切れはしに分ける範囲 [左, 下, 右, 上]（m。切れはしの元の点 y から）：当たりの箱か、機体なら体の形の外接の箱を、1 つ分だけ広げた物
const shedBox = (e, y) => { const b = e.w && e.w.m, r = SHED.cell / 2 * GAME_U.v.px, q = b ? bodyBox(b, b.P).map((v, i) => v - (i % 2 ? y : e.x)) : enBox(e); if (b) q[1] = Math.min(q[1], footAt(b) - y); return q.map((v, i) => v + (i < 2 ? -r : r)); };
const EMBER = [[2.12, -3.392], [3.913, -0.832], [2.828, 2.828], [1.539, 4.229], [-2.294, 3.277], [-3.759, 1.368], [-2.954, 0.521], [-2.294, 3.277]];   // 破片の速さ（表 $CA92。px／f。上が＋）
//  v17core：ヴァルケンの最後の敵の芯が倒れた所（$82:E01A。プ＋実）：輪に広がる炎を 8 f おきに 9 回と、120 f のあいだ 2 f に 1 つ（音は 2 回に 1 回）。v17burn：同じ時から、体じゅうに 1 f に 1 つ（$82:DCD1、表 $83:CC52。根もとから横 128〜255・下 48〜303 px）
//  plume：レイノス 7b の艦が倒れる間に、艦の右から左へ速まりながら流れる雲（$6BFA・$79B8。プ＋実：romtools/scratch/verify/l7bship_die.py。ax：横の加速 px／f²。試作 455）
//  src：元の弾か物。d に使う威力の欄・eJ（威力 1 あたりの J）・向き dir・横の速さ vx0（px／f。爆発が引きつぐ）
//  name：組か行の名前。並びで渡すと、そのどれも出す（大爆発のあとに続く爆発、など）
function blastAdd(w, name, x, y, src = {}) { if (Array.isArray(name)) { for (const q of name) blastAdd(w, q, x, y, src); return; } if (name === 'shed') { shedOf(w, src.of, src.wreck); return; } const T = BITS[name]; if (T) { const u = GAME_U[w.game].px; for (const [dx, dy] of T.at || [[0, 0]]) trail(w, T, 0, x + dx * u, y + dy * u); return; } const c = clockOf(w), S = BLASTS[name], F = src.dir || 1;
  for (const [row, ox, oy, vx, vy, wait, sx, sy] of S ? (typeof S === 'function' ? S(w, src) : S) : [[name, 0, 0, 0, 0]]) { const B = BLAST[row], px = B.px || GAME_U[w.game].px, sp = n => n ? rnd(w) * n : 0; const ride = B.ride ? 1 / (px * 60) : 0, k = B.g ? airK(B.g * G / G0) : 1; const b = { B, px, x: x + F * (ox + sp(sx)) * px, y: y + (oy + sp(sy)) * px, vx: vx * k + (src.vx0 || 0) + ride * (src.vx || 0), vy: vy * k + ride * (src.vy || 0), c: c + (wait || 0), t: 0, n: 0, d: Object.assign({ eJ: src.eJ || w.dmgJ }, B.d(src)) }; w.blasts.push(B.ride ? b : airOn(w, b, px * 60)); } }
//  物（s.hit が立つ）か地形に当たって消えた弾の爆発：傷の続く爆発（弾の欄 bl）か、絵だけ（boom）
//  並びの欄 bl は［だれかの体, 地形, 盾］。3 つ目は、盾が防いだ弾（自機の盾は struck、敵の盾は stepShots が印 kept を付ける）で、無ければ体と同じ。敵の弾が欄 bl を持たなければ、作品のふつうの形（GAME_U の欄 bl）
//  欄 skip（px／f）：体に当たると 2 回に 1 回、弾の絵が来た方へ、±45° に散って飛んで行く。当たりは見ない（レイノスの LG-GUN。$6F28〜6F98。向きは 32 向きのくじ。検証 522.2。プ）
function shotBurst(w, s) { if (s.hit && s.skip) { const [a, b] = scatter(w), { px } = GAME_U[w.game], q = Math.atan2(-s.vy, -s.vx) + (Math.floor(b * 8) - 4) * Math.PI / 16, v = pxf(s.skip, px); if (a < 0.5) fleck(w, s.art, [4 * px, 4 * px], s.x, s.y, 0, { vx: v * Math.cos(q), vy: v * Math.sin(q), th: q }); }
  const B = s.bl || (s.own ? null : GAME_U[w.game].bl), f = Array.isArray(B) ? B[s.kept && 2 in B ? 2 : s.hit ? 0 : 1] : B; if (f) blastAdd(w, f, s.x, s.y, { ...s, dir: Math.sign(s.vx) || 1 }); else if (s.boom) w.m.ev.push(['boom', s.x, s.y, 0, 0, s.hit ? null : s.boomA, s.boom === 1 ? undefined : s.boom]); }   // boom：1 か、その爆発の音の名前。boomA：地形に当たった時だけの爆発の絵（無ければ作品のふつうの爆発）
//  爆発 1 つの傷：自機 → 味方 → 敵（all の無い行は敵だけ）。真を返すと当たった
function blastHit(w, b) { const B = b.B, m = w.m, R = (b.d.r ?? B.r) * b.px, own = b.d.me ?? b.d.wd; let hit = false;
  if (B.all && (R ? touchMe(w, [b.x - R, b.y - R, b.x + R, b.y + R]) : bodyHit(m, m.P, b.x, b.y))) { hurt(w, own); if (B.one) return true; hit = true; }
  for (const ally of B.all ? [1, 0] : [0]) for (const en of w.enemies) if (en.hp > 0 && !en.ally === !ally && !en.hard && (B.box ? boxOver(en, [b.x - R, b.y - R, b.x + R, b.y + R]) : [[0, 0], [R, 0], [-R, 0], [0, R], [0, -R]].some(p => hitEn(en, b.x + p[0], b.y + p[1])))) {
    if (ally) harmAlly(w, en, own); else { harmEn(w, en, enDmg(w, b.d, en)); } if (B.one) return true; hit = true; }
  return hit; }
//  順番待ちの行（欄 turn）：世界に出ている全部で 1 つの順番を回し、番の来た 1 つだけが、turn f かけて 1 段進む。並びの終わりまで行くと、1 f 空けて始めに戻る。だから数が多いほど長く残る（$1EBE・$85:ED21。絵が見えているのは、5 個で 79〜82 f、少しずつ増えて 8 個で 62〜109 f。検証 573.1・試作 614。実）。at：最後に進んだ時（あとの物ほど手前に描く）
function stepTurns(w) { const c = clockOf(w), T = w.turn, L = w.blasts.filter(b => b.B.turn && b.t); if (!L.length || c < T.c) return; const i = (L.indexOf(T.b) + 1) % L.length, b = L[i]; b.n++; b.at = c; T.b = b; T.c = c + b.B.turn + (i === L.length - 1 ? 1 : 0); }
//  飾りの枠（作品の欄 fxN。ヴァルケンの $088E〜$0FCE は 33 個、$84:8169。検証 577.5。プ＋実）：爆発の絵・煙・薬きょう・切れはしが分けあい、空きが無い間に出る物は、絵も音も出ない【案】。
//   使う数は、爆発の行と離れて動く飾りの欄 fxN（無ければ 1。輪に広がる炎は 8、元からある物の体が離れるだけの物は 0）。傷のある爆発（every）・順番待ちの火の玉（turn。別の枠 $84:8180）・ほかの物を出すだけの行（drop）は数えない
const fxUse = B => B.every || B.turn || B.drop ? 0 : B.fxN || 1;
function fxFree(w) { const N = GAME_U[w.game].fxN; if (!N) return Infinity; let n = N; for (const b of w.blasts) if (b.t && b.n < b.B.n) n -= fxUse(b.B); for (const o of w.loose) n -= o.fxN || 0; return Math.max(0, n); }
function stepBlasts(w) { const c = clockOf(w);
  for (const b of w.blasts) while (b.c < c && b.n < b.B.n) { const B = b.B; if (!b.t && fxFree(w) < fxUse(B)) { b.n = B.n; break; } if (!b.t && !B.drop) { w.m.ev.push(['boom', b.x, b.y, 0, 0, B.art, B.se, b]); if (!B.art) chipBoom(w, b); } b.c++; b.t++;
    if (!B.turn && b.c % B.beat === 0) b.n++;
    if (B.every && (B.from ? b.t >= B.from && (b.t - B.from) % B.every === 0 : b.c % B.every === 0)) blastHit(w, b);
    if (B.drop && b.t % B.drop[0] === 0) blastAdd(w, B.drop[1], b.x, b.y, { eJ: b.d.eJ });
    if (B.g) b.vy -= G / (b.px * 3600); if (B.ax) b.vx += B.ax; if (B.ay) b.vy += B.ay; if (B.stop) { b.v0 ||= [b.vx, b.vy]; b.vx -= b.v0[0] / B.stop; b.vy -= b.v0[1] / B.stop; } if (B.rise) b.y += B.rise * b.px; b.x += b.vx * b.px; b.y += b.vy * b.px; if (B.air && solidAt(b.x, b.y)) b.n = B.n; }
  stepTurns(w); w.blasts = w.blasts.filter(b => b.n < b.B.n); }
// ── ヴァルケンの武器（解析 73。原作の表 $83:84C8〜 と実測。フレームと px は原作の単位）──
//  0 VULCAN 1 LASER 2 MISSILE 3 PUNCH 4 NAPALM。レベルは 1〜3。need：次のレベルまでの P（L1→L2、L2→L3。表 $83:8458）
//  se：撃つ音の番号（原作の音の頼みの番号。3 作品の武器の表に共通の欄。検証 401.1。実）。LASER は鳴り続ける音 laHum と、離した時の laEnd。PUNCH が敵か地形に当たった音は爆発の行 v36（$82:9915。空振りでは鳴らない。検証 549.1。地形はプ＋実、敵はプ）
const VWPN = { se: ['40', '', '1b', '13', '19'], up: '01' /* レベルが上がった（$82:E1AF） */, laHum: '3d', laEnd: '23', name: ['VULCAN', 'LASER', 'MISSILE', 'PUNCH', 'NAPALM'], need: [[4, 8], [3, 6], [4, 6], [5, 6], [5, 8]], off: ['wait', 'keep', 'gone', 'wait', 'keep'], take: [16, 0, 0, 0, 0], flat: [0, 0, 0, 1, 0],
  art: [['vvul1', 'vvul2', 'vvul3'], ['vla1', 'vla2', 'vla3'], ['vmis', 'vmis', 'vmis'], ['vpu1', 'vpu2', 'vpu3'], ['vnap', 'vnap', 'vnap']],
  mgCd: [7, 6, 5], mgDmg: [18, 24, 30], mgN: 19, mgGap: [48, 36, 21],
  ric: [0, 2, 3], mgBl: ['vhit', 'vglint'],
  laDmg: [42, 52, 62], laE: 40, laUse: 4, laBack: [35, 25, 15], laPer: 256, laW: [[2, 3, 4, 4, 2], [2, 4, 6, 8, 10, 10, 9, 8, 7], [4, 7, 10, 12, 14, 15, 15, 16, 16, 16, 16, 15, 14, 13, 13, 12, 12, 11]], laMin: 4,
  lit: ['vmuz', , , , 'vmuz'], shell: [2, , , 1],
  msCd: [31, 25, 19], msN: 40, dry: '24', msLife: 10, msBox: [-96, 352, -64, 320], msDmg: 140, msV: 3, msAcc: 0x2000 / 65536, msWait: 6, kg: 40,
  z: [256, 192, 192, 256, 192],
  puSwing: 22, puCap: [20, 34, 40], puTab: [10, 12, 14, 16, 18, 20, 30, 40, 50, 60, 80, 100, 120, 140, 160, 180, 200, 240, 280, 320, 400], puV: 10, puAt: 10, puLife: [3, 5, 6], puBox: 16, puTail: [, , 'vpun'],
  npCd: 17, npE: 40, npUse: 7, npBack: 8, npDmg: 600, npV: 8 };
//  z：選んでいる間の画面の倍率（cam.js の LENS。256 が等倍）。原作のレイノス2 は、武器の射程（弾の速さ×命）にほぼ反比例した倍率を持つ（128 px で 384、208 px で 256、416 px で 128）。ほかの作品の弾は画面の端まで飛ぶので、始めの機関砲を等倍に置き、ほかはレイノス2 の同じ種類の武器の値を使う【案】
//  mgN：弾倉 1 つで出る弾。原作の数え $005C は 40 から 2 ずつ減り、0 になる 20 回目は弾を出さずに込め直しへ移るので 19 発（$84:8726。検証 419.1。プ＋実）
//  mgBl：VULCAN の弾が当たった時の形［体, 地形］（$82:9688・969C・96D0。レーザーは $82:9765・9741 で同じ 2 つ。検証 521 と同じ道具。プ）
//  lit：銃口に残る光の絵（$84:961C・$82:9DF0。2 f ずつ 3 コマ。検証 391.3。プ＋実）。shell：撃つ何回に 1 つ薬莢を出すか（$84:8B6F。上の CASE。プ＋実）
//  puTail：PUNCH の球が 1 f ごとに残す火花（表 TRAIL の行。レベル 3 だけ。$84:996B・$82:9B40。検証 391.3。プ＋実）
//  ric：VULCAN と NAPALM の弾が地形で跳ねる回数（表 $83:84DA。検証 316.1・320.3。プ＋実）。跳ね方は stepShots
//  LASER（検証 319.1。プ＋実）：押すとすぐ光り、時計が laUse の倍数の拍に力が 1 減る（40 で 160 f）。光っていない間が laBack f を過ぎると、力が一度に満ちる。敵を突き抜け、地形か画面の端で止まる。
//   傷は、線が敵の中を通る長さが laPer px·f たまるごとに威力 1 回分（光の束が物に与えるエネルギー。原作は 16 px おきの点が 16 f に 1 回ずつ当たりを見る。同じ量）
//  laW：線の太さの半分（px。レベルごと、光り始めから 1 f ごと。最後の値で保つ。検証 544.2。プ＋実）。離すか力が尽きると、1 f に 1 px ずつ細くなって閉じる。閉じる間も当たり、押しても光り直さない。力が満ちるまでの間 laBack は、閉じ終わってから数える（$84:88FE）。
//   laMin：この f 数だけ太くなるまでは、離しても閉じ始めない（$84:881F）。別の武器に替えると、すぐ消える（$84:8599。プ）
//  PUNCH（検証 320.1。プ＋実）：殴っていない間、1 f に 1 ずつ puCap までたまり、押すと たまり÷2 番目の威力 puTab で殴って 0 に戻る。腕の動く puSwing f はたまらない。肩の puAt px 先から puV px／f で puLife f。当たりは縦横 ±puBox px の四角（$83:8014。検証 545。プ＋実）
//  msBox・msLife（検証 130.1・348.3。プ）：ミサイルが消える画面の箱（$83:867B）。原作は時間では消えない。msLife（秒）は、画面を持たない試験の面のためだけの長さ
//  力の戻り（検証 422.1。プ＋実）：LASER・PUNCH・NAPALM の力は、その武器を持っている間だけ進む。持った時（一式の欄 take）、LASER は満タン、PUNCH は 0 から。NAPALM と MISSILE はそのまま。
//  msN（検証 420 章。プ＋実）：MISSILE の弾の数。撃ち切りで、途中では増えない。ミッションの始めとやり直しで満ち、場面をまたいで持ち越す（$0060）。dry：残りが無い時に撃つと鳴る音（$84:8937、毎 f。プ＋実：vmisdry.py）。
//  MISSILE（検証 320.2。プ＋実）：慣性のある噴射（flyShot の 4）。L2・L3 は向きをすぐ的へ。L3 は当たった所に傷の雲（BLAST.ms）
//  NAPALM（検証 316.1。プ＋実）：npCd f に 1 発、力を npUse 使い（0 以下になる時は撃てない）、npBack f に 1 戻る。撃つ向きは VULCAN と同じ 3 通り（mgDir。原作も同じ所 $84:874C と数え $1996 を使う）。最初の敵 1 体で消える
//  kg【案】：ミサイルと NAPALM の弾の重さ。傷は炸薬で、押す力と反動は 重さ×速さ（レイノスの擲弾 40.4 kg と同じくらい）
//  art：弾と光の線の絵の名前（レベルごと。romtools/valken_shots.py。試作 425）
//  off（検証 373.3。プ＋実。LASER はプだけ）：持ちかえる時、出ている弾をどうするか（下の SWAP）。take（$84:860C〜。プ＋実：romtools/scratch/verify/vswap_first.py。VULCAN 17〜19 f、MISSILE・NAPALM 1〜3 f）：替わってから最初に撃てるまでの f。前の武器の間は引きつがない。PUNCH のたまりは 0 から
//  flat：水平にだけ撃つ武器（レイノスの LWPN と同じ欄。下の gunDir）。PUNCH は水平にだけ殴る（検証 374.4。プ＋実。入れるのは【案】。0 にすれば前の「照準の向きへ殴る」に戻る）
VWPN.puImp = 500 * 10;   // パンチの押す力 [N·s] ＝ 腕の重さ 500 kg【案の値：質量は胴体と足だけの決定なので、腕の重さは押す力の計算にだけ使う】× 振る速さ 10 m/s【案の値】（weapon-scale-proposal 14.4、ユーザーの決定 2026-12-16）
// ── レイノスの武器（解析 02・08。原作の表 $E05E。速さは px／f、間隔はフレーム、威力は原作の値（レイノスの単位。J へは一式の作品の GAME_U.l.hit × DMGJ：kitJ。見直し 08 の 2.2）──
//  k：mg 機関砲、sc 3 方向、gl 落ちる擲弾（爆発）、bz まっすぐ（小さい爆発）、hm 追う、pr 突き抜ける光、dd 減速して止まり爆発
//  照準は 9〜12 番が水平に固定（原作 $A294）。反動は弾の運動量から（下の lwRecoil）。前にあった欄 jk（反動をバルカンの何発ぶんかで書いた【案】）と jr は、試作 182 で運動量に替えてから使っていなかったので消した（段階 3、設計の見直し 6 回目）
//  own：持てる数（得点の表 $14188 に出る回数。解析 30。プ）
const LWPN = { own: [, 1, 1, 2, 3, 2, 2, 2, 2, 2, 3, 2, 1, 2, 1], name: [, 'LG-GUN', 'HG-GUN', '25-SC', '40-SC', 'GL', 'MGL', '150BZ', '203BZ', 'MISSILE', 'M.POD', 'E-AS', 'E-CN', 'D-D', 'BURST'],
  cd: [, 8, 11, 20, 20, 43, 43, 17, 15, 50, 20, 8, 8, 180, 10], pw: [, 1, 2, 1, 2, 5, 5, 5, 7, 4, 6, 1, 2, 5, 1], v: [, 10, 6, 6, 6, 2.5, 2.5, 6, 6, 2.5, 2.5, 6, 6, 6, 6],
  se: [, '01', '01', '01', '01', '04', '04', '04', '04', '04', '04', '09', '09', '04', '04'], seH: [, '13', '', '', '', '', '', '', '', '', '', '13', '13', '13', '13'], seB: [, , , , , , , '13', '13'],   // se：撃つ音、seH：敵に当たった音（検証 401.1・401.3。実）、seB：バズーカの、当たると残る小さい爆発の音（$76EC。プ）
  k: [, 'mg', 'mg', 'sc', 'sc', 'gl', 'gl', 'bz', 'bz', 'hm', 'hm', 'pr', 'pr', 'dd', 'bu'], flat: [, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0],
  light: [, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0],   // light：光（E-AS・E-CN）。押す力と反動は 0（ユーザーの決定 2026-12-16。光の運動量はとても小さい）。敵は突き抜け、地形では止まる（原作 $7290 は地形も抜ける。検証 321.2。世界設定に合わせたユーザーの決定 2026-12-28。敵と護衛の味方の同じ光も）
  skip: [, 8],   // 当たったあとに跳ねる弾の絵の速さ px／f（shotBurst。表 $2736）
  art: [, 'l', 'l', 'l', 'l', 'lgl', 'lgl', 'lbz', 'lbz', 'lhm', 'lhm', 'lpr', 'lpr', 'lball', 'lbu'],   // 弾の絵の名前（romtools/leynos_shots.py）
  n: [, 20, 20, 60, 50, 50, 45, 50, 40, 50, 50, 70, 55, 30, 10], rel: [, 50, 50, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  turn: [, 104, 104, 72, 72, 72, 72, 72, 72, 0, 0, 0, 0, 40, 48],   // 原作の照準の速さ（1/4096 周／f。表 $A294。0 は水平にだけ撃つ武器＝flat で、回しにくさは 1 とみる）
  lit: [, 'lmuz', 'lmuz', 'lmuz', 'lmuz', 'lmuzb', 'lmuzb', 'lmuzb', 'lmuzb', 'lmuzb', 'lmuzb', , , 'lmuzb', 'lmuz'],   // 銃口の光の絵（プ：$E9AE・$E9CC・$E9EA を呼ぶ所）。光の武器には無い。自分で飛ぶ弾（hm）の光は、噴射なので弾と反対へ同じ速さで流れる（$E9F2）
  z: [, 256, 256, 256, 256, 192, 192, 144, 128, 192, 192, 192, 192, 192, 256],   // 画面の倍率（VWPN の z と同じ決まり）
  scStep: Math.PI / 16, hmTurn: Math.PI / 8 / 4, prPer: 4, ddBeat: 3, ddDec: 0.375, dcDec: 0.25, dcPer: 16, glMass: 40.4 };
//  n・rel：弾の数（1 回撃つと 1 減る）と、撃ち切ったあとの最後の 1 発から次まで（f。0 は込め直せない ＝ 撃ち切り）。面の始めに満タンになり、途中では戻らない（検証 321.1。プ＋実。K の決定 2026-12-22：原作どおり）
//  prPer：光（E-AS・E-CN）が当たりを見る拍（f）。6 px／f なので、敵の中を 24 px 通るごとに威力 1 回分（検証 321.2。プ＋実）
// 自分で道を変えるレイノスの弾（弾の欄 path）。原作の 1 f（世界の時計 clockOf が 1 進む）に 1 回よぶ。真を返すと弾は終わる。速さは px／f を V 倍した m/s
//  bu：BURST（レイノス 解析 32・検証 186。プ：$755A〜$7650）。dd：D-D（$72C8・$7B6E）。dc：D-D の子（$7364）。D-D の 2 つは時計が偶数の f に縦と横を別々に減らし、両方が止まりきると次へ（検証 321.3。プ＋実）
const LYPATH = {
  bu: (s, c, V) => {
    if (s.bmode === 0 && !(c & BURST.mark)) { s.bmode = 1; s.bn = 0; }   // 撃った向きに 6 px／f：時計の 16 の桁が 0 の拍で次へ（1〜17 f）
    else if (s.bmode === 1 && !(c & 3) && ++s.bn >= BURST.down) s.bmode = 2;   // ゆっくり下がる：時計 & 3 が 0 の拍に 1 段、12 段で次へ
    else if (s.bmode === 2 && !(c & BURST.mark)) { s.bmode = 1; s.bn = 0; }   // 斜め上へ：時計 & 印 が 0 の拍で次へ
    if (s.bmode === 1) { s.vx = 0; s.vy = -0.5 * V; } else if (s.bmode === 2) { s.vx = s.bf * 2 * V; s.vy = 2 * V; } },   // 1：下へ 0.5 px／f。2：前の斜め上へ（±2, −2）px／f
  dd: (s, c, V) => { if (s.stop) return !(c & 6) && ++s.beat >= LWPN.ddBeat;   // 止まったあと、時計 & 6 が 0 の f を 3 つ数えて、4 つの子に分かれる（9〜15 f）
    if (!(c & 1) && brake2(s, LWPN.ddDec * V)) { s.stop = 1; s.beat = 0; } },
  dc: (s, c, V) => { if (!(c & 1) && brake2(s, LWPN.dcDec * V)) { s.side = -s.side; s.vx = s.side * 2 * V; s.vy = -V; } } };   // 止まるたびに、下向きの速さと反対の横の速さをもらい直す（左右に揺れて落ちる）
// 縦と横の速さを別々に d ずつ 0 へ近づける。両方とも前から 0 なら真
function brake2(s, d) { const go = v => Math.sign(v) * Math.max(0, Math.abs(v) - d), end = !s.vx && !s.vy; s.vx = go(s.vx); s.vy = go(s.vy); return end; }
//  BOUNCE：硬い物どうしの反発係数と摩擦係数（花崗岩の球の測定と、岩どうしの代表値）。落石と、跳ねて転がる弾（弾の欄 ball ＝ { r, …BOUNCE }）で使う
const BOUNCE = { e: 0.83, mu: 0.6 };
// ── ガンハザードの主武器（ROM の表 $C2:EE91 からと、撃って測った結果：romtools/gunhazard.py weapons・shots。実）──
//  段 1〜5 の並び。mag 弾倉、pw 威力、cd 撃つ間 f、v 弾の速さ px／f。mag・pw と、欄 wait（無ければ cd）の待ち時間は ROM の値で書き、ghFit が熟練度 GHSKILL の倍率を掛ける
//  補充は 2 通り。fill：撃っていない間、この f ごとに 1 発ずつ戻る（バルカン・ナパーム）。rel：撃ち切ると、この f で弾倉ごと戻る（ショットガン・レーザー）
//  dirs 散弾の向き（1/256 周。上が ＋。段 5 の下の端だけ遠い）。gap：光の線の止まった所に、傷と光が出る間 f（読 $C1:B9B4）。r：線の太さの半分 px（絵から）
//  ric・rest：ナパームは地形で 2 回跳ね、面に直角な速さが半分になる（実）。kg：ナパームの弾の重さ【案】（ヴァルケンの NAPALM と同じ）
//  弾の重さ（バルカン・ショットガン）：段 1 の威力がそのまま運動エネルギーになる重さ。上の段も同じ口径なので重さは同じで、威力の残りは炸薬とみる【案】（ヴァルケンの VULCAN が、段によらず同じ反動なのと同じ）
//  熟練度の倍率を掛ける：待ち時間は、数え終わるまでの lag f（無ければ 1）が足される（実：ghmag.py・ghspgap.py）。育成は入れない（docs/GUNHAZARD.md）。段は出撃の前に選ぶ
const ghFit = T => { const each = (Q, k, f) => Q[k] && { [k]: Q[k].map(f) };
  return Object.fromEntries(Object.entries(T).map(([k, Q]) => [k, Q.crew ? Q : { ...Q, ...['pw', 'drone', 'jolt', 'lure', 'last'].reduce((o, k) => ({ ...o, ...each(Q, k, GHSKILL.pow) }), {}), ...each(Q, 'mag', GHSKILL.more), ...each(Q, Q.wait ?? 'cd', v => GHSKILL.less(v) + (Q.lag ?? 1)) }])); };
const GHWPN = ghFit({
  vg: { name: '25mm バルカン', mag: [40, 50, 60, 70, 80], pw: [16, 32, 64, 128, 256], cd: [14, 12, 10, 8, 6], fill: [25, 25, 23, 21, 19], v: [13, 13, 13.25, 13.5, 13.75], art: 'ghvul', shell: 4, bl: ['ghhit', 'ghspark', 'ghspark'], se: '19' },
  sg: { name: '35mm ショットガン', mag: [20, 25, 30, 35, 40], pw: [24, 72, 120, 216, 408], wait: 'rel', cd: [33, 30, 27, 24, 21], rel: [128, 122, 117, 112, 106], v: [13, 13, 13, 13, 13], dirs: [[12, 0, -12], [12, 0, -12], [16, 4, -4, -16], [16, 4, -4, -16], [16, 8, 0, -8, -20]], art: 'ghsg', bl: ['ghhit', 'ghflash', 'ghflash'], se: '1d' },
  lg: { name: 'レーザーガン', z: 192 /* 画面の倍率（VWPN の z と同じ決まり。無ければ等倍） */, mag: [70, 75, 80, 85, 90], pw: [14, 32, 70, 126, 238], wait: 'rel', cd: [2, 2, 2, 2, 2], rel: [72, 70, 70, 68, 68], gap: 8, r: [2, 3, 4, 5, 6], art: 'ghla', bl: ['ghglow', 'ghflashq', 'ghflashq'], hum: '1f', se: '25' },
  // 僚機の武器（crew。威力は $C2:FD2E から、速さと間は僚機を動かして測った値。熟練度の倍率は掛けない。弾の数は src/wing.js の ROLE が持つ）：cc ルークの砲、cn クラークの機関砲（間は cm と同じ【案】。弾は面の強さの段の、敵のふつうの弾と同じ絵）、cm アクセルの機関砲、ca アニタの機関砲、cd アニタが真下へ落とす爆弾、cb ルヴェンの爆雷
  cc: { name: '僚機の砲', crew: 1, mag: Array(5).fill(Infinity), pw: [40, 110, 300, 760, 1840], cd: [65, 65, 65, 65, 65], v: [9, 9, 9, 9, 9], kg: 40, art: 'ghbolt', bl: 'ghfire', se: '38' },
  cn: { name: '僚機の機関砲', crew: 1, mag: Array(5).fill(Infinity), pw: [12, 36, 96, 240, 576], cd: [34, 34, 34, 34, 34], v: [6, 6, 6, 6, 6], kg: 1, art: 'ghrnd', bl: ['ghhit', 'ghspark', 'ghspark'], se: '19' },
  cm: { name: '僚機の機関砲', crew: 1, mag: Array(5).fill(Infinity), pw: [12, 36, 96, 240, 576], cd: [34, 34, 34, 34, 34], v: [6, 6, 6, 6, 6], kg: 1, art: 'ghmini', bl: ['ghhit', 'ghspark', 'ghspark'], se: '19' },
  ca: { name: '僚機の機関砲', crew: 1, mag: Array(5).fill(Infinity), pw: [12, 36, 96, 240, 576], cd: [58, 58, 58, 58, 58], v: [6, 6, 6, 6, 6], kg: 1, art: 'ghchop', bl: ['ghhit', 'ghspark', 'ghspark'], se: '19' },
  cd: { name: '僚機の爆弾', crew: 1, mag: Array(5).fill(Infinity), pw: [16, 48, 128, 320, 768], cd: [58, 58, 58, 58, 58], v: [0.5, 0.5, 0.5, 0.5, 0.5], lob: 1, kg: 40, art: 'ghbmb', bl: 'ghgren', se: '2b' },
  cs: { name: '艦の砲', crew: 1, mag: Array(5).fill(Infinity), pw: [72, 216, 576, 1440, 3456], cd: [58, 58, 58, 58, 58], v: [7.5, 7.5, 7.5, 7.5, 7.5], kg: 40, art: 'ghsalvo', bl: 'ghfire', se: '38' },
  cb: { name: '僚機の爆雷', crew: 1, mag: Array(5).fill(Infinity), pw: [24, 48, 96, 192, 384], cd: [48, 48, 48, 48, 48], v: [2.83, 2.83, 2.83, 2.83, 2.83], lob: 1, lay: { f: Array(5).fill(20), art: 'ghdrmb', r: 8 }, kg: 40, art: 'ghdrm', bl: 'ghgren', blast: [18, 20, 22.5, 24.5, 27], se: '2b' },
  pg: { name: '拳銃', man: 1, mag: Array(5).fill(Infinity), pw: [8, 16, 32, 48, 64], cd: [22, 20, 18, 16, 14], lag: 8 /* 構える f */, v: [4, 4, 4, 4, 4], kg: 0.12, art: 'ghvul', bl: ['ghhit', 'ghspark', 'ghspark'], se: '5b' },   // 機体を降りた人の銃（表 $C2:EDA3 の 25 番から。読＋実：ghman.py）。弾は限りなし。kg【案】：遅い弾なので反動は小さく、威力は炸薬とみる
  ng: { name: 'ナパームガン', z: 192, mag: [20, 24, 28, 32, 36], pw: [56, 140, 280, 504, 1008], cd: [48, 46, 44, 42, 40], fill: [81, 81, 65, 65, 65], v: [7, 7, 7, 7, 7], lob: 1, ric: [2, 2, 2, 2, 2], rest: 0.5, kg: 40, art: 'ghnap', bl: 'ghfire', se: '97', ricSe: '2c' },
  // 特殊武器（sub。表 $C2:EDA3 の 30 番から。弾の係は docs/GUNHAZARD.md の「特殊武器」。読＋実：ghspecial.py）。弾は戻らない。弾の絵の形と色は、段 tier で替わる（page.html の shotPic）。from：出る所（body 体のまん中、top 頭の上。無ければ銃口）、way：向き（front 正面、up 真上。無ければ照準）
  //  fly：自分で飛ぶ弾（flyShot の欄）。押す力 acc・押し始め accAt・曲がる速さ turn（1/256 周／f。段ごと）・空気の抵抗 drag（1 f に失う割合）。自分で噴いて進むので、撃った側に反動は無い。kg【案】（ヴァルケンのミサイルと同じ）
  ho: { sub: 1, name: 'ホーミングミサイル', mag: [20, 20, 20, 20, 20], pw: [66, 165, 330, 660, 1320], cd: [40, 40, 42, 44, 48], v: [0, 0, 0, 0, 0], kg: 40, fly: { pm: 6, acc: 0.25, accAt: 3, homeAt: 3, turn: [1.5, 2.25, 3, 4.3, 6], drag: 1 - Math.sqrt(15 / 16) }, art: 'ghmis', bl: ['ghfire', 'ghscrap', 'ghscrap'], se: '2a' },
  po: { sub: 1, name: 'ミサイルポッド', mag: [22, 24, 26, 28, 20], pw: [32, 64, 128, 256, 512], cd: [31, 31, 31, 32, 34], v: [1.5, 1.5, 1.5, 1.5, 1.5], kg: 40, dirs: Array(5).fill([52, 30, -30, -52]), fly: { pm: 12, acc: 0.25, turn: [2, 2, 2, 2, 2] }, art: 'ghmis', tail: 'ghpod', salvo: 1, bl: 'ghfire', se: '2a' },   // salvo：押すたびに 1 回。前に放した弾が全部消えるまで、次は出ない（実）
  bz: { sub: 1, name: 'バズーカ', mag: [15, 15, 15, 15, 15], pw: [120, 240, 480, 960, 1920], cd: [24, 28, 28, 28, 30], v: [0, 0, 0, 0, 0], kg: 40, from: 'body', way: 'front', pass: [1, 1, 2, 2, 3], fly: { pm: 4, acc: 0.25, accAt: 3 }, art: 'ghbaz', bl: ['ghfire', 'ghscrap', 'ghscrap'], se: '38' },
  gr: { sub: 1, name: 'グレネードランチャー', mag: [16, 18, 20, 22, 24], pw: [32, 96, 192, 384, 768], wait: '', cd: [37, 37, 37, 37, 37], v: [5, 5, 5, 5, 5], lob: 1, ric: [2, 2, 2, 2, 2], rest: 0.5, kg: 40, art: 'ghlob', bl: 'ghgren', blast: [18, 20, 22.5, 24.5, 27], se: '2b', ricSe: '2c' },
  up: { sub: 1, name: 'アッパーバルカン', mag: [80, 90, 100, 110, 120], pw: [64, 128, 256, 512, 1024], cd: [8, 9, 10, 11, 11], v: [11, 11, 11, 11, 11], from: 'top', way: 'up', art: 'ghup', lit: 'ghupm', bl: ['ghfire', 'ghspark', 'ghspark'], se: '1a' },
  bn: { sub: 1, name: 'バウンスショット', mag: [50, 55, 60, 65, 70], pw: [48, 144, 240, 432, 816], cd: [28, 27, 26, 25, 24], v: [6, 6, 6, 6, 6], fall: 1, ric: [3, 4, 5, 6, 7], rest: BOUNCE.e, kg: 12, art: 'ghbnc', bl: 'ghfire', se: '37', ricSe: '2c' },   // 跳ね返る硬い球。原作は重さも減速も無いが、重さで落ち、面で跳ねるたびに遅くなる。kg【案】：面 2-5 の戦車の球と同じ
  mi: { sub: 1, name: 'マインスプリンクラー', mag: [15, 20, 25, 30, 35], pw: [80, 240, 400, 720, 1360], wait: '', cd: [37, 37, 37, 37, 37], v: [5, 5, 5, 5, 5], lob: 1, lay: { f: [180, 180, 240, 240, 240], art: 'ghminb' }, kg: 8, art: 'ghmina', bl: 'ghgren', blast: [14, 14, 14, 14, 14], se: '2b' },   // 床に着いてから f 目に爆発する（段 1 は実、ほかは読）。触れた敵には、その場で爆発する。着いた面に食い込んで止まる【案】（原作は、その場で止まる）。kg【案】
  sk: { sub: 1, name: 'グラウンドシーカー', mag: [40, 40, 40, 40, 40], pw: [48, 96, 192, 384, 768], cd: [28, 26, 24, 22, 20], v: [3, 3, 3, 3, 3], lob: 1, run: { r: 4, v: 3, se: '36' }, life: 360, kg: 40, art: 'ghseek', bl: ['ghfire', 'ghhit', 'ghhit'], se: '2b' },   // 車輪の付いたミサイル。床に着くと、噴いて面に沿って run.v px／f で走り、45°より急な面にぶつかると爆発する【案】（原作は、壁を登って越える）。r（車輪までの半径 px）・kg【案】
  fb: { sub: 1, name: 'ファイアーバーナー', mag: [100, 90, 80, 70, 60], pw: [24, 48, 96, 192, 384], wait: '', cd: [5, 5, 5, 5, 6], v: [2.75, 2.75, 2.75, 2.75, 2.75], life: 17, flow: 1, kg: 0.5, art: 'ghflam', bl: ['ghfire', 'ghglow', 'ghglow'], se: '2d' },   // 燃える霧を短く吹く。面に当たると、面に沿って流れる（flowOn）。続けて撃つと 5 f おき・17 f で消える（実）。kg【案】
  dr: { sub: 1, name: 'ワイアレスガンポッド', mag: [8, 10, 12, 14, 16], pw: [24, 48, 96, 192, 384], cd: Array(5).fill(1), v: [2, 2, 2, 2, 2], drone: [960, 1080, 1200, 1320, 1440], out: podOut, max: 2, kg: 2, art: 'ghdroneb', bl: ['ghflash', 'ghhit', 'ghhit'], se: '2b', seShot: '34' },   // 銃を積んで飛ぶ小型の無人機を上へ放す（下の POD。同時に 2 機まで）。drone：飛んでいられる f で、そのまま耐久（読＋実：ghpod.py）。押すたびに 1 機。v・kg・bl・seShot は、無人機が撃つ弾の物。kg【案】：遅い擲弾なので反動は小さく、威力は炸薬とみる
  dc: { sub: 1, name: 'デコイ', mag: [15, 15, 15, 15, 15], pw: [96, 192, 384, 768, 1536], cd: Array(5).fill(1), out: decoyOut, lure: [720, 840, 960, 1080, 960], se: '2b' },   // pw：囮の耐久。下の DECOY
  rp: { sub: 1, name: 'リペアフィールド', mag: [1, 2, 2, 3, 4], pw: Array(5).fill(0), cd: Array(5).fill(1), out: swarmOut, heal: [1, 2, 6, 12, 32], last: [1000, 1000, 666, 666, 500], se: '32' },   // 下の SWARM
  // arc：放電。照準から cone（1/256 周。段ごと）の内に居る敵へ走り、撃つ間つながる。gap f に 1 回、傷を与えて弾が減る。間に地形があれば届かない【案】（原作は抜ける）
  sp: { sub: 1, name: 'スパークショット', mag: [150, 210, 240, 270, 300], pw: [8, 20, 48, 120, 296], wait: '', gap: 8, arc: [16, 19, 22, 25, 28], art: 'ghsps', hum: '22' },
  // jolt：刺さった電極が、この f の間、電流で操縦を止める（下の joltOn）。傷は無い（実）
  pz: { sub: 1, name: 'パラライザー', mag: [10, 15, 18, 22, 24], pw: [0, 0, 0, 0, 0], cd: [36, 36, 36, 36, 36], v: [5, 5, 5, 5, 5], jolt: [240, 300, 420, 540, 660], kg: 2, lay: { art: 'ghprz' }, art: 'ghprl', bl: ['', 'ghflash', 'ghflash'], se: '8c' },   // 面に当たると止まり、止める長さと同じ間、光り続ける（$C1:C08E。実）。kg【案】
  // 腕の武器（arm）。撃たずに、機体の表 GHBODY の swing の動きで殴る。押すたびに 1 回（押し続けても 1 回）。弾の数は限りなし。拳の広さは ±r px（$C2:FC40）、1 回に 1 体（$C1:DC91）。seH：当たった音、seG：盾か地形で止まった音（$C1:DCDC・DD3D）
  //  押す勢いと、殴った側の押し返しは、3 作品の PUNCH と同じ（欄 punch → VWPN.puImp）。原作は相手を横 2・上 2 px/f で飛ばす（実）。lull：当たった時に世界をゆっくりにする [速さの倍率, 世界の f]（読 $C1:C388・実）
  hn: { sub: 1, arm: 1, name: 'ハードナックル', mag: Array(5).fill(Infinity), pw: [44, 88, 176, 352, 704], r: 4, bl: 'ghknock', se: '26', seH: '27', seG: '28', lull: [1 / 3, 3] } });
// 放して使う特殊武器（武器の行の欄 out：出す関数。押すたびに 1 つ、max 同時に出せる数）。種類の表 KINDS の物で、味方の物 ally として w.enemies に居る
// 宙に浮く物の共通の形：放した速さで昇り、上がりきった所で噴いて止まる（up が 0 になる）。その後は、行く先 go へ寄る
//  acc 重さを支えたうえで速さを変える力 px／f²（原作の上がる間の減速。原作の寄る時は限りが無いが、ここではこの力まで。約 7.6 G で、ホーミングミサイルの噴射より弱い）、lag 行く先への寄り方（速さの目標 ＝ 残り ÷ lag）、kg・box【案】（ミサイルと同じ重さ、絵と同じ大きさ）
//  地形は抜けない【案】（原作は抜ける）
const HOVER = { acc: 0x2600 / 65536, lag: 16, kg: 40, box: [8, 8] };
const ghHp = (w, n) => n * GAME_U.g.hit * DMGJ / w.dmgJ;   // ガンハザードの耐久 n を、今の作品の単位に
function release(w, m, Q, L, [x, y], [vx, vy], hp, o) { const v = pxf(1, GAME_U.g.px); impulse(m, x, y, -vx * v * HOVER.kg, -vy * v * HOVER.kg); armOut(m, Q.se);
  w.enemies.push({ ally: 1, own: 1, mom: m, Q, L, hp, hp0: hp, hb: pxBoxes(HOVER.box, GAME_U.g.px), pointKg: HOVER.kg, x, y, vx: m.vx / v + vx, vy: -m.vy / v - vy, n: 0, up: 1, go: null, col: '#9a9aa8', ...o }); }
function stepHover(e, dt) { const K = HOVER, px = GAME_U.g.px, f = 60 * dt, v = pxf(1, px);
  if (e.up) { e.vy += K.acc * f; if (e.vy >= 0) { e.up = 0; e.go = [e.x, e.y]; } }
  if (e.go) { let ax = (e.go[0] - e.x) / px / K.lag - e.vx, ay = (e.y - e.go[1]) / px / K.lag - e.vy; const L = Math.hypot(ax, ay), k = Math.min(f / 2, L ? K.acc * f / L : 0); e.vx += ax * k; e.vy += ay * k; }
  const x = e.x + e.vx * v * dt, y = e.y - e.vy * v * dt; if (solidAt(x, e.y)) e.vx = 0; else e.x = x; if (solidAt(e.x, y)) e.vy = 0; else e.y = y; }
// ワイアレスガンポッドの無人機（$C1:BBFB・BC63・$C4:31C3。読＋実：ghpod.py）。持ち主のまわりを飛んで、画面の中の敵を撃つ
//  toss 上へ放す速さ px／f。beat f ごとに、行く先を [左, 右]・[低い, 高い]（持ち主のまん中から px）の中からくじで選び直し、向きがそろっていれば撃つ。持ち主がしゃがむ間は、銃の側の low に並ぶ（何機目かで決まる）。turn 1 f に回る角（1/256 周）、warn 耐久がこの割合を切ると点滅する
const POD = { toss: 5, beat: 32, x: [-32, 32], y: [17, 144], low: [[28, 0], [28, -13]], turn: 8, warn: 1 / 8 };
const podsOf = (w, m) => w.enemies.filter(e => e.type === 'ghdrone' && e.mom === m && e.hp > 0);
function podOut(w, m, fr, Q, L) { const n = ghHp(w, Q.drone[L]); release(w, m, Q, L, fr.loc([0, m.P.head]), [0, POD.toss], n, { type: 'ghdrone', vart: 'shot_ghdrone' + (L ? L + 1 : ''), i: podsOf(w, m).some(e => e.i === 0) ? 1 : 0, wear: n / Q.drone[L], artAng: Math.PI / 2, seek: SEEK.g, k: 0 }); }
function stepPod(w, e, dt) { const K = POD, px = GAME_U.g.px, m = e.mom, c = clockOf(w);
  let t = null, set = false; if (c !== e.c) { e.c = c; e.n++; e.hp -= e.wear; e.hide = e.hp < e.hp0 * K.warn && e.n & 2 ? 1 : 0; if (e.hp <= 0) { e.hide = 0; felled(w, e); return; }
    if (!e.up) { t = seekOf(w, e); if (t) { const d = wrap(Math.atan2(t.y + (t.cy || 0) - e.y, t.x - e.x) - e.artAng), a = K.turn * Math.PI / 128; e.artAng += clamp(d, -a, a); set = Math.abs(d) <= a; }
      const beat = e.n % K.beat === 0, at = m.wv.low ? [K.low[e.i][0] * m.facing, K.low[e.i][1]] : beat && [K.x, K.y].map(([a, b]) => a + rnd(w) * (b - a)); if (at) e.go = [m.x + at[0] * px, m.y + at[1] * px];
      if (beat && set && shotRoom(w, true)) podFire(w, e); } }
  stepHover(e, dt); }
function podFire(w, e) { const { Q, L } = e, V = pxf(1, GAME_U.g.px), v = Q.v[L] * V, dx = Math.cos(e.artAng), dy = Math.sin(e.artAng), r = HOVER.box[0] * GAME_U.g.px, p = Q.kg * v, x = e.x + dx * r, y = e.y + dy * r;
  w.shots.push({ x, y, vx: dx * v, vy: dy * v, life: 8, big: 0, own: 1, art: Q.art, tier: L, wd: Q.pw[L], lv: L, bl: Q.bl, p }); e.vx -= dx * p / HOVER.kg / V; e.vy += dy * p / HOVER.kg / V; muzLit(w, x, y, 'ghmuz'); armOut(e.mom, Q.seShot); }
KINDS.ghdrone = { form: 'body', step: stepPod, box: pxBox([-8, 16, -8, 16], PXM), barY: 10 };
// デコイ（$C1:BE08・BE28・C423。読＋実：弧・続く長さ）：噴いて宙に浮き、強い熱と電波を出して、機体に見せかける。浮いている間、敵の照準と誘導弾は、自機でなくこれを狙う【案】（原作は、飛んでいる敵の弾を引き寄せる。真っすぐ飛ぶ弾を曲げる力は無いので、狙う側をだます形にした）
//  toss 放す速さ［前, 上］px／f。lure（武器の行）浮いていられる f。尽きると噴射が止まって落ちる。fr：1 f ごとの絵（0 本体、1・2 光）
const DECOY = { toss: [3, 5], fr: [1, 0, 2, 0], se: '30' };
const lureOf = (w, q) => w.enemies.reduce((a, e) => e.type !== 'ghdecoy' || e.up || !(e.hp > 0) || a && Math.hypot(a.x - q.x, a.y - q.y) <= Math.hypot(e.x - q.x, e.y - q.y) ? a : e, null);
// 敵がねらう相手の割りふり（4 作品で共通。原作のガンハザードの決まり。読 $C4:74DB・$C1:EB90、測：面 1-3 で僚機を連れた時）：画面の中にいる自機と味方の機体を前から 4 つまで並べ、敵は出た順 nth に 1 つずつ受け持つ（4 体で一巡）。その番の味方がいなければ先頭（自機）。
//  敵の考え（寄る・向く・ねらう）は、自機 w.m でなく、これが返す体を見る。体当たりなどの当たりと、大型の敵・砲台の一部は、原作のまま自機だけを見る。欄 prey：相手を自分で決める物。欄 nth は、面の係が先に書いてもよい（ガンハザードは毎 f 詰める）
//  死角【案】：画面の中の、ねらう敵（nth のある敵）のどれか 1 機からでも見えていれば、敵はみな居場所を知る（味方どうしは見えた物を知らせ合う。自機の側の見え方 src/sight.js と同じ）。どの敵からも地形の陰なら見失い、最後に見えた所の影 ghosts をねらい続ける。見えている相手がほかにいれば、そちらを受け持つ。画面に目になる敵がいない間は、見失わせない
const SIDES = 4, LOOK = 0.5;   // LOOK：見通しを調べる刻み m
const eyeOf = m => [m.x, m.y + m.P.head * 0.8];   // 頭のカメラ
// 2 点の間が地形にさえぎられていないか。目が壁に埋まる砲台は、外へ出た所から見る
function lineOpen([x, y], [X, Y]) { const n = Math.ceil(Math.hypot(X - x, Y - y) / LOOK); let out = false; for (let i = 0; i <= n; i++) { const wall = solidAt(x + (X - x) * i / (n || 1), y + (Y - y) * i / (n || 1)); if (!wall) out = true; else if (out) return false; } return out; }
function partyOf(w) { const s = w.st, now = clockOf(w), P = w.party; if (P && P.now === now && P.me === w.m) return P.list;
  const near = q => { if (s.camL == null) return true; const x = s.mx(q.x) - s.camL, y = s.my(q.y) - s.camT; return x >= 0 && x < s.vw && y >= 0 && y < s.vw; };
  const bodies = [w.m, ...w.enemies.filter(e => e.ally && e.w && e.w.m && e.hp > 0 && !isThru(e)).map(e => e.w.m)].filter(near), eyes = w.enemies.filter(e => !e.ally && e.nth != null && e.hp > 0 && near(e)).map(e => e.w ? eyeOf(e.w.m) : [e.x, e.y + (e.cy || 0)]), old = P && P.me === w.m ? P.ghosts : new Map(), ghosts = new Map();
  for (const m of bodies) if (eyes.length && !eyes.some(q => lineOpen(q, eyeOf(m)) || lineOpen(q, [m.x, m.y]))) ghosts.set(m, old.get(m) || Object.assign(Object.create(m), { x: m.x, y: m.y, feet: m.feet.map(f => ({ ...f })) }));
  const open = bodies.filter(m => !ghosts.has(m)), list = open.length ? open : bodies.map(m => ghosts.get(m)); w.party = { now, me: w.m, list, ghosts }; return list; }
function markOf(w, e) { const q = e.prey && e.prey(w, e); if (q || e.ally || !w.st) return q || w.m; const s = w.st; e.nth ??= s.foesSeen = (s.foesSeen ?? -1) + 1; const list = partyOf(w); return list[e.nth % SIDES] || list[0] || w.m; }
function decoyOut(w, m, fr, Q, L) { release(w, m, Q, L, [m.x, m.y], [DECOY.toss[0] * m.facing, DECOY.toss[1]], ghHp(w, Q.pw[L]), { type: 'ghdecoy', pic: 'ghdcy', tier: L, fr: 0 }); }
function stepDecoy(w, e, dt) { const c = clockOf(w), v = pxf(1, GAME_U.g.px); if (c !== e.c && !e.up) { if (!e.n) armOut(e.mom, DECOY.se); e.n++; e.fr = DECOY.fr[e.n % 4]; if (e.n > e.Q.lure[e.L]) { e.hp = 0; e.fr = 0; wreckOf(w, e, e.vx * v, -e.vy * v); return; } } e.c = c; stepHover(e, dt); }
KINDS.ghdecoy = { form: 'body', step: stepDecoy, box: pxBox([-8, 16, -8, 16], PXM), barY: 10 };
// リペアフィールド（$C1:BE9D・03C1。読＋実）：溶接の道具を積んだ、ごく小さい無人機の群れ【案】。放した所に留まり、その中で止まって立っている自機か味方の機体 1 体を、beat f に 1 回、heal ずつ直す（原作は動いていても戻る。直すのは機体だけで、人には効かない）。last（武器の行）電池の続く f
//  near 群れの届く広さ px（機体のまん中まで）。fr：1 f ごとの絵（0〜2 輪、3 溶接の光、4 無し）、spark f ごとに、直している所へ火花が出る
const SWARM = { near: 24, beat: 2, spark: 8 };
function swarmOut(w, m, fr, Q, L) { armOut(m, Q.se); w.enemies.push({ type: 'ghswarm', pic: 'ghrep', tier: L, fr: 0, fore: 1, ally: 1, own: 1, thru: 1, hard: 1, hp: 1, hp0: 1, x: m.x, y: m.y, vx: 0, vy: 0, n: 0, Q, L }); }
function stepSwarm(w, e) { const K = SWARM, c = clockOf(w), px = GAME_U.g.px; if (c === e.c) return; e.c = c; const n = e.n++; e.fr = [Math.floor(n / 4) % 3, 4, Math.floor(n / 4) % 3, 3][n % 4]; if (n >= e.Q.last[e.L]) { e.hp = 0; return; } if (n % K.beat) return;
  const here = m => firm(m) && !m.crew && Math.abs(m.x - e.x) < K.near * px && Math.abs(m.y - e.y) < K.near * px, q = [w.m, ...w.enemies.filter(q => q.ally && q.w && q.hp > 0 && q.hp < q.hp0)].find(q => q === w.m ? q.hp > 0 && q.hp < q.hpMax && here(q) : here(q.w.m)); if (!q) return;
  const h = ghHp(w, e.Q.heal[e.L]); if (q === w.m) q.hp = Math.min(q.hpMax, q.hp + h * w.dmgJ); else q.hp = Math.min(q.hp0, q.hp + h);
  if (n % K.spark === 0) blastAdd(w, 'ghspark', e.x + (rnd(w) - 0.5) * K.near * px, e.y + (rnd(w) - 0.5) * K.near * px); }
KINDS.ghswarm = { form: 'body', step: stepSwarm, box: pxBox([-16, 32, -16, 32], PXM), barY: 20 };
const ghWpn = id => [GHWPN[id.slice(0, 2)], id[2] - 1];   // 武器の名前（種類 ＋ 段。'vg1' など）→ [行, 段 0〜4]
const ghName = id => { const [Q, L] = ghWpn(id); return Q.name + (Q.mag.length > 1 ? ' ' + (L + 1) : ''); };
// 遠くの砲からの弾（支援砲撃）：画面の外の左上から、45°で真っすぐ落ちて来る（読 $C4:400C。威力は表 $E5:FE05）。callFrom：的 (x, y) へ届く弾の出る所。途中に地形があれば届かないので null。view：画面の [左, 上]（m）
function callFrom(x, y, view) { const n = Math.max(0, Math.min(x - view[0], view[1] - y)) + 1; for (let d = 0.5; d < n; d += 0.25) if (solidAt(x - d, y + d)) return null; return [x - n, y + n]; }
function callShot(w, id, [x, y]) { const [Q, L] = ghWpn(id), v = pxf(Q.v[L], GAME_U.g.px) * Math.SQRT1_2, s = { x, y, vx: v, vy: -v, life: 8, big: 0, own: 1, art: Q.art, tier: L, wd: Q.pw[L], lv: L, bl: Q.bl, p: Q.kg * v * Math.SQRT2 }; w.shots.push(s); armOut(w.m, Q.se); return s; }
const ghKg = Q => Q.kg || 2 * Q.pw[0] * GAME_U.g.hit * DMGJ / pxf(Q.v[0], GAME_U.g.px) ** 2;
// 自機の盾 4 種（主記憶 $7E7547。読＋実）：size 0 短い・1 長い（板は機体の表 GHBODY の plate）、fast 1 構えるのが速い（機体の表の guardF）。耐久は無く、止めた弾の傷は 0。原作は構える間、止まる。ここでは動ける（K の決定 2026-11-29。3 作品と同じ）
const GHSHIELD = { sh1: { name: 'シールド（短い）', size: 0, fast: 0 }, sh2: { name: 'シールド（長い）', size: 1, fast: 0 }, sh3: { name: 'シールド（短い・速い）', size: 0, fast: 1 }, sh4: { name: 'シールド（長い・速い）', size: 1, fast: 1 } };
// アーマープレート（特殊武器の欄に入れる品。耐久の計算は $C4:0CAB。読）：機体に付ける板。耐久 hp を足す。重さは、増えた耐久の割合の 1/8（レイノスの ARMOR と同じ割合。LARMOR の mass）【案】。原作に重さは無い
const GHPLATE = Object.fromEntries([96, 192, 384, 768, 1536].map((hp, i) => ['pl' + (i + 1), { name: 'アーマープレート ' + (i + 1), hp }])), PLATE_KG = 1 / 8;
// 殴っている機体の、今の動きの行（機体の表 swing）。殴っていなければ null
const ghSwing = m => { const q = m.wv?.kit === 'g' && m.wv.ws.find(q => q.sw != null); if (!q) return null; let f = Math.floor(q.sw * 60 + 1e-6); return m.P.swing.find(r => (f -= r[0]) < 0) || null; };
// 噴射のユニット（バーニア）5 種（読 $C2:E9CE）：f 噴ける長さ、pw 力（1/65536 px/f²）。機体の表 PDEF の gh は 3 番の値なので、3 番との比 tune を掛ける
const GHVERN = Object.fromEntries([[12, 0x7800], [180, 0x2900], [240, 0x2B00], [300, 0x2D00], [480, 0x2E80]].map(([f, pw], i, all) => ['ju' + (i + 1), { name: 'バーニア ' + (i + 1), f, tune: { fuelT: f / all[2][0], thrust: pw / all[2][1] } }]));
function ghArms(gear = ['vg1'], base = 0) { const slots = gear.filter(id => id && !GHSHIELD[id] && !GHPLATE[id] && !GHVERN[id]), sh = GHSHIELD[gear.find(id => GHSHIELD[id])], more = base && gear.reduce((n, id) => n + (GHPLATE[id] ? GHPLATE[id].hp : 0), 0) / base; return { kit: 'g', gear, base, fit: { hp: 1 + more, load: 1 + more * PLATE_KG, tune: GHVERN[gear.find(id => GHVERN[id])]?.tune }, slots, sh: sh ? { ...sh, hp: Infinity } : { hp: 0 }, cur: 0, use: 0, pf: [], ws: slots.map(id => { const [Q, L] = ghWpn(id); return { n: Q.mag[L], cd: 0, rel: 0, back: 0 }; }) }; }
// 面の中で拾った装備を足す（ガンハザード）。ghGear：組 gear に品 id を足した組。同じ種類を持っていれば段の高い方を残し、足しても良くならなければ元の組のまま。ghEquip：機体 m の一式に足し、足せたかを返す。持っている武器の残りの弾は変わらない
const ghSort = id => GHSHIELD[id] ? 'sh' : id.slice(0, 2);
function ghGear(gear, id) { const i = gear.findIndex(q => q && ghSort(q) === ghSort(id)); return i < 0 ? gear.concat(id) : gear[i] < id ? gear.with(i, id) : gear; }
function ghEquip(m, id) { const a = m.wv, gear = ghGear(a.gear, id); if (gear === a.gear) return false;
  const b = ghArms(gear, a.base), held = ghSort(a.slots[a.cur]), cur = b.slots.findIndex(q => ghSort(q) === held), k = b.fit.hp / a.fit.hp; b.ws = b.slots.map((q, i) => a.ws[a.slots.indexOf(q)] || b.ws[i]);
  m.hp += m.hpMax * (k - 1); m.hpMax *= k; if (k !== 1) setLoad(m, b.fit.load); Object.assign(a, b, { cur, use: cur, sh: ghSort(id) === 'sh' ? b.sh : a.sh }); return true; }
const keMG = () => 0.5 * MG.j * MG.v;   // バルカン 1 発の運動エネルギー [J]（47.0 kJ）。3 作の武器のエネルギーの物差し（試作 182）
//  反動（試作 182。ユーザーの決定 2026-12-04：威力は弾の運動エネルギーで決める。J で比べ、ゲームの数への換算は最後）
//   弾の運動エネルギー ＝ 原作の威力 × バルカン 1 発の運動エネルギー（威力 1 ＝ バルカンの威力 18 として）。反動の力積 ＝ 2 × 運動エネルギー ÷ 弾の速さ（運動量の保存）。散弾は 3 発ぶん
//   擲弾・バズーカ・ミサイル・光・D-D は炸薬などで別に決める（まだ。前の仮の値のまま）
function lwRecoil(id) { const KE1 = keMG(), v = pxf(LWPN.v[id], LY_PX), k = LWPN.k[id];
  if (LWPN.light[id]) return 0;   // 光：反動なし（試作 192）
  if (k === 'mg' || k === 'sc') return 2 * LWPN.pw[id] * KE1 / v * (k === 'sc' ? 3 : 1);
  if (k === 'gl') return LWPN.glMass * v;   // 擲弾：弾の運動量（重さは 40 mm 級の弾と同じ 40.4 kg と見た【案】）。炸薬のエネルギーは反動に入らない
  return 0; }   // バズーカ（後ろへ噴く）・ミサイル（自分で飛ぶ）・D-D・光は反動なし
// レイノスの装備：枠に入れた品の番号の並び（0 は空き）。15 SHIELD・16 ARMOR は撃つ武器でなく、耐久の品（解析 02。プ）：耐久の上限 ＝（16 ＋ 4 × ARMOR の数）× （SHIELD があれば 2）、SHIELD は自然回復も 2 倍。弾を防ぐ働きは無い
//  重さ【案】：耐久 1 につき機体の重さの 1/128。枠を全部装甲にして武器を 1 つだけ持つ時（耐久 64）でも、主噴射で浮いていられる限り（1.5 ÷ 1.375 ＝ 1.09 G）から決めた
const LARMOR = { shield: 15, armor: 16, own: 4 /* ARMOR を持てる数（表 $14188） */, base: 16, add: 4, mul: 2, heal: 2, mass: 1 / 128 };
function leynosFit(gear) { const Q = LARMOR, sh = gear.includes(Q.shield), hp = (Q.base + Q.add * gear.filter(v => v === Q.armor).length) * (sh ? Q.mul : 1); return { plate: sh, hp: hp / Q.base, heal: sh ? Q.heal : 1, load: 1 + (hp - Q.base) * Q.mass }; }
function leynosArms(gear = [1, 3, 13]) { const slots = gear.filter(v => LWPN.name[v]); return { kit: 'l', slots, fit: leynosFit(gear), cur: 0, use: 0, cd: 0, n: slots.map(id => LWPN.n[id]), rel: 0, pf: false }; }   // n：残りの弾は枠ごと（$D09A ＋ 2 × 枠。$02346。プ＋実。検証 637.1）。同じ武器を 2 つの枠に積めば、弾は 2 倍   // 始めに選べる品（得点 0 で持つ物。表 $14188）
// ── レイノス2 の武器（解析 42。任務 1 の始めの装備を原作で撃って測った）。威力は距離（近い・中・遠い）ごと、表の威力から式で出す（解析 43）──
// レイノス2 の自機の武器（解析 42・43）。pw：敵（装甲 0、種類 0 の弾）への傷 近・中・遠。傷 ＝ 四捨五入((表の威力 × 700 − 20000) ÷ 10000)（プ：$06033088、実：MG-120 で 82・33・12、MSL.45-A で 348）。
// bd：近・中の境（弾が出てからのフレーム数。a < bd[0] で近、a < bd[1] で中）。kr：反動の倍率 ＝ 表の近の威力 ÷ MG-100 の 1000（運動エネルギーの比。試作 182）
// レイノス2 の傷 1 あたりのエネルギー ＝ L2K × バルカンの威力 1 あたり（DMGJ）。ユーザーの決定 2026-12-16（weapon-scale-proposal 14.3 の案 3）：MG-100 の中の段 26 ＝ バルカン 18 にそろえる。
//  1 あたり 18 ÷ 26 × 2613 J ＝ 1809 J（試作 191 までは 18 ÷ 25 ＝ 1882 J。「MG-100 の 25」は誤りだった）
const L2K = 18 / 26;
//  ヴァルケンの敵の弾が当たった時の形（弾の処理が呼ぶ共通の当たりの処理 $82:A7F1〜A8DA の入口ごと。検証 521.1。プ＋実）：弾の欄 bl と同じ［体, 地形, 盾］の、爆発の行の名前（'' は出ない）。
//   vhit：小さい爆発と音 7E（$84:960A、絵の並び $83:8AAE）、vspark：同じ絵で音なし（$84:9604）、vglint：小さい光（$84:9659、$83:8AC0）、vmute：爆発 1 つ（$84:958A）、vdrift：弾の速さで動く爆発（$84:95A1）、v4：1 つと飛び散る 4 つ（$84:933F）
const VBL = { A7F1: ['v4', 'v4', 'v4'], A7FF: ['vhit', 'vhit', 'vglint'], A825: ['vmute', 'vmute', 'vhit'], A82B: ['vmute', '', 'vhit'], A831: ['vdrift', '', 'vdrift'], A837: [['vmute', 'v11chip'], '', 'vdrift'] };
const GAME_U = {
  v: { slug: MG.v, org: 21, g0: 0x2600 / 65536, at0: 1, warn: 64 / 256, px: PXM, fps: 60, ow: 256, oh: 224, die: [8, 243], stop: [16, 240], floatY: [40, 192], hit: 1, en: 1, iframe: { rows: [[0, 24]], sum: 1 }, keep: [144, 136, 8], away: [176, 152, 8], slots: 10, fxN: 33, mine: 6, fell: { _: 'v8', mech: ['shed', 'v8'] /* 人型 $82:A376・A382 */, saucer: 'v4' /* $82:A9C7 */, box: 'one' /* $82:E0CB。検証 518.2 */ }, bl: VBL.A7FF, smoke: 'vjets', foot: 'vfoot', lit: 'vmuz', down: { blasts: [[33, ['shed', 'v8', 'lostarm']]], gone: 33, pace: 1 / 2 }, roll: '2d', score: 10 },
  l: { slug: pxf(LWPN.v[1], LY_PX), org: 16, score: 1, g0: 0x1587 / 65536, at0: 1, se: '01', lit: 'lmuz', down: { blasts: [[0, 'lydown'], ...[8, 24, 40, 56].map(f => [f, 'lydownq'])], gone: 80, still: 1 }, warn: 7 / 16, px: LY_PX, fps: 60, ow: 320, oh: 224, stop: [26, 299], floatY: [21, 166], hit: 18, en: 18, iframe: { rows: [] }, keep: [192, 120, -24], away: [208, 376, -24], slots: 10, mine: 10, fell: { _: 'lyd' } },
  l2: { org: 0, floatOrg: -5, g0: 3 / 16, down: { blasts: Array.from({ length: 13 }, (_, k) => [12 * k, 'l2down']), gone: 50 }, roll: '72', burn: '71', stay: 7, at0: 0, warn: 12 / 64, px: L2_PX, fps: 60, ow: 320, oh: 224, hit: L2K, en: L2K, iframe: { rows: [[200, 17], [50, 9]] }, keep: [480, 336, 0], away: [1000, 500, 0], slots: 32, fell: { _: 'one' }, chip: { pic: 'l2chunk', tail: 'l2trail', one: 4, v: 4, life: 60, kinds: 4, half: 4, spin: 6 }, gait: { jump: '10', land: '11', hard: '12', dash: '31', cap: 6, up: 1, min: 0.1 } },
  g: { slug: pxf(13, PXM), org: 20, shelf: 1 /* 落ちる弾は、下から抜けられる床に上から当たる（読 $C3:2199・$C3:245E） */, g0: 0x2600 / 65536, at0: 0, warn: 64 / 256, alarm: ['18', 32] /* 測 */, px: PXM, fps: 60, ow: 256, oh: 224, stop: [8, 247] /* 面 4-5C で左右に押し続けた。測 */, floatY: [32, 216] /* 面 8-5 で上下に押し続けた。測 */, hit: 18 / 16, en: 18 / 16, iframe: { rows: [] }, keep: [144, 136, 8], away: [176, 152, 8], slots: 10, mine: 10, fell: { _: 'ghburst' }, fellMid: 1, bl: ['ghhit', 'ghflashq', 'ghflashq'], se: '19', burn: '11', roll: '12', down: { blasts: [[0, 'ghruin']], gone: 1, pace: 0.25 } /* 体はすぐ消え、世界が 1/4 の速さになって爆発が続く（実：ghdown.py） */ } };   // 作品の単位（setGame。上の newWorld のあとの説明）。iframe：傷のあとの無敵の行（loseJ。レイノスは無し：実機で 1 f あけて次の傷を受けた。検証 17.1。実）
// 原作の自機の位置の、世界での高さ：立ち姿の足の裏から、作品の欄 org（px）だけ上の点（ヴァルケンの $14F0 は床の 21 px 上、レイノスの物の中心は 16 px 上、レイノス2 の物の位置は足もと）。
//  試作の体の点 m.y は重心で、機体ごとに高さが違う。画面の送り・始めの位置・自機の縦を見る原作の決まりは、どれもこの点を使う（設計の見直し 168）
// レイノス2 の無重力姿勢は同じ基準点に対して胴・腕・銃がそろって 5 px 高い。
// 重心と関節を保ち、原作の座標を読む基準点だけを下げる（l2gunpose.py）。
const origY = (m, sole = m.y - (m.P.hStand - m.P.hip[1])) => {
  const u = GAME_U[WORK];
  const offset = !G && m.P.l2Arm && u.floatOrg != null ? u.floatOrg : u.org;
  return sole + offset * u.px;
};
// 物（敵・味方・仕掛け）が撃つ弾を出す道はここ 1 つ（設計の見直し 76）。at・v は世界の m・m/s、dmg は作品の威力。欄 o：own（味方の弾）、art（絵の名前。無ければ飛び方 mv の名前か、その面のふつうの弾の絵：page.html の shotPic。前に own の絵があれば味方はそちら）・mir（絵の返し [左右, 上下]）、life（原作に命の決まりがある弾の秒）、飛び方・当たり方の欄。
//  life の 8 秒は、画面を持たない試験場で弾が残り続けないための限り（面では先に shotGone で消える）。foeShot：速さを原作の px／フレームで渡す形（上が正。画面が流れる面では、画面に対する速さ）
// 欄 se：撃つ音（原作の音の番号）。出すと出来事 ['se', 番号] が 1 つ出る。渡さなければ作品のふつうの弾の音（GAME_U の欄 se。レイノスの 01：弾を作る $E838・$E87E が必ず頼む。検証 417.3。プ＋実）、null は音の無い弾
// 欄 lit：銃口の光の絵（その場に 1 回出て消える飾り。出来事 ['pic', x, y, 絵の名前, 欄]）。渡さなければ、まっすぐ飛ぶ銃の弾（gunShot。自分で動く物・落とす物・はねる物でない弾）が作品のふつうの光（GAME_U の欄 lit。レイノス $E9AE、ヴァルケン $84:961C。検証 555.3。プ＋実）を出す。音とは別（試作 601）
const gunShot = o => !(o.mv || o.hom || o.grav || o.acc || o.ax || o.bnc || o.free);
const muzLit = (w, x, y, lit, o) => { if (lit) w.m.ev.push(['pic', x, y, lit, o]); };
//  弾の重さ：物が撃つ弾は、その作品の自機の標準の銃の弾と、威力あたりの重さが同じ（標準の速さ GAME_U の slug で飛べば、威力の分の運動エネルギーになる重さ）。
//   それより遅い弾の威力の残りは、炸薬が出すと見る。重さや運動量・エネルギーを自分で持つ弾（レイノス2・投げる岩）と光は、それを使う
//  欄 by：撃った物。機体（w）か車（car）なら、弾が得た運動量と同じ大きさで逆向きの反動を、弾の出る所で受ける
const slugKg = (w, dmg) => 2 * dmg * w.dmgJ / GAME_U[w.game].slug ** 2;
function recoil(w, by, q) { const v = Math.hypot(q.vx, q.vy); if (!v || !by.w && !by.car) return;
  const kg = shotP(w, q, v) / v, b = by.w ? by.w.m : by; shove(by, q.x, q.y, kg * (b.vx - q.vx), kg * (b.vy - q.vy)); }
function shotOut(w, x, y, vx, vy, dmg, o) {
  const { se, by, lit = gunShot(o || {}) ? GAME_U[w.game].lit : null, ...q } = Object.assign({ x, y, vx, vy, life: 8, own: 0, dmg, out: 1 }, o);
  if (GAME_U[w.game].slug && !q.light && q.kg == null && q.E == null) q.kg = slugKg(w, dmg);
  w.shots.push(q); if (by) recoil(w, by, q);
  muzLit(w, x, y, lit, { mir: q.mir, own: q.own, v: [vx, vy] }); seOut(w.m, se === undefined ? GAME_U[w.game].se : se); return q; }
function foeShot(w, x, y, vx, vy, dmg, o) { const V = gameUnits(w.game).vpf; return shotOut(w, x, y, vx * V + (w.refVx || 0), vy * V, dmg, o); }
// 作品の単位の表から、原作の値（px・フレーム）を物理の値へ直す数を作る（段階 3-3。換算の元はこの表だけ）。px：1 px の長さ [m]、fps：原作の 1 秒のフレーム数、vpf：1 px／フレーム ＝ 何 m/s。
//  ow・oh：原作の出力の画面の大きさ（px）。page.html の画面（OW・OH）はここから引く。見える世界の広さ（page.html の VW・VH）は、選んでいる武器の倍率で決まる（cam.js の LENS・look。検証 17.2・22・28 章。試作 240）
//  stop：自機が止まる画面の端 [左, 右]（胴の中心。px。game.js の sides）。die：自機がやられる画面の端 [横がこれより左, 縦がこれ以上]（px。game.js の offScreen）
//  keep：弾（敵・味方・自機）が居られる範囲 [横, 縦, 縦のずれ]（画面の中心からの px。縦は下が＋。この外に出た f に消える）。3 作品とも原作の決まり（プ）：ヴァルケン 箱 $83:9678（横 −16〜272・縦 −16〜256。$82:A8E2）、
//   レイノス $749C（横 −32〜352・縦 −32〜208）、レイノス2 $060208A4（中心から 480・336。見える広さが変わっても同じ）。slots：敵の弾が同時に居られる数（埋まっている間に出した弾は出ない）：
//   ヴァルケン $84:81AE（$1286〜$14CA）、レイノス $BB18（$AE78〜$B030）、レイノス2 は物体 128〜159（検証 299）
//  stay：倒れた体が残る f（stayBody。物の欄 stands があればその f、その場に立ったまま。無ければ残らない。レイノス2 だけ：$06034EC8・$06034F18 とも数え 6 から。検証 457.3）
//  away：物（敵・味方）が居られる範囲。形は keep と同じ。この外で消えるのは、原作でこの範囲を見る処理を呼ぶ物だけ（下の awayGone を呼ぶ物）。3 作品とも原作の決まり（プ＋実。レイノスの縦はプ。検証 125・315・353 章）：
//   ヴァルケン 箱 $83:9660・$83:9670（横 −48〜303・縦 −32〜271）、レイノス $BBBC（横 −48〜367・縦 −288〜463。32 の処理が呼ぶ）、レイノス2 $06032D00（中心から 1000・500）
// 見えている範囲 [左, 右, 下, 上]（世界の m）。面の進行の係の画面（w.st の camL・camT：地図の px で縦は上から、H：世界の高さ 0 の地図の縦、X0：世界の横 0 の地図の横、vw・vh：倍率で広さが変わる時の広さ）から。画面を持たない世界は null
//  見えている範囲は、拡大縮小をした窓 s.see（cam.js の look）。面が広さを決めた画面は枠 frameOf。spill：窓が、枠のまん中に置いた原作の広さ coreOf からはみ出した分 [左, 右, 上, 下]（px。0 以上）：弾と物の居られる範囲は、この分だけ広がる
function frameOf(w) { const s = w.st, u = GAME_U[w.game]; if (!s || !u || s.camL == null) return null;
  const L = (s.camL - s.X0) * u.px, T = (s.H - s.camT) * u.px; return [L, L + (s.vw || u.ow) * u.px, T - (s.vh || u.oh) * u.px, T]; }
function viewOf(w) { const s = w.st, q = s && s.see; if (!q || s.camL == null) return frameOf(w); const { px } = GAME_U[w.game], L = (q[0] - s.X0) * px, T = (s.H - q[1]) * px; return [L, L + q[2] * px, T - q[3] * px, T]; }
const coreOf = w => { const v = frameOf(w); if (!v) return null; const { ow, oh, px } = GAME_U[w.game], x = (v[0] + v[1]) / 2, y = (v[2] + v[3]) / 2, a = ow / 2 * px, b = oh / 2 * px; return [x - a, x + a, y - b, y + b]; };   // 枠のまん中に置いた、原作の広さの画面
const spill = (s, { ow, oh }) => { const q = s && s.see; if (!q) return [0, 0, 0, 0]; const l = s.camL + ((s.vw || ow) - ow) / 2, t = s.camT + ((s.vh || oh) - oh) / 2; return [l - q[0], q[0] + q[2] - l - ow, t - q[1], q[1] + q[3] - t - oh].map(d => Math.max(0, d)); };
// 弾の枠。敵の側（own 偽）は slots、自機の側（own 真。レイノスの味方の弾と光も同じ枠）は mine：ヴァルケン 6（$112A〜$1285。$84:8197）、レイノス 10（$ACC0〜$AE77。検証 321.1）。埋まっている間は撃てず、弾も力も減らない（プ）。
//  レイノス2 の自機の弾は、武器の行の置き場 bank ごと（下の L2BANK）。free：原作で別の枠に居る物（数えない）。画面の無い試験場は、弾が画面の外で消えない（shotGone）ので枠も無い。shotFree：空きの数。shotRoom：空きがあるか（敵の機体は、空きが無い間は引き金を引かない。反動だけが残らないように）
//  shotLoad：弾の並びがふさぐ枠の数。重力で落ちる弾は、本物の重力では原作の 1/airK 倍の間飛ぶ。同じ間で出しても枠が原作より先に埋まらないように、1 つを airK 枠と数える（出せる数の割合が原作と同じになる。試作 645）
const shotLoad = L => L.reduce((n, q) => n + (q.grav ? airK(q.g0) : 1), 0);
const inSlot = own => q => !!q.own === own && !q.free, shotSlots = (w, own) => viewOf(w) && GAME_U[w.game][own ? 'mine' : 'slots'] || Infinity, shotFree = (w, own) => Math.max(0, shotSlots(w, own) - shotLoad(w.shots.filter(inSlot(own)))), shotRoom = (w, own) => shotFree(w, own) > 0;
// 弾の居られる範囲の外か。弾の欄 box：ほかの箱を使う弾（画面の px [左, 右, 上, 下]。右と下の端は含まない）。null は画面では消えない弾。
//  rim：見えている範囲の外へこの px だけ出ると消える弾（範囲は倍率で変わる）。レイノス2 の自機の弾（L2RIM）
const offBox = (v, px, K, x, y, D) => { const a = (x - (v[0] + v[1]) / 2) / px, b = ((v[2] + v[3]) / 2 - y) / px - K[2]; return a < -K[0] - D[0] || a > K[0] + D[1] || b < -K[1] - D[2] || b > K[1] + D[3]; };   // 画面の中心からの範囲 K（keep・away の形）の外か
// 物が、居られる範囲 away の外か。計画を持つ物は計画の位置で見る（体は計画に遅れ、地図の端で止まることもある。試作 349）
// 噴射の無い物体の 1 拍（機体から離れた部品、倒れた機体の残骸）：重さで落ち、床に着いたら床の摩擦で止まる。lo：位置から下の端まで [m]。摩擦は機体の足と同じ値【案】
//  g0：落ちる重さ（m/s²）
function looseStep(o, lo, dt, g0 = G) { o.vy -= g0 * dt; o.x += o.vx * dt; o.y += o.vy * dt; const g = groundAt(o.x, o.y - o.vy * dt, o.heavy ? true : null) + lo; if (o.y > g) return false; o.y = g; o.vy = 0; const d = B.mu[1] * G * dt; o.vx = Math.abs(o.vx) < d ? 0 : o.vx - Math.sign(o.vx) * d; return true; }   // 着いている間は true
// 点 (x, y) からいちばん近い、地形の表面までの距離と、そこから点へ向かう法線：[距離, 横, 上]（中に入っていれば距離は負）。near より遠ければ null。すり抜け足場は見ない
function nearTerr(x, y, near) {
  let best = null;
  for (const r of near < COL ? rectsAt(x) : SOLIDS.concat(MAP)) {
    if (r[4] || x < r[0] - near || x > r[1] + near || y > r[2] + near || y < Math.min(r[3], r[8] ?? r[3], r[9] ?? r[3]) - near) continue;
    const c = [[r[0], topOf(r, r[0])], [r[1], topOf(r, r[1])], [r[1], botOf(r, r[1])], [r[0], botOf(r, r[0])]];
    let q = null, out = false;
    c.forEach(([ax, ay], i) => {   // 時計回りの 4 辺。外向きの法線は進む向きの左
      const [bx, by] = c[(i + 1) % 4], L = Math.hypot(bx - ax, by - ay); if (!L) return;
      const ux = (bx - ax) / L, uy = (by - ay) / L, side = (y - ay) * ux - (x - ax) * uy, t = clamp((x - ax) * ux + (y - ay) * uy, 0, L);
      const dx = x - ax - ux * t, dy = y - ay - uy * t, d = Math.hypot(dx, dy);
      if (side > 0) out = true;
      if (!q || d < q[0]) q = d > 1e-9 && side > 0 ? [d, dx / d, dy / d] : [d, -uy, ux];
    });
    if (!q) continue;
    if (!out) q[0] = -q[0];
    if (q[0] < near && (!best || q[0] < best[0])) best = q;
  }
  return best;
}
// 転がる丸い物の 1 拍。o.om は左回りを正とする角速度。b：{ r 半径 m, e 反発係数, mu 摩擦係数, k 慣性モーメント ÷ mr²（省くと一様な円板の ½）, shelf 1 なら、落ちる間は下から抜けられる床にも上から当たる }
//  触れるまで放物線で進め、触れた時に面から力積を受け、残りの時間を続ける。力は重さと面からの力だけなので、力学的エネルギーは増えない。
//  触れる速さが 1 拍の重さで付く速さより遅ければ跳ねず、残りの時間は面に載って転がる（滑る）。跳ね返った回数を返す
function ballStep(o, dt, b) {
  const k = b.k ?? 0.5; let ax = 0, ay = -G, al = 0, hits = 0;
  const at = t => [o.x + (o.vx + ax * t / 2) * t, o.y + (o.vy + ay * t / 2) * t];
  const seat = (x, y, y0) => { const q = b.shelf && shelfAt(x, y0 - b.r + SEAM, y - b.r); if (!q) return null; const k = slopeOf(q), c = flatOf(q); return [0, -k * c, c]; };
  const hit = t => { const p = at(t), n = nearTerr(...p, b.r) || seat(...p, o.y); return n && (o.vx + ax * t) * n[1] + (o.vy + ay * t) * n[2] < -1e-6 ? n : null; };
  for (let left = dt, i = 0; left > 1e-9 && i < 8; i++) {
    let t = left, n = hit(t);
    if (n) for (let lo = 0, j = 0; j < 16; j++) { const mid = (lo + t) / 2, q = hit(mid); if (q) { t = mid; n = q; } else lo = mid; }
    [o.x, o.y] = at(t); o.vx += ax * t; o.vy += ay * t; o.om += al * t; left -= t; ax = al = 0; ay = -G;
    if (!n) break;
    const [, nx, ny] = n, tx = ny, ty = -nx, vn = o.vx * nx + o.vy * ny, slip = o.vx * tx + o.vy * ty + o.om * b.r;
    const push = (jn, js) => { const jt = clamp(-js / (1 + 1 / k), -b.mu * jn, b.mu * jn); return [jn * nx + jt * tx, jn * ny + jt * ty, jt / (k * b.r)]; };   // 面に垂直な力積 jn と、滑り js を止める摩擦（質量で割った値）
    if (-vn > G * dt) { const [jx, jy, jo] = push(-(1 + b.e) * vn, slip); o.vx += jx; o.vy += jy; o.om += jo; hits++; continue; }
    o.vx -= vn * nx; o.vy -= vn * ny;
    if (left > 1e-9 && ny > 0) { const [jx, jy, jo] = push(G * ny * left, slip - G * ty * left); ax = jx / left; ay += jy / left; al = jo / left; }
  }
  return hits;
}
// 離れて落ちる物 w.loose（{ art：絵の名前, x, y, vx, vy, lo, face, burst：地面に着くか、命 life が尽きると、この形（BLASTS・BLAST の行の名前）で爆発して消える（無ければそこに残る。down：着いてからの f）, heavy：すり抜け足場では止まらない（足場を突き破る重い物） }。自機から離れた部品と、撃たれて落ちる残骸 wreckOf）：当たりは無い。消えるのは、物が居られる範囲（GAME_U の away）を出た時（欄 keep の物は消えない：面の進み方が待っている体と、自分で行き先を持つ物。検証 464.3）
//  描くだけの小さい物もここに置く（出すのは fleck 1 つ）。欄：life 残りの秒（尽きると消える）、run 毎 f 次のコマ、hop 初めて床に着いた時に跳ね返る割合（2 度目で消える）、light 軽くて、まわりの空気 w.air といっしょに動く物、skid 床に着いてから流れる速さ m/s（fly の物だけ）、fly［横, 上］m/s²：火や煙の絵で、重さの無い演出。決まった加速で進む
// 水面（世界の欄 w.sea ＝ { y 水面の高さ, at [[左, 右]…] } m。水のある面だけ）：inSea は点が水の中か、splash は水面に上がる水しぶき 1 つ（big：大きい方（爆発する弾と、機体。レイノス $7720・$779A））
const inSea = (w, x, y) => !!w.sea && y < w.sea.y && w.sea.at.some(q => x > q[0] && x < q[1]);
function splash(w, x, big) { w.m.ev.push(['pic', x, w.sea.y, w.sea.pic || (big ? 'lsplashb' : 'lsplash')]); }
const wetStep = (w, m) => { const on = inSea(w, m.x, footAt(m)); if (on !== !!m.wet) { m.wet = on; splash(w, m.x, 1); } };   // 足が水面を越えた時の水しぶき
//  潜れる水（欄 lift・drag のある水面。無い水面は、しぶきだけ）：沈んだ割合だけ、体が押しのけた水の重さ（体の重さの lift 倍）が体を軽くし、水の抵抗が速さの 2 乗で止める（drag：1 m あたり。まわりの気流 w.air と同じ道で、胴と足に働く）。弾は、水面で止まらずに進む
const sunkIn = (w, m) => w.sea && w.sea.lift && inSea(w, m.x, footAt(m)) ? clamp((w.sea.y - footAt(m)) / m.P.hStand, 0, 1) : 0;
function stepLoose(w, dt) { const met = []; w.loose = w.loose.filter(o => { const end = () => { if (o.burst) blastAdd(w, o.burst, o.x, o.y, { of: o, wreck: 1 }); return false; }; if (o.life != null && (o.life -= dt) <= 0) return end(); if (o.run) o.fr = Math.floor((o.age = (o.age || 0) + dt * 60) * o.run);
  if (o.spin) o.th += o.spin * dt;   // 回る速さ rad/s（出た時のまま。力を受けないので変わらない）
  if (o.touch && solidAt(o.x, o.y)) return !met.push(o);   // 地形に触れた所に、飾りの行 touch を 1 つ置いて消える（見えない風など）
  if (o.light || o.fly) { const a = w.air, f = o.fly; if (f) { o.vx += f[0] * dt; o.vy += f[1] * dt; } else { o.vx = a ? a.vx : 0; o.vy = a ? a.vy : 0; } o.x += o.vx * dt; o.y += o.vy * dt;
    if (o.skid && o.vy <= 0) { const g = groundAt(o.x, o.y - o.vy * dt + Math.abs(o.skid) * dt) + o.lo; if (o.y < g) { o.y = g; o.vy = 0; o.vx = o.skid; } }   // 床に着いた煙は、床にそって流れる
    if (o.burst && o.lo != null && solidAt(o.x, o.y - o.lo)) return end();
    return o.keep || !awayGone(w, o); }
  const v = o.vy, on = looseStep(o, o.lo, dt, G); if (on) o.down = (o.down || 0) + dt * 60; if (on && o.burst) return end(); if (on && o.hop != null) { if (!o.hop) return false; o.vy = -v * o.hop; o.hop = 0; seOut(w.m, o.se); } return o.keep || !awayGone(w, o); });
  for (const o of met) trail(w, o.touch, 0, o.x, o.y); }
// 描くだけの小さい物を 1 つ出す：絵 pic、[横, 縦] の半分 [m]、位置、命 life f（省くと、居られる範囲を出るまで）、ほかの欄 q。居られる範囲の外では出さない
//  散らばりは遊びの乱数 rnd を使わず（出しても遊びが変わらないように）、出した数から作る並び scatter（0〜1 の、偏りの少ない数 5 つ）で決める
//  向き：省くと、絵は描いたまま（face −1。敵の絵と同じ決まり）
//  動き：下の端 lo を渡した物は、重さで落ちて床に着く。light は空気といっしょに、fly は決まった加速で。どれも無ければ、出た時の速さのまままっすぐ進む
function fleck(w, pic, half, x, y, life, q = {}) { const fxN = q.fxN ?? (pic ? 1 : 0); if (fxN && !fxFree(w)) return false; const o = { pic, fxN, fr: 0, face: -1, th: 0, hb: pxBoxes(half, 1), x, y, vx: 0, vy: 0, ...(life && { life: life / 60 }), ...(q.lo == null && !q.light && { fly: [0, 0] }), ...q }; if (o.keep || !awayGone(w, o)) w.loose.push(o); return o; }   // 置いた物を返す。飾りの枠に空きが無ければ置かず、偽を返す
function scatter(w) { const n = w.scatN = (w.scatN || 0) + 1; return [0.7548777, 0.5698403, 0.4142136, 0.6180340, 0.7320508].map(q => n * q % 1); }
// 決まった間ごとに置く飾り（尾・煙・火の粉）は、行 1 つで書く。原作のヴァルケンの共通の処理 $84:9D33 の行と同じ形（検証 504.3）を、3 作品で使う（設計の見直し 124）。
//  行の欄（単位は作品の px と f。縦は上が ＋）：pic 絵、every 何 f ごとか（無ければ毎 f）、on その中の何 f 目か（並びなら、そのどれでも。無ければ 0）、r 絵の半分、x・y ずれ、vx・vy 速さ、a［横, 縦］加速、life 命の f（0 は居られる範囲を出るまで）、run 1 f に送るコマ、
//   a 加速［横, 上］px／f²、g 1：重さで落ちる（a の代わり）。世界の重力で原作と同じ弧を描くように、出る速さとコマの進みは airK 倍、命は 1/airK 倍、飾りの枠は airK 個ぶん。g0：場面と別の自分の重さ px／f²、
//   fr 絵の種類の数（散らばりで 1 つ選ぶ）、flip 1：左右を散らばりで返す・2：上下も返す、in 1：ずれた所から元の点へ集まって消える、stop 1：横の速さが命の終わりに 0 になる、ride 1：勝手に進む画面といっしょに動く（速さは画面に対するもの。面の状態の欄 scroll m/s を足す）、tail 引く尾（TRAIL の行の名前）、way 1：絵の左右を、引く物の進む向きにそろえる、se 置く時の音、ほかの欄（lo 下の端 px（a といっしょに書くと、床では止まらず、burst があれば当たって爆発する）・burst・hop・light）は fleck と同じ意味
//   x・y・vx・vy は、数 1 つ（決まった値）・[下, 上]（その間で散る）・{ of: [値…] }（並びの 1 つ）
//  trail(w, 行, n, x, y, q)：数え n が行の間に当たれば、点 (x, y) [m] から 1 つ置く。q：fleck へ渡す、その時だけの欄
//  煙と火は空気の中の物なので、出た時の速さに空気の速さ w.air を足す（画面といっしょに進む ride、点へ集まる in、重さで落ちる物 lo は別）
const airOn = (w, o, V = 1) => { if (w.air) { o.vx += w.air.vx / V; o.vy += w.air.vy / V; } return o; };
function trail(w, R, n, x, y, q = {}) { if (![].concat(R.on || 0).includes(Math.floor(n) % (R.every || 1))) return; const { px, fps } = GAME_U[w.game], V = px * fps, u = scatter(w), at = (v, t) => v === undefined ? 0 : typeof v === 'number' ? v : v.of ? v.of[Math.floor(t * v.of.length)] : v[0] + (v[1] - v[0]) * t;
  const dx = at(R.x, u[0]), dy = at(R.y, u[1]), k = R.g ? airK(R.g0) : 1, [ax, ay] = R.g ? [0, -G / (V * fps)] : R.a || [0, 0], life = R.in && ax ? Math.sqrt(-2 * dx / ax) : R.life && R.life / k, h = u[4] * (R.fr || 1) % 1 /* 絵の種類と別に散る向き */; let vx = at(R.vx, u[2]) * k, vy = at(R.vy, u[3]) * k; if (R.in) { vx = ax ? 0 : -dx / life; vy = -dy / life; }
  const o = { puff: 1, ...(R.tail && { tail: R.tail }), ...(R.run && { run: R.run * k }), ...(R.g && R.pic && { fxN: k }), ...(R.fr && { fr: Math.floor(u[4] * R.fr) }), ...(R.light && { light: 1 }), ...(R.flip && { face: h < 0.5 ? 1 : -1, ...(R.flip === 2 && h * 2 % 1 < 0.5 && { th: Math.PI }) }), ...(R.hop !== undefined && { hop: R.hop }), vx: vx * V + (R.ride ? w.st.scroll || 0 : 0), vy: vy * V,
    ...(R.burst && { burst: R.burst }), ...(R.lo !== undefined && { lo: R.lo * px }), ...((R.lo === undefined || R.a) && !R.light && { fly: [(R.stop ? -vx / life : ax) * V * fps, ay * V * fps] }), ...q }; if (!R.ride && !R.in && o.lo == null) airOn(w, o);
  if (fleck(w, R.pic, [R.r * px, R.r * px], x + dx * px, y + dy * px, life, o) && R.se) seOut(w.m, R.se); }
// 飛びちるかけら（表 GAME_U の欄 chip。レイノス2 $06036E08・$06036E00。プ。試作 543・544）を 1 つ：元の速さに、横は両側へ・縦は上へ v px／f までを足す。無重力では縦も両側へ。
//  life f で終わり、地面に着いても消える。kinds：絵の種類。tail：引く煙。row：表とちがう欄だけ（割れた岩のかけら：絵 pic・送る速さ run（コマ／f）など）。散り方は飾りなので scatter の数 3 つから
function chipOf(w, x, y, vx, vy, tail, [a, p, q] = scatter(w), row) { const { px, chip } = GAME_U[w.game], K = { ...chip, ...row }, V = px * 60, up = G === 0 ? 2 * p - 1 : 0, r = K.half * px;
  fleck(w, K.pic, [r, r], x, y, K.life, { fr: Math.floor(q * K.kinds), lo: r, hop: 0, tail, run: K.run, spin: -K.spin / 1024 * 2 * Math.PI * GAME_U[w.game].fps, vx: vx + (2 * a - 1) * K.v * V, vy: vy + (q * K.kinds % 1 + up) * K.v * V }); }
// ふつうの爆発（絵の指定 art の無い行）からは、one 回に 1 回、煙を引いて飛ぶ
function chipBoom(w, b) { const K = GAME_U[w.game].chip, V = b.px * 60; if (!K) return; const [a, p, q] = scatter(w); if (p * K.one < 1) chipOf(w, b.x, b.y, b.vx * V, b.vy * V, K.tail, [a, p * K.one, q]); }
// 飛ぶ物の尾：弾の絵の名前（弾 w.shots・離れた物 w.loose の art。無い弾は飛び方 mv）か、物の欄 tail → 飾りの行。毎 f trails が、いま居る所に置く
//  行の欄（上のほかに）：back 出る所を、進む向きの何 px 後ろに置くか、away 進む向きと反対へ動く速さ、jet 噴く機体（自機は作品の欄 smoke、敵は物の欄 smoke）の主噴射の口から噴射の向きへ出る速さ、skid 床に着いてから、機体の後ろへ床にそって流れる速さ、vac 宇宙の任務（面の状態の欄 vac）での絵、swing 32 f ごとに横へ行き来する px
//  ヴァルケンの跡は $84:9AAD・$84:8BAA。レイノス2 の誘導弾の煙はその場に残る：自機（l2w18〜1A。$06021B0A。検証 391.2）は 4 f と 3 f を交互に、敵（l2msl〜l2msl2。$06036660）は 4 f ごとに置く。敵の後ろの長さは、絵を置く台本 $0603677C が、物の位置（煙の出る所）から絵を前へ出す px（どれもプ＋実）。レイノスの落ちる残骸（$53C4・$57DC・$3376）は、まん中と swing px 右を行き来する。レイノスの MISSILE は煙を出さない（$7072。プ）
const L2SMOKE = { pic: 'l2smoke', vac: 'l2smokeb', r: 8, every: 7, on: [0, 4], life: 14, run: 1 }, L2SMOKE4 = { ...L2SMOKE, every: 4, on: 0 }, LSMOKE = { pic: 'lsmoke', r: 16, every: 8, life: 12, run: 1 };
//  ヴァルケンの敵の弾と護衛の行は $83:9D02・9D14・A474・CD74・9CB2・A7B6（検証 504.2・505.3。数えは場面の時計）。護衛 v8esc は、時計 128 f のうち前の 64 f だけ引く
const TRAIL = { v1: { pic: 'v1tail', r: 8, every: 4, on: 1, life: 14, run: 0.5 }, v1aim: { pic: 'v1aimtail', r: 8, every: 4, on: 1, life: 14, run: 0.5 }, mis7: { pic: 'vlaunch', r: 8, every: 8, on: 3, x: 10, vx: 1, life: 40, run: 0.5 }, v17gun: { pic: 'v17tail', r: 8, every: 16, on: 5, life: 20, run: 0.5 },
  bpod: { pic: 'vlaunch', r: 8, every: 4, on: 1, x: 33, vx: 2.8125, life: 40, run: 0.5 }, v8esc: { pic: 'vlaunch', r: 8, every: 128, on: [2, 10, 18, 26, 34, 42, 50, 58], y: -10, vy: -2, life: 20, run: 1 },
  vfire: { pic: 'vnaptail', r: 16, every: 2, x: [-32, 31], y: [-32, 31], life: 16, run: 1, se: '53' } /* 燃えながら落ちる物（$84:9483）：場面 8 の護衛、ステージ1 の最後の敵の付属物（$82:AC07）、場面 11 の飛ぶボス（$82:D062） */, v8drop: { pic: 'vnaptail', r: 16, every: 4, life: 16, run: 1, se: '06' },   // 場面 8 の、落ちる護衛の残骸と、外れた部品（検証 520.2。プ＋実。音は画面が 4 f に 1 回にまとめる）
  ghmis: { pic: 'ghpuff', r: 8, every: 4, on: 1, life: 12, run: 1 }, ghurn: { pic: 'ghpuff', r: 8, every: 4, on: 1, life: 12, run: 1 }, ghcask: { pic: 'ghpuff', r: 8, every: 4, on: 1, life: 12, run: 1 }, ghpod: { pic: 'ghpuff', r: 8, every: 8, on: 1, life: 12, run: 1 },   // ガンハザードのホーミング（4 f おき）とポッド（8 f おき。$C1:BBA3）の煙。その場に残る（実）
  ghshell: { pic: 'ghebb', r: 8, every: 4, on: 1, life: 12, run: 1 }, ghvls: { pic: 'ghpuff', r: 8, every: 4, on: 1, life: 12, run: 1, back: 24 }, ghfmis: { pic: 'ghpuff', r: 8, every: 4, on: 1, life: 12, run: 1 }, ghtubm: { pic: 'ghpuff', r: 8, every: 8, on: 1, life: 12, run: 1 }, ghrocket: { pic: 'ghpuff', r: 8, every: 4, on: 1, life: 12, run: 1 }, ghspit: { pic: 'ghspt', r: 12, every: 8, on: 0, away: -1.25, life: 16, run: 1 },   // 敵の誘導弾の煙と、丸い弾の火の粉（8 f おきに出て、弾の半分の速さで付いていく。$C4:1C01）
  ghmina: { pic: 'ghpuff', r: 8, every: 8, on: 6, life: 12, run: 1 },   // マインの、着くまでの煙：6 f 目から 8 f おき（実）
  ghbaz: { pic: 'ghring', r: 24, every: 1024, on: [1, 3, 5, 7, 9, 11, 13], life: 8, run: 1, way: 1 },   // バズーカの後ろに広がる煙の輪：始めの 14 f だけ、2 f おき（$C1:BD77。実：7 組）
  ghbnc: { pic: 'ghbnt', r: 8, every: 2, on: 1, life: 8, run: 1 },   // バウンスショットの跡（2 f おき。実）
  ghtlow: { pic: 'ghpuff', r: 8, every: 4, x: [-16, 15], y: [-5, 26], vy: 2, life: 12, run: 1 }, ghtburn: { pic: 'ghfire', r: 16, every: 8, x: [-60, 58], y: [-32, 14], life: 20, run: 1 },   // 面 7-2 のトラック：耐久が残り 1/8 を切ると煙、尽きると荷台の火（読 $C4:F77A・F78B）
  ghcall: { pic: 'ghfire', r: 16, every: 4, on: 1, life: 20, run: 1 }, ghsalvo: { pic: 'ghfire', r: 16, every: 4, on: 1, life: 20, run: 1 },   // 面 3-2 のヘリが呼ぶロケットと、支援砲撃の弾（$C1:D960、効果 $C2:E1AE）の跡の火の玉：4 f おきに 1 つ、その場で膨らんで消える（実）
  ghnap: { pic: 'ghfire', r: 16, every: 14, on: 1, life: 20, run: 1 },   // ガンハザードのナパームの通った跡の炎：原作は 35 px おき（7 px／f で 5 f ごと。実）。弾は airK 倍の速さで飛ぶので 14 f ごと
  vmis: { pic: 'vmistail', r: 8, every: 2, away: 3, life: 12, run: 1 }, vnap: { pic: 'vnaptail', r: 16, every: 2, x: [-16, 16], y: [-16, 16], life: 16, run: 1 },
  v16suit: { pic: 'v16shot', r: 8, every: 32, vx: -4, life: 0, ride: 1, se: '37' }, v16fire: { pic: 'v16spark', r: 8, every: 4, x: [-32, 31], y: [-32, 31], vx: -2, life: 16, run: 0.25, ride: 1 },   // 場面 16 の、漂う機体の弾（$84:F8BF）と、落ちる残骸の炎（$82:FB80。原作は 1 f に 1 つずつ頼み、物の枠が空いた時だけ出る。実機で 1 つの炎のまわりに 3〜4 つ → 4 f に 1 つ）
  // 傷ついた艦が落ちる間の煙と炎（$83:C59A・C5BC。$82:D1F6・D864・D88E。検証 504.2・505.3。プ＋実）。速さは地面に対するもの。乗り物の表 ENTER の欄 wake と、場面 6（src/vscene.js の ride6）が置く。
  shipsmoke: { pic: 'silofrost', r: 8, every: 2, on: 1, x: [80, 335], y: [-79, -16], vx: [-3.4, 0.6], vy: [0, 2], life: 24, run: 0.5, ride: 1 }, shipfire: { pic: 'vblaze', r: 16, every: 22, x: [80, 335], y: -79, vx: [-3.4, 0.6], vy: [0, 2], life: 64, run: 0.25, ride: 1 }, crash: { pic: 'vcrash', r: 16, every: 8, x: [-32, 31], y: [-32, 31], vx: -2, life: 64, run: 0.25, se: '53' } /* 地図に対して後ろへ 2 px／f で流れる（$82:9D7C。プ＋実） */,
  // ステージ1 の最後の敵が、床へ落ちる間（$82:AABC：時計 8 回りごとに、32 f で 16 個散る組 $84:9466。検証 576。プ＋実）。原作は物の枠が空いた時だけ出て、実機の画面では一度に 10 個ほど → 3 f に 1 つ【案】
  gunup: { pic: 'vboom', r: 16, every: 8, life: 36, run: 1 },   // ステージ1 の最後の敵の砲台が、壊れて上へ去る間（$82:A0BF → $84:958A。プ＋実）
  bossfall: { pic: 'vboom', r: 16, every: 3, x: [-32, 31], y: [-32, 31], life: 36, run: 1, se: '53' },
  // ステージ1 の始まりで、艦が突き破った壁の切れはし（$84:9CF1・96A6。絵の表 $83:91E1。プ＋実。試作 575）：突き破った点から 4 f ごとに 1 つ、重さは受けずに後ろへ飛ぶ
  hull: { pic: 'v0scrap', r: 8, every: 4, on: 3, y: [-31, 32], vx: [-6, -2], vy: [-2, 2], fr: 8, flip: 2, life: 0 },
  vmote: { pic: 'v1mote', r: 8, every: 2, x: [-32, 32], y: [-32, 32], life: 16, in: 1 },   // まわりから集まる火花（$84:9820）：LASER の力が満ちるまでの間と、ステージ1 の仕掛け
  // 噴く間に、噴射の向きへ出る煙（$84:9AF8・$82:9BE9。プ＋実：romtools/scratch/verify/vjetsmoke.py。試作 598）：4 f に 1 つ。原作は横 4.5・縦 8 px／f で決まった向き、試作は同じ速さで、力の反対へ。床に着くと床にそって流れる
  vjets: { pic: 'vlaunch', r: 8, every: 4, on: 3, jet: 9.2, skid: 4.5, life: 20, run: 1 },
  // その場に残る小さい煙（ひな形 $83:8B2F。プ＋実。検証 556.3。試作 601）：vfoot 足もと（$84:9A75・9A7A。走る自機・着いて止まる敵・打ち出される味方）、vpuff8 場面 6・14 の、ねらいを付け終えた小さい物と、場面 14 の終わりに上がる自機（$9A88）、fall 場面 7 の爆弾（$9A88。$82:B8F0）、lob30up 場面 7 の中ボスの山なりの物が上がる間（$9A6C。$82:B5A4）
  vfoot: { pic: 'vdust', r: 8, every: 4, life: 12, run: 1 }, vpuff8: { pic: 'vdust', r: 8, every: 8, life: 12, run: 1 }, fall: { pic: 'vdust', r: 8, every: 8, life: 12, run: 1 }, lob30up: { pic: 'vdust', r: 8, every: 2, life: 12, run: 1 },
  vpun: { pic: 'v1mote', r: 8, vx: [-0.5, 0.4375], vy: [-0.9375, 1], life: 16 },   // 自機の PUNCH のレベル 3 の球が残す火花（VWPN の puTail）
  // 場面 14 の天井が割れたあと 16 f のあいだ落ちるかけら（$83:C888、$82:DC5D。原作は 2 f に 2 つ。プ＋実）
  v14roof: { pic: 'v14brick', r: 8, x: [-16, 15], y: 16, vx: [-4, 4], vy: [3, 5], g: 1, fr: 4, flip: 1, life: 128 },
  l2w18: { ...L2SMOKE, back: 8 }, l2w19: { ...L2SMOKE, back: 12 }, l2w1A: { ...L2SMOKE, back: 16 }, l2trail: L2SMOKE4, l2msl: { ...L2SMOKE4, back: 8 }, l2msl1: { ...L2SMOKE4, back: 14 }, l2msl2: { ...L2SMOKE4, back: 16 },
  lycarry: { ...LSMOKE, swing: 50 }, lyfly: { ...LSMOKE, swing: 16 }, lyu_lower: { ...LSMOKE, swing: 16 },
  // 飛ぶだけの味方（試作 648。プ＋実：検証 626 章）：lystrike 6b の入口へ飛びこむ戦闘機が引く小さい爆発（$784A。16 f に 1 つ）、lyfallen 3 面目の終わりに落ちて来る機体の煙（$41F0 → $76EC。2 f に 1 つ、16 px 下）、lypass 5 面目で頭の上を横切る戦闘機（$B108 → $404A。時計が 128 の倍数の f に 1 機。置く点は画面の左上）
  lystrike: { pic: 'lboom', r: 16, every: LYBL.every, g: 1, life: LYBL.n * LYBL.beat, run: 1, se: '1d' }, lyfallen: { ...LSMOKE, every: 2, y: -16 }, lypass: { pic: 'lstrike', r: 16, every: 128, x: -4, y: [-63, 0], vx: 2, life: 0 } };
// 弾の絵の向き：噴射で進む弾は噴射の向き、ほかは進む向き
const shotAng = (w, s) => s.artAng !== undefined ? s.artAng : s.pm && s.h !== undefined ? s.h : Math.atan2(s.vy, s.vx - (w.refVx || 0));
// 足もとの煙を 1 つ（作品の欄 foot。無い作品は出さない）。y：足の裏
function footPuff(w, n, x, y) { const R = TRAIL[GAME_U[w.game].foot]; if (R) trail(w, R, n, x, y + R.r * GAME_U[w.game].px); }
// 自機がやられたあとの壊れ方（作品の表 GAME_U の欄 down。実：検証 556.1。試作 602）：耐久が尽きてから、並び blasts の行 [f, 爆発の行の名前]（敵と同じ行）ごとに、その時の体の所へ 1 組出し、gone f から体を描かない（m.gone）。f は世界の時計で数える。still：画面の送りが止まり、体は画面の端でも止まらずに流れていく（m.adrift。レイノス。プ＋実：検証 564）。pace：世界の進む速さ（game.js の pace）。画面の消え方と曲は、どの失敗でも同じなので game.js の GAMES の欄 lose。操作が効かないのは game.js の決まり
function ruin(w) { const m = w.m, D = m.P.man ? null : GAME_U[w.game].down; if (!(m.hp <= 0) || !D) { m.downC = null; m.gone = m.adrift = false; return; }
  const c = clockOf(w); if (m.downC == null) { m.downC = c; m.ruined = 0; } for (; m.ruined < D.blasts.length && c - m.downC >= D.blasts[m.ruined][0]; m.ruined++) blastAdd(w, D.blasts[m.ruined][1], m.x, m.y, { vx0: m.vx / (60 * GAME_U[w.game].px), of: { self: 1, x: m.x, y: m.y, w: { m } } }); m.gone = c - m.downC >= D.gone; m.adrift = !!D.still; }
function trails(w) { const c = clockOf(w); if (w.trailC === c) return; w.trailC = c; const { px, fps } = GAME_U[w.game], vac = w.st && w.st.vac;
  const put = o => { const R = TRAIL[o.tail || o.art || o.mv]; if (!R) return; const n = Math.floor(o.age === undefined ? c : o.age), a = shotAng(w, o), cs = Math.cos(a), sn = Math.sin(a), b = (R.back || 0) * px, v = (R.away || 0) * px * fps;
    trail(w, R, n, o.x - cs * b + (n & 32 ? R.swing || 0 : 0) * px, o.y - sn * b, { ...(vac && R.vac && { pic: R.vac }), ...(o.tier && { tier: o.tier }), ...(R.way && { face: cs < 0 ? -1 : 1 }), ...(v && { vx: -cs * v, vy: -sn * v }) }); };
  const jet = (m, name) => { const R = m.boost && TRAIL[name], a = m.th + m.gim; if (R) trail(w, R, c, ...frame(m).noz, { vx: Math.sin(a) * R.jet * px * fps, vy: -Math.cos(a) * R.jet * px * fps, skid: -m.facing * R.skid * px * fps, lo: R.r * px }); };
  jet(w.m, GAME_U[w.game].smoke); for (const e of w.enemies) if (e.smoke && e.w && !e.dead) jet(e.w.m, e.smoke);
  // 足もとの煙：車輪で原作の 1 px／f 以上で走る自機と、着いて止まっている敵（landHold）
  const foot = (m, on) => { const f = on && m.feet.find(onLeg); if (f) footPuff(w, c, m.x, f.y); };
  foot(w.m, w.m.feet.some(p => p.st === 'RL') && Math.abs(w.m.vx) >= px * fps); for (const e of w.enemies) if (e.hold > 0 && e.w && !e.dead) foot(e.w.m, true);
  w.shots.forEach(put); w.loose.slice().forEach(put); for (const e of w.enemies) if (e.tail && !e.dead) put(e); }
// 物 e を、w.loose の 1 つとして置く時の、体の置き場：位置・下の端・向き
function bodyAs(e, vx, vy) { const b = e.w && e.w.m, y = b ? b.y : e.y; return { x: e.x, y, th: 0, vx, vy, lo: b ? b.y - footAt(b) : -enBox(e)[1], face: e.face || -1 }; }
// 背負う噴射器（m.pack。ヴァルケンのステージ2 と場面 7 は、始めから流れる画面の終わりまで。場面 7 の終わりにまた付き、場面 8 の間、場面 9 で切り離すまで）
const PACK = { v9pack: { at: [-22 * PXM, 8 * PXM], lo: 7 * PXM, acc: 20, se: '2f', jet: { art: 'vpackjet', at: [-12 * PXM, 4 * PXM] } } };
//  acc：重さを支えたうえで出せる加速 [m/s²]【案】（場面 7 の終わりに、止まっている自機を 1 秒ほどで 2.5 px/f まで上げる値）。噴射器の力は重心を通るとする【案】（体を回さない）。運ばない間も、噴射で飛ぶ所（w.fly）では重さを支える（検証 498.1）。自機の噴射だけでは燃料が 5 秒ほどで尽きるので、背負う噴射器が実際に押す
//  m.packF：今の拍に噴射器が出した加速 [右, 上] m/s²（炎の絵が使う。step が 1 拍ごとに、packPush の分 m.packA と重さを支える分から作る）
//  packPush：背負う噴射器が、点 to [m] へ、横・縦それぞれ v [m/s] までの速さで運ぶ 1 拍。点の前で止まりきれる速さ closeV まで落とす（横と縦を同時に止める分、止める力は半分ずつ）
function packPush(w, to, v, dt) { const m = w.m, { acc } = PACK[m.pack], go = i => clamp(closeV(to[i] - [m.x, m.y][i], acc / 2, 0.1), -v[i], v[i]), c = [go(0) - m.vx, go(1) - m.vy].map(d => d / dt), k = Math.min(1, acc / (Math.hypot(...c) || 1)); m.packA = [c[0] * k, c[1] * k + G]; shiftV(w, m.packA[0] * dt, m.packA[1] * dt); }
//  packHelp：艦の打ち出し機が横の加速 a [m/s²] で押す間、噴射器も出せるいっぱいまで押す（速さは打ち出しの決まりが決め、ここでは噴射器の受け持ちだけを書く）
function packHelp(m, a) { m.packA = [clamp(a, 0, PACK[m.pack].acc), G]; }
const packAt = (m, art = m.pack) => { const { at: [u, v], lo } = PACK[art], c = Math.cos(m.th), n = Math.sin(m.th), x = u * m.facing; return { art, x: m.x + x * c - v * n, y: m.y + x * n + v * c, vx: m.vx, vy: m.vy, lo, face: m.facing, th: m.th }; };   // 背負っている物を、離れた物体（sim.js の w.loose）の形で。背負う間の絵もこれで描く
// 物の速さ [横, 上] m/s：物理の機体は体の速さ、乗り物は欄 vel（吊った機体が写すのと同じ値）、質点は px/f で下向きが正。それ以外は符号が一定しないため横だけを使う
function velOf(w, e) {
  if (e.w) return [e.w.m.vx, e.w.m.vy];
  const v = gameUnits(w.game).vpf;
  return e.vel || [(e.vx || 0) * v, e.pointKg && e.vy ? -e.vy * v : 0];
}
// 倒れた体が残る（検証 457.3。プ＋実。試作 500）：作品の表 GAME_U の欄 stay の f だけ、倒れた時の姿 of が見え、倒れた時の速さのまま重力で動く。当たらず、撃たない
function stayBody(w, e, n) { const o = bodyAs(e, ...(e.stands ? [0, 0] : velOf(w, e))); const h = o.y - groundAt(o.x, o.y); o.lo = e.stands ? h : Math.min(o.lo, h); w.loose.push({ ...o, of: { ...e, hp: e.hp0 || 1 }, from: [o.x, o.y], life: n / 60 }); }
// 「こわれる段」（検証 83・84.1・184・580・581。プ＋実）：耐久が尽きた物 e が、消えるまでの間。毎 f 1 回呼ぶ。続く間は真、終わる f に偽（印 dieDone）。行 D の欄：
//  len 長さ f、parts［何 f 目か, こわす部品の番号の並び］、pick［乱数のマスク, 番号のマスク］：乱数 & 前 が 0 の f に、部品 1＋(乱数 & 後ろ) をこわす（部品の外の番号は何も起きない）、go その間の動き
//  boom 爆発の行の並び：形 b（BLASTS・BLAST の名前）、出る f（every f ごとか、乱数 & odds が 0 の f）、横 x・縦 y［マスク, 足す px］（縦は下が＋。無ければ体の中心）
//  body：爆発の基になる体が部品の側にある物の、その番号（無ければ物そのもの）。立ったまま残る体は、物の欄 stands（stayBody）
function dieStep(w, e, D) { const s = w.st, r = () => dice(s.luck || s, 256), at = q => (q ? ((r() & q[0]) + q[1]) * GAME_U[w.game].px : 0), P = e.parts || [], c = D.body == null ? e : P[D.body], t = e.dieT = (e.dieT || 0) + 1; if (D.go) D.go(s, w, e);
  for (const [n, ks] of D.parts || []) if (t === n) for (const k of ks) if (P[k].hp > 0) { P[k].hp = 0; reckon(w, P[k]); }
  if (D.pick && !(r() & D.pick[0])) { const p = P[1 + (r() & D.pick[1])]; if (p && p.hp > 0) { p.hp = 0; reckon(w, p); w.m.ev.push(['boom', p.x, p.y]); } }
  for (const b of D.boom || []) if (b.every ? t % b.every === 0 : !(r() & b.odds)) blastAdd(w, b.b, c.x + at(b.x), c.y + (c.cy || 0) - at(b.y));
  if (t < D.len) return true; e.dieDone = 1; return false; }
function wreckOf(w, e, vx, vy, q = {}) { const o = { ...bodyAs(e, vx, vy), art: e.art || e.type, burst: 'one', ...q, ...(e.vart && { vart: e.vart }), ...(e.pic && { type: e.type, hb: e.hb, pic: e.pic, fr: e.fr }) }; w.loose.push(o); return o; }   // 物 e が残骸になって落ちる：倒された時の速さ（m/s）のまま、重力で落ちる。語の絵 pic で描く物は、その絵とコマのまま。物理の機体は、位置が胴の中心、下の端が足もと。q：残骸の欄（lo 物の位置から、地面に着いたと見る点まで [m]。省くと箱の下の端。burst・life・heavy は上の w.loose の説明）
function awayGone(w, e) { const v = coreOf(w), q = e.plan || e, u = GAME_U[w.game]; return !!v && offBox(v, u.px, u.away, q.x, q.y, spill(w.st, u)); }
function shotGone(w, q) { if (q.box === null) return false; const v = coreOf(w); if (!v) return false; const { px, keep: K } = GAME_U[w.game], D = spill(w.st, GAME_U[w.game]);
  if (q.rim != null && w.st.shotVisible) return !w.st.shotVisible(q);
  if (q.rim != null) { const d = q.rim * px, v = viewOf(w); return q.x < v[0] - d || q.x > v[1] + d || q.y < v[2] - d || q.y > v[3] + d; }
  if (q.box) { const b = q.box, x = (q.x - v[0]) / px, y = (v[3] - q.y) / px; return x < b[0] - D[0] || x >= b[1] + D[1] || y < b[2] - D[2] || y >= b[3] + D[3]; }
  return offBox(v, px, K, q.x, q.y, D); }
// 計器の下に出す知らせを 1 つ書く（id：src/note.js の表 ROWS の行の名前、arg：後ろに足す言葉）。前の文はすぐ置きかわる
function note(w, id, arg) { w.note = { id, arg, t: 0 }; }
function gameUnits(g) { const u = GAME_U[g]; return { px: u.px, fps: u.fps, vpf: u.px * u.fps, ow: u.ow, oh: u.oh }; }
// 表の行（解析 07）と撃って測った結果（解析 49）から tools/make_l2wpn.py が作る（決まりはその頭の説明）。手で書きかえず、作り直す（--check で同じかを確かめられる）
//  k：'gun'（まっすぐ飛ぶ弾）・'ms'（止まった所から照準の向きへ速くなる弾）。hold：押し続けて撃てる。cd・rel・life はフレーム、v は px／f（ms は出たときの速さ）、acc は ms の毎フレームの速さの増え（px／f²）
//  mag・res：弾倉と予備の弾倉（1 回撃つと 1 減る。予備が尽きると撃てない）。pw・pt・bd・kr：威力 近・中・遠（傷は当たった時に的の装甲で数える：armDmg）、弾の種類（装甲の表の列）、境（f）、運動エネルギーの比。散布幅 spread・固定角 arc・同時命中 grp・発射位置 back は make_l2wpn.py 参照。
//  z：選んでいる間の画面の倍率（cam.js の LENS。無ければ前のまま）。ang・gap・accAt・homeAt・turn・turnP：誘導弾の出る向きと飛び方（下の mslVolley・flyShot）。bank：弾の置き場（下の L2BANK）。bl：当たった後の爆発（BLAST）。値の決まりは make_l2wpn.py の説明
//  run：1 回押すと続けて出る長さ（f）。pow：1 回ごとに使う機体の力。stay・wide：当たっても消えない弾と、その当たりの広がり。thru・fan：敵は突き抜けて地形で消える弾と、進む向きと直角の線の当たり。lead：押してから弾が出るまで（f）
//  レーザー（k: 'la'）：chg 溜め（f）、mag 力の満タン・use 1 f に減る・fill 離すと 1 f に戻る・pow 戻る 1 f に使う機体の力（下の laserStep）
const L2WPN = {
// L2WPN の行（tools/make_l2wpn.py が作る）
  'PUNCH': { k: 'pu', kg: 5, points: 0, se: '83', seAt: 0, seH: '92', lead: 13, cd: 36, mag: 40, res: 0, rel: 0, at: 20, v: 1, life: 12, flat: 1, pw: [10000, 10000, 10000], pt: 0, wide: [[999, 20]] },
  'PUNCH_1': { k: 'pu', kg: 5, points: 1, se: 'a4', seAt: 4, seH: '92', cd: 36, mag: 1, fill: 0.00568, pow: 0.05682, res: 0, rel: 0, v: 3.2, life: 18, flat: 1, pw: [10000, 10000, 10000], pt: 1, wide: [[999, 8]] },
  'S-COBRA': { k: 'op', kg: 100, points: 3, sub: 1, se: '16', seShot: '21', mag: 3000, use: 4, fill: 39, rest: 90, seek: 32, res: 0, rel: 0, v: 10, life: 45, art: 'l2e5own', pw: [5033, 3366, 983], pt: 1, bd: [3, 41], kr: 5.033 },
  'G-SONIC': { k: 'gun', kg: 450, points: 10, se: '75', seH: '', z: 192, grpA: 8, hold: 1, lead: 18, cd: 35, n: 1, mag: 100, pow: 4, res: 0, rel: 0, v: 16, life: 19, art: 'l2w1F', pw: [10000, 8000, 5000], pt: 1, thru: 1, fan: [[2, 8], [8, 20], [999, 32]], bd: [10, 15], kr: 10, litGap: 4, fx: ['l2hq', 'l2hq'] },
  'G-SHOT': { k: 'gun', kg: 400, points: 10, se: '90', z: 256, grpA: 16, hold: 1, cd: 5, n: 3, mag: 500, res: 10, rel: 36, v: 24, spread: 25, life: 30, art: 'l2w20', pw: [6000, 5500, 3000], pt: 0, bd: [20, 25], kr: 6, shell: 1, lit: 'l2m20', fx: ['l2hb', 'l2hc'] },
  'G-CANNON': { k: 'gun', kg: 400, points: 2, se: '8d', z: 128, grpA: 20, hold: 0, cd: 31, n: 16, mag: 50, pow: 8, res: 8, rel: 92, v: 24, arc: [-64, 8], life: 30, art: 'l2w21', pw: [8000, 7000, 5000], pt: 1, bd: [20, 25], kr: 8, grp: 1, lit: 'l2m21', fx: ['l2hz', 'l2hz'] },
  'MG-100': { k: 'gun', kg: 50, points: 1, se: '90', z: 384, hold: 1, cd: 5, n: 1, mag: 25, res: 24, rel: 21, v: 16, life: 8, art: 'l2w02', pw: [1000, 400, 100], pt: 0, bd: [4, 6], kr: 1, back: 16, shell: 1, gun: '02', lit: 'l2m02', fx: ['l2hs', 'l2ha'] },
  'MG-101': { k: 'gun', kg: 50, points: 1, se: '90', z: 320, hold: 1, cd: 5, n: 1, mag: 25, res: 24, rel: 21, v: 16, life: 10, art: 'l2w02', pw: [1000, 400, 100], pt: 0, bd: [5, 8], kr: 1, back: 16, shell: 1, gun: '02', lit: 'l2m02', fx: ['l2hs', 'l2ha'] },
  'MG-120': { k: 'gun', kg: 75, points: 1, se: '90', z: 320, hold: 1, cd: 5, n: 1, mag: 25, res: 24, rel: 21, v: 16, life: 10, art: 'l2w02', pw: [1200, 500, 200], pt: 0, bd: [5, 8], kr: 1.2, back: 16, shell: 1, gun: '02', lit: 'l2m02', fx: ['l2hs', 'l2ha'] },
  'MG-247A': { k: 'gun', kg: 100, points: 1, se: '90', z: 320, grpA: 8, hold: 1, cd: 7, n: 1, mag: 25, res: 48, rel: 23, v: 16, spread: 3, life: 10, art: 'l2w07', pw: [1500, 1000, 400], pt: 0, bd: [5, 8], kr: 1.5, back: 16, shell: 1, gun: '07', lit: 'l2m07', fx: ['l2hs', 'l2hm'] },
  'MG-248': { k: 'gun', kg: 110, points: 1, se: '90', z: 256, grpA: 8, hold: 1, cd: 7, n: 1, mag: 25, res: 48, rel: 23, v: 16, spread: 3, life: 13, art: 'l2w07', pw: [1500, 1000, 400], pt: 0, bd: [6, 10], kr: 1.5, back: 16, shell: 1, gun: '07', lit: 'l2m07', fx: ['l2hs', 'l2hm'] },
  'MG-250S': { k: 'gun', kg: 125, points: 1, se: '90', z: 240, grpA: 8, hold: 1, cd: 7, n: 1, mag: 25, res: 48, rel: 23, v: 16, spread: 3, life: 13, art: 'l2w07', pw: [1800, 1200, 500], pt: 0, bd: [5, 10], kr: 1.8, back: 16, shell: 1, gun: '07', lit: 'l2m07', fx: ['l2hs', 'l2hm'] },
  'MG-501': { k: 'gun', kg: 150, points: 1, se: '90', z: 240, grpA: 16, hold: 1, cd: 5, n: 2, mag: 50, res: 24, rel: 36, v: 16, spread: 6, life: 13, art: 'l2w07', pw: [2000, 1500, 1000], pt: 0, bd: [5, 10], kr: 2, back: 16, shell: 1, gun: '07', lit: 'l2m07', fx: ['l2hs', 'l2hm'] },
  'MG-551': { k: 'gun', kg: 160, points: 1, se: '90', z: 208, grpA: 16, hold: 1, cd: 5, n: 2, mag: 50, res: 24, rel: 36, v: 16, spread: 6, life: 16, art: 'l2w07', pw: [2200, 1800, 1232], pt: 0, bd: [6, 12], kr: 2.2, back: 16, shell: 1, gun: '07', lit: 'l2m07', fx: ['l2hs', 'l2hm'] },
  'MG-800': { k: 'gun', kg: 175, points: 1, se: '90', z: 240, grpA: 20, hold: 1, cd: 5, n: 2, mag: 50, res: 48, rel: 36, v: 16, spread: 6, life: 13, art: 'l2w07', pw: [2500, 2000, 1500], pt: 0, bd: [5, 10], kr: 2.5, back: 16, shell: 1, gun: '07', lit: 'l2m07', fx: ['l2hs', 'l2hm'] },
  'MGX-1000': { k: 'gun', kg: 200, points: 1, se: '90', z: 176, grpA: 24, hold: 1, cd: 5, n: 3, mag: 50, res: 48, rel: 36, v: 20, spread: 3, life: 18, art: 'l2w08', pw: [3000, 2500, 2000], pt: 0, bd: [10, 16], kr: 3, back: 16, shell: 1, gun: '08', lit: 'l2m08', fx: ['l2hb', 'l2hc'] },
  'GG-5714': { k: 'gun', kg: 500, points: 1, se: '89', z: 176, grpA: 16, hold: 1, cd: 5, run: 16, n: 3, mag: 1000, res: 0, rel: 0, v: 16, spread: [6, 3], life: 22, art: 'l2w12', pw: [1500, 1000, 500], pt: 0, bd: [8, 16], kr: 1.5, back: 32, shell: 1, gun: '12', lit: 'l2m12', fx: ['l2hs', 'l2ha'] },
  'GG-7714': { k: 'gun', kg: 550, points: 1, se: '89', z: 176, grpA: 16, hold: 1, cd: 5, run: 16, n: 3, mag: 1500, res: 0, rel: 0, v: 16, spread: [6, 3], life: 22, art: 'l2w12', pw: [2000, 1232, 800], pt: 0, bd: [8, 16], kr: 2, back: 32, shell: 1, gun: '12', lit: 'l2m12', fx: ['l2hs', 'l2ha'] },
  'GG-8014': { k: 'gun', kg: 600, points: 1, se: '89', z: 144, grpA: 20, hold: 1, cd: 4, run: 16, n: 3, mag: 2000, res: 0, rel: 0, v: 16, spread: [6, 3], life: 24, art: 'l2w12', pw: [2500, 1500, 1000], pt: 0, bd: [8, 16], kr: 2.5, back: 32, shell: 1, gun: '12', lit: 'l2m12', fx: ['l2hs', 'l2ha'] },
  'GG-8015': { k: 'gun', kg: 600, points: 1, se: '89', z: 176, grpA: 20, hold: 1, cd: 4, run: 16, n: 3, mag: 2000, res: 0, rel: 0, v: 16, spread: [19, 16], life: 22, art: 'l2w12', pw: [2500, 1500, 1000], pt: 0, bd: [8, 16], kr: 2.5, back: 32, shell: 1, gun: '12', lit: 'l2m12', fx: ['l2hs', 'l2ha'] },
  'GG-9044': { k: 'gun', kg: 650, points: 1, se: '89', seGap: 5, z: 128, grpA: 24, hold: 1, cd: 4, run: 16, n: 3, mag: 2500, res: 0, rel: 0, v: 16, spread: [6, 3], life: 26, art: 'l2w13', pw: [3000, 1800, 1200], pt: 0, bd: [10, 20], kr: 3, back: 32, shell: 1, gun: '13', lit: 'l2m13', fx: ['l2hs', 'l2hm'] },
  'GG-9144F': { k: 'gun', kg: 675, points: 1, se: '89', seGap: 5, z: 128, grpA: 28, hold: 1, cd: 4, run: 16, n: 3, mag: 1000, res: 0, rel: 0, v: 16, spread: [6, 3], life: 26, art: 'l2w13', pw: [3000, 2008, 1500], pt: 0, bd: [10, 20], kr: 3, back: 32, shell: 1, gun: '13', lit: 'l2m13', fx: ['l2hs', 'l2hm'] },
  'GG-XR1': { k: 'gun', kg: 700, points: 1, se: '89', seGap: 5, z: 144, grpA: 31, hold: 1, cd: 3, run: 16, n: 3, mag: 3000, res: 0, rel: 0, v: 16, spread: [6, 3], life: 24, art: 'l2w14', pw: [4000, 2200, 1800], pt: 0, bd: [8, 16], kr: 4, back: 32, shell: 1, gun: '14', lit: 'l2m14', litGap: 4, fx: ['l2hb', 'l2hc'] },
  'SG-V20': { k: 'gun', kg: 100, points: 1, se: '8f', z: 208, grpA: 8, hold: 0, cd: 16, n: 16, mag: 12, res: 12, rel: 77, v: 16, spread: 51, life: 16, art: 'l2w06', pw: [3000, 1000, 500], pt: 0, bd: [10, 15], kr: 3, grp: 1, back: 16, shell: 1, gun: '06', lit: 'l2m06', fx: ['l2hs', 'l2ha'] },
  'SG-V21': { k: 'gun', kg: 120, points: 1, se: '8f', z: 192, grpA: 8, hold: 0, cd: 16, n: 16, mag: 12, res: 10, rel: 47, v: 16, spread: 51, life: 18, art: 'l2w06', pw: [3000, 1000, 500], pt: 0, bd: [10, 15], kr: 3, grp: 1, back: 16, shell: 1, gun: '06', lit: 'l2m06', fx: ['l2hs', 'l2ha'] },
  'SG-V30': { k: 'gun', kg: 150, points: 1, se: '8f', z: 208, grpA: 8, hold: 0, cd: 16, n: 16, mag: 12, res: 10, rel: 62, v: 16, spread: 25, life: 16, art: 'l2w06', pw: [3500, 1500, 800], pt: 0, bd: [8, 16], kr: 3.5, grp: 1, back: 16, shell: 1, gun: '06', lit: 'l2m06', fx: ['l2hs', 'l2ha'] },
  'SG-V35': { k: 'gun', kg: 175, points: 1, se: '8f', z: 208, grpA: 8, hold: 0, cd: 16, n: 16, mag: 12, res: 10, rel: 62, v: 16, spread: 51, life: 16, art: 'l2w06', pw: [4000, 2000, 1000], pt: 0, bd: [10, 14], kr: 4, grp: 1, back: 16, shell: 1, gun: '06', lit: 'l2m06', fx: ['l2hs', 'l2ha'] },
  'SG-V4L': { k: 'gun', kg: 200, points: 1, se: '8f', z: 160, grpA: 16, hold: 0, cd: 16, n: 16, mag: 8, res: 12, rel: 47, v: 16, spread: 25, life: 26, art: 'l2w06', pw: [4500, 2200, 1200], pt: 0, bd: [10, 15], kr: 4.5, grp: 1, back: 16, shell: 1, gun: '06', lit: 'l2m06', fx: ['l2hs', 'l2ha'] },
  'SG-V57': { k: 'gun', kg: 250, points: 1, se: '8f', z: 256, grpA: 8, hold: 0, cd: 16, n: 16, mag: 15, res: 10, rel: 77, v: 16, spread: 51, life: 13, art: 'l2w06', pw: [5000, 2500, 1500], pt: 0, bd: [10, 14], kr: 5, grp: 1, back: 16, shell: 1, gun: '06', lit: 'l2m06', fx: ['l2hs', 'l2ha'] },
  'SG-V6S': { k: 'gun', kg: 300, points: 1, se: '8f', z: 320, grpA: 20, hold: 0, cd: 16, n: 16, mag: 12, res: 12, rel: 62, v: 16, spread: 57, life: 10, art: 'l2w06', pw: [10000, 5000, 2000], pt: 0, bd: [8, 16], kr: 10, grp: 1, back: 16, shell: 1, gun: '06', lit: 'l2m06', fx: ['l2hs', 'l2ha'] },
  'ASR-15': { k: 'gun', kg: 100, points: 1, se: '8e', z: 128, grpA: 8, hold: 0, cd: 31, n: 1, mag: 24, res: 2, rel: 152, v: 64, spread: 6, life: 7, art: 'l2w09', pw: [4000, 3000, 1500], pt: 0, bd: [4, 6], kr: 4, back: 16, shell: 1, gun: '09', lit: 'l2m09', fx: ['l2hs', 'l2ha'] },
  'ASR-16': { k: 'gun', kg: 120, points: 1, se: '8e', z: 144, grpA: 8, hold: 0, cd: 31, n: 1, mag: 24, res: 2, rel: 92, v: 64, spread: 6, life: 6, art: 'l2w09', pw: [4000, 3500, 2000], pt: 0, bd: [4, 5], kr: 4, back: 16, shell: 1, gun: '09', lit: 'l2m09', fx: ['l2hs', 'l2ha'] },
  'ASR-16B': { k: 'gun', kg: 125, points: 1, se: '8e', z: 144, grpA: 8, hold: 0, cd: 31, n: 1, mag: 28, res: 2, rel: 122, v: 64, spread: 12, life: 6, art: 'l2w09', pw: [5000, 4000, 2500], pt: 0, bd: [4, 5], kr: 5, back: 16, shell: 1, gun: '09', lit: 'l2m09', fx: ['l2hs', 'l2ha'] },
  'ASR-17': { k: 'gun', kg: 150, points: 1, se: '8e', z: 192, grpA: 16, hold: 0, cd: 31, n: 1, mag: 12, res: 4, rel: 152, v: 64, spread: 9, life: 5, art: 'l2w10', pw: [6000, 4500, 3000], pt: 0, bd: [3, 4], kr: 6, back: 16, shell: 1, gun: '10', lit: 'l2m10', fx: ['l2hs', 'l2hm'] },
  'ASR-18': { k: 'gun', kg: 175, points: 1, se: '8e', z: 192, grpA: 16, hold: 0, cd: 31, n: 1, mag: 12, res: 4, rel: 152, v: 64, spread: 6, life: 5, art: 'l2w10', pw: [8000, 6000, 4000], pt: 0, bd: [3, 4], kr: 8, back: 16, shell: 1, gun: '10', lit: 'l2m10', fx: ['l2hs', 'l2hm'] },
  'ASR-19C': { k: 'gun', kg: 200, points: 1, se: '8e', z: 128, grpA: 24, hold: 0, cd: 31, n: 1, mag: 16, res: 4, rel: 212, v: 64, life: 8, art: 'l2w11', pw: [10000, 8000, 5000], pt: 0, bd: [5, 7], kr: 10, back: 16, shell: 1, gun: '11', lit: 'l2m11', fx: ['l2hb', 'l2hc'] },
  'MSL.45-A': { k: 'ms', kg: 250, size: 0, points: 1, sub: 1, se: '8a', seH: '', hold: 0, cd: 30, n: 1, mag: 12, res: 0, rel: 0, ang: [-64, 16], v: 0.0625, acc: 0.03125, accAt: 7, homeAt: 31, turn: 8, bank: 'g', life: 255, art: 'l2w18', pw: [5000, -1791, 500], pt: 2, bl: 's', kr: 5 },
  'MSL.47-A': { k: 'ms', kg: 700, size: 0, points: 1, sub: 1, se: '8a', seH: '', hold: 0, cd: 30, n: 2, mag: 48, res: 0, rel: 0, ang: [-256, 16], v: 0.0625, acc: 0.03125, accAt: 7, homeAt: 31, turn: 8, bank: 'g', life: 255, art: 'l2w18', pw: [6000, -1791, 700], pt: 2, bl: 's', kr: 6 },
  'MSL.48-VP': { k: 'ms', kg: 350, size: 1, points: 1, sub: 1, se: '8a', seH: '', hold: 0, cd: 30, n: 1, mag: 12, res: 0, rel: 0, ang: [-64, 16], v: 0.125, acc: 0.0625, accAt: 11, homeAt: 11, turn: 16, bank: 'g', life: 255, art: 'l2w19', pw: [8000, -2815, 1000], pt: 2, bl: 's', kr: 8 },
  'MSL.55-XP': { k: 'ms', kg: 500, size: 1, points: 1, sub: 1, se: '8a', seH: '', hold: 0, cd: 60, n: 2, mag: 20, res: 0, rel: 0, ang: [-256, 16], v: 0.25, acc: 0.125, accAt: 11, homeAt: 11, turn: 16, bank: 'g', life: 255, art: 'l2w19', pw: [10000, -2815, 1200], pt: 2, bl: 's', kr: 10 },
  'MSL.89-C': { k: 'ms', kg: 1000, size: 2, points: 1, sub: 1, se: '8a', seH: '', hold: 0, cd: 60, n: 1, mag: 20, res: 0, rel: 0, ang: [-64, 16], v: 0.1875, acc: 0.09375, accAt: 9, homeAt: 21, turn: 12, bank: 'g', life: 255, art: 'l2w1A', pw: [15000, -2303, 1500], pt: 2, bl: 'b', kr: 15 },
  'MSL.89-C2': { k: 'ms', kg: 1200, size: 2, points: 1, sub: 1, se: '8a', seH: '', hold: 0, cd: 60, n: 1, mag: 24, res: 0, rel: 0, ang: [-64, 16], v: 0.25, acc: 0.125, accAt: 11, homeAt: 11, turn: 16, bank: 'g', life: 255, art: 'l2w1A', pw: [20000, -2815, 2000], pt: 2, bl: 'b', kr: 20 },
  'PR-AT2': { k: 'gun', kg: 200, points: 3, se: '8d', z: 144, grpA: 16, hold: 0, cd: 16, n: 1, mag: 24, pow: 2, res: 4, rel: 62, v: 24, spread: 9, life: 16, art: 'l2w0D', pw: [5000, 3000, 500], pt: 1, bd: [10, 13], kr: 5, gun: '0d', lit: 'l2m0D', fx: ['l2hz', 'l2hz'] },
  'PR-FS1': { k: 'gun', kg: 250, points: 3, se: '8d', z: 144, grpA: 16, hold: 0, cd: 16, n: 1, mag: 24, pow: 4, res: 6, rel: 62, v: 24, spread: 9, life: 16, art: 'l2w0D', pw: [8000, 4000, 1000], pt: 1, bd: [10, 13], kr: 8, gun: '0d', lit: 'l2m0D', fx: ['l2hz', 'l2hz'] },
  'PR-5T': { k: 'gun', kg: 350, points: 3, se: '8d', z: 128, grpA: 20, hold: 0, cd: 16, n: 1, mag: 24, pow: 6, res: 6, rel: 77, v: 24, spread: 6, life: 18, art: 'l2w0E', pw: [10000, 5000, 2000], pt: 1, bd: [12, 15], kr: 10, gun: '0e', lit: 'l2m0E', fx: ['l2hz', 'l2hz'] },
  'PR-EX70': { k: 'gun', kg: 500, points: 4, se: '8d', z: 128, grpA: 24, hold: 0, cd: 16, n: 1, mag: 24, pow: 8, res: 6, rel: 77, v: 24, spread: 3, life: 18, art: 'l2w0F', pw: [12000, 6000, 3000], pt: 1, bd: [12, 15], kr: 12, gun: '0f', lit: 'l2m0F', fx: ['l2hz', 'l2hz'] },
  'L-10000': { k: 'la', kg: 300, points: 5, se: '74', z: 192, grpA: 24, chg: 22, mag: 7680, use: 32, fill: 16, pow: 0.17969, art: 'l2la10', pw: [10000, 10000, 10000], pt: 1, gun: '16' },
  'L-20000': { k: 'la', kg: 350, points: 5, se: '74', z: 160, grpA: 8, chg: 27, mag: 4800, use: 16, fill: 16, pow: 0.35938, art: 'l2la20', pw: [12000, 12000, 12000], pt: 1, gun: '1e' },
  'L-90000': { k: 'la', kg: 500, points: 6, se: '74', z: 128, grpA: 16, chg: 27, mag: 1920, use: 16, fill: 16, pow: 0.35938, art: 'l2la90', pw: [28000, 28000, 28000], pt: 1, gun: '17' },
  'L-90000X': { k: 'la', kg: 750, points: 6, se: '74', z: 128, grpA: 24, chg: 27, mag: 2880, use: 6, fill: 16, pow: 0.95312, art: 'l2la90', pw: [32000, 32000, 32000], pt: 1, gun: '17' },
  'NPM-310': { k: 'gun', kg: 100, points: 1, se: '8c', seGap: 12, seH: '', z: 192, grpA: 16, hold: 1, cd: 3, run: 16, n: 1, mag: 800, res: 0, rel: 0, v: 10, spread: 3, life: 25, art: 'l2w15', pw: [100, 1500, 500], pt: 2, stay: 1, wide: [[6, 10], [12, 12], [999, 16]], bd: [10, 20], kr: 0.1, gun: '15', litGap: 4 },
  'NPM-320': { k: 'gun', kg: 150, points: 1, se: '8c', seGap: 12, seH: '', z: 192, grpA: 20, hold: 1, cd: 3, run: 16, n: 1, mag: 1000, res: 0, rel: 0, v: 10, spread: 3, life: 25, art: 'l2w15', pw: [100, 1500, 1250], pt: 2, stay: 1, wide: [[6, 10], [12, 12], [999, 16]], bd: [10, 20], kr: 0.1, gun: '15', litGap: 4 },
  'NPM-380': { k: 'gun', kg: 200, points: 1, se: '8c', seGap: 12, seH: '', z: 192, grpA: 24, hold: 1, cd: 3, run: 16, n: 1, mag: 1200, res: 0, rel: 0, v: 10, spread: 3, life: 25, art: 'l2w15', pw: [100, 2500, 1250], pt: 2, stay: 1, wide: [[6, 10], [12, 12], [999, 16]], bd: [10, 20], kr: 0.1, gun: '15', litGap: 4 },
  'NPM-400': { k: 'gun', kg: 300, points: 1, se: '8c', seGap: 12, seH: '', z: 192, grpA: 28, hold: 1, cd: 3, run: 16, n: 1, mag: 1600, res: 0, rel: 0, v: 10, spread: 3, life: 25, art: 'l2w15', pw: [100, 4000, 2000], pt: 2, stay: 1, wide: [[6, 10], [12, 12], [999, 16]], bd: [10, 20], kr: 0.1, gun: '15', litGap: 4 },
  'MSL.100-S': { k: 'ms', kg: 2000, size: 0, points: 1, sub: 1, se: '8a', seH: '', hold: 0, cd: 0, n: 8, mag: 3000, res: 0, rel: 0, ang: [-256, 12], v: 2, acc: 0.03125, accAt: 17, homeAt: 41, turn: 64, turnP: 0.25, life: 255, art: 'l2w18', pw: [500, -4336, 100], pt: 2, bl: 's', kr: 0.5 },
  'RL-V4': { k: 'ms', kg: 1500, size: 0, points: 1, sub: 1, se: '8a', seH: '', grpA: 31, hold: 0, cd: 60, n: 4, mag: 200, res: 0, rel: 0, ang: [0, 0], gap: 8, v: 0, acc: 1, accAt: 17, vmax: 31, bank: 'g', life: 255, art: 'l2w18', pw: [5000, -4352, 500], pt: 2, bl: 's', kr: 5 },
  'GL-3B': { k: 'gun', kg: 1500, points: 1, se: '8b', seH: '', z: 192, grpA: 31, hold: 1, cd: 9, run: 30, n: 1, mag: 300, res: 0, rel: 0, v: 16, bank: 'g', life: 60, art: 'l2w03', pw: [5000, 4344, 1536], pt: 2, bl: 'b', bd: [21, 64], kr: 5, gun: '03', lit: 'l2m03' },
  'G-VIPER': { k: 'gun', kg: 400, points: 4, se: '8c', seGap: 12, seH: '', z: 288, grpA: 31, hold: 1, cd: 3, run: 16, n: 1, mag: 1000, res: 0, rel: 0, v: 4, spread: 6, life: 30, art: 'l2w22', pw: [100, 3000, 1500], pt: 2, stay: 1, bd: [10, 20], kr: 0.1, litGap: 4 },
  'A101-BZ': { k: 'gun', kg: 400, points: 1, se: '8b', seH: '', z: 192, grpA: 16, hold: 0, cd: 31, n: 1, mag: 20, res: 0, rel: 0, v: 24, bank: 'g', life: 10, art: 'l2w03', pw: [5000, 5000, 300], pt: 2, bl: 's', bd: [2, 29], kr: 5, gun: '1c', lit: 'l2m03' },
  'A112-BZ': { k: 'gun', kg: 450, points: 1, se: '8b', seH: '', z: 192, grpA: 20, hold: 0, cd: 31, n: 1, mag: 24, res: 0, rel: 0, v: 24, bank: 'g', life: 10, art: 'l2w03', pw: [6000, 6000, 300], pt: 2, bl: 's', bd: [2, 29], kr: 6, gun: '1c', lit: 'l2m03' },
  'C108-BZ': { k: 'gun', kg: 500, points: 1, se: '8b', seH: '', z: 192, grpA: 24, hold: 0, cd: 31, n: 1, mag: 24, res: 0, rel: 0, v: 24, bank: 'g', life: 10, art: 'l2w03', pw: [8000, 8000, 500], pt: 2, bl: 's', bd: [2, 29], kr: 8, gun: '1c', lit: 'l2m03' },
  'C208-BZ': { k: 'gun', kg: 600, points: 1, se: '8b', seH: '', z: 160, grpA: 28, hold: 0, cd: 31, n: 1, mag: 32, res: 0, rel: 0, v: 24, bank: 'g', life: 10, art: 'l2w03', pw: [10000, 10000, 500], pt: 2, bl: 's', bd: [2, 29], kr: 10, gun: '1c', lit: 'l2m03' },
  'D440-BZ': { k: 'gun', kg: 800, points: 1, se: '8b', seH: '', z: 160, grpA: 31, hold: 0, cd: 31, n: 1, mag: 28, res: 0, rel: 0, v: 24, bank: 'g', life: 10, art: 'l2w03', pw: [15000, 15000, 1000], pt: 2, bl: 'b', bd: [2, 29], kr: 15, gun: '1d', lit: 'l2m03' },
  'PUNCH_2': { k: 'pu', kg: 5, points: 1, se: 'a4', seAt: 4, seH: '92', cd: 36, mag: 2, fill: 0.02273, pow: 0.22727, res: 0, rel: 0, v: 3.2, life: 18, flat: 1, pw: [10000, 10000, 10000], pt: 1, wide: [[999, 8]] },
  'PUNCH_3': { k: 'pu', kg: 5, points: 1, se: 'a4', seAt: 4, seH: '92', cd: 36, mag: 3, fill: 0.02273, pow: 0.22727, res: 0, rel: 0, v: 3.2, life: 18, flat: 1, pw: [10000, 10000, 10000], pt: 1, wide: [[999, 8]] },
  'PUNCH_4': { k: 'pu', kg: 5, points: 1, se: 'a4', seAt: 4, seH: '92', cd: 36, mag: 4, fill: 0.02273, pow: 0.22727, res: 0, rel: 0, v: 3.2, life: 18, flat: 1, pw: [10000, 10000, 10000], pt: 1, wide: [[999, 8]] },
// L2WPN の行ここまで
};
// 体に付く点（レイノス2 の自機の発射口・盾の板・浮く砲。検証 496。プ＋実。試作 540）：原作の「足もとの中心から [前, 上] px」を、胴体座標 m に直す。値は原作の px のまま持つ。
//  重心からのずれで移す（機体が傾いても体に付いたまま）。artCom：原作の重心（足もとから [前, 上] px。実）、artPx：絵の 1 px の長さ m（画面の表 MECH_ART の sc も同じ値を読む）。どちらも値の組の欄
//  原作の重心を測っていない機体は artCom の欄が無く、自分の立ち姿の重心を使う（足もとからの px のままになる）
const onBody = (P, q) => { const c = P.artCom || [0, (P.hStand - P.hip[1]) / P.artPx]; return [(q[0] - c[0]) * P.artPx, (q[1] - c[1]) * P.artPx]; };
//  誘導弾の出し方（検証 296.2。プ＋実）：照準によらず、機体に付いた発射口から、機体の向きの水平に対して決まった角で出る。
//   発射口は体に付く点 MSL_AT（足もとの中心から前・上 px。実：自機 (1024, 1024) のとき (1021, 990) に出た）。
//   発射口は機体に付いているので、機体が傾けば出る所も向きも一緒に傾く（原作の機体は傾かない）。分離時には発射口の速度を引き継ぐ。原作のように移動中も弾がその場に残ると、運動量が失われる。
const MSL_BOX = 2 * L2_PX;   // 撃ち落とされる箱の半分の幅：4 種類とも ±2 px（箱の表 $06021A60。プ＋実：romtools/scratch/verify/l2msybox.py。敵の誘導弾は ±8 px）。原作の箱の中心は弾の 1 px 後ろ上で、ここでは弾の位置とした。耐久は 1（検証 414.2。実）
const MSL_AT = [-3, 34], U1024 = 2 * Math.PI / 1024;
// 誘導弾の質量は推定値。大きさが同じ 2 機種の発射器を同じ重さと仮定し、装備の重量差を弾数差で割る。
// 小・中・大の順。敵も対応する大きさを使う。装弾数の多い武器では装備重量を弾数で割った値を上限にする。
const massPerRound = (a, b) => (b.kg - a.kg) / (b.mag - a.mag);
const L2MSL_KG = [
  massPerRound(L2WPN['MSL.45-A'], L2WPN['MSL.47-A']),
  massPerRound(L2WPN['MSL.48-VP'], L2WPN['MSL.55-XP']),
  massPerRound(L2WPN['MSL.89-C'], L2WPN['MSL.89-C2'])
];
// 同時発射の全弾で射出直前の速度を共有。発射口で射出の反作用を受け、分離後の推力は受けない。
function launcher(m, pivot, spin) {
  const { vx, vy, om } = m;
  return (x, y, kg, ux, uy) => {
    impulse(m, x, y, -kg * ux, -kg * uy);
    // 胴の回転は腕の支点まで。そこから先は世界に対する砲身の角速度を使う。
    const [ax, ay] = pivot || [x, y], rate = pivot ? spin : 0;
    return [vx - om * (ay - m.y) - rate * (y - ay), vy + om * (ax - m.x) + rate * (x - ax)];
  };
}
// 追う間の噴射の加速 px／f²：まっすぐ進む時の acc か、追い始める時の速さで原作の曲がり方をするのに要る加速（速さ × 曲がる速さの平均）の大きい方
const homeAcc = q => q.homeAt ? Math.max(q.acc, (q.v + q.acc * Math.max(0, q.homeAt - q.accAt)) * (q.turnP ? (1 + q.turn) / 2 * q.turnP : q.turn) * U1024) : 0;
function mslVolley(w, m, fr, q) { const F = 1 / 60, f = m.facing;
  const kg = Math.min(L2MSL_KG[q.size], q.kg / q.mag);
  const eject = launcher(m);
  for (let k = 0; k < q.n; k++) { const a = -(q.ang[0] + q.ang[1] * k) * U1024, dx = Math.cos(a) * f, dy = Math.sin(a), h = Math.atan2(fr.s * dx + fr.c * dy, fr.c * dx - fr.s * dy), v = pxf(q.v, L2_PX), at = fr.loc(onBody(m.P, [MSL_AT[0], MSL_AT[1] - (q.gap || 0) * k]));
    const ux = Math.cos(h) * v, uy = Math.sin(h) * v;
    const base = eject(at[0], at[1], kg, ux, uy);
    w.shots.push({ x: at[0], y: at[1], h, base, vx: base[0] + ux, vy: base[1] + uy, life: q.life * F, big: 0, own: 1, box0: MSL_BOX, art: q.art, pw: q.pw, pt: q.pt, seH: armSe(m, q.seH), bl: q.bl, kg, eJ: kitJ(m),
      pm: q.homeAt ? 3 : 1, acc: q.acc, accH: homeAcc(q), accAt: q.accAt, vmax: q.vmax && pxf(q.vmax, L2_PX), homeAt: q.homeAt, seek: SEEK.l2, turn: (q.turnP ? 1 + Math.floor(rnd(w) * q.turn) : q.turn) * U1024, turnP: q.turnP, bank: q.bank || 'b' }); } }
// ── 光の線（レーザー）。3 作で 1 つ ── 銃口から照準の向きへ原作の 4 px きざみで進み、地形か、within(x, y, 進んだ長さ) が偽になる所で止まる。敵は突き抜ける（ヴァルケンもレイノス2 も。検証 319.1・296.4）。返す値：敵 → 線がその中を通る長さ [m]。光なので反動も押す力も無い。
//  r は線の太さの半分 [m]：線の点を中心にした、縦横の半分が r の四角で当たりを見る（地形で止まる所は点のまま）。無ければ点。
//  one：最初に当たった敵で止まる線（ガンハザード）。敵の構えた盾の板でも止まり、その時の長さは 0。
//  線は m.beam に残す：p ＝ [始め, 先]、art ＝ 絵の名前、t ＝ 絵のコマ（原作の f）、out ＝ 閉じている間の太さの半分（px。閉じていなければ無し）。絵は src/page.html の beamPut
function beamCast(w, m, fr, within, art, t, r = 0, out, one) { const x0 = fr.muz[0], y0 = fr.muz[1], ux = Math.cos(m.aim), uy = Math.sin(m.aim), hits = new Map(); let x = x0, y = y0;
  for (let d = 0; ; d += 4 * PXM) { if (!within(x0 + ux * d, y0 + uy * d, d)) break; x = x0 + ux * d; y = y0 + uy * d; if (stopAt(w, x, d ? y - uy * 4 * PXM : y, y)) break;
    if (one) { const en = w.enemies.find(q => q.hp > 0 && !q.ally && (onPanel(q, x, y, r, [x - ux * 4 * PXM, y - uy * 4 * PXM]) || hitThick(q, x, y, r))); if (en) { hits.set(en, onPanel(en, x, y, r, [x - ux * 4 * PXM, y - uy * 4 * PXM]) ? 0 : 4 * PXM); break; } continue; }
    for (const en of w.enemies) if (en.hp > 0 && !en.ally && hitThick(en, x, y, r)) hits.set(en, (hits.get(en) || 0) + 4 * PXM); }
  m.beam = { p: [x0, y0, x, y], art, t, out }; return hits; }
// ── 放電（ガンハザードのスパークショット。読 $C4:3565・$C1:C20B・C2DD）── 照準から ±cone/256 周の内で、始めに見つけた敵につながり、撃つ間はその敵を離さない。返す値：{ en 敵, at 届いた所, kept 1 なら盾の板で止まった }。間に地形があれば無し
function arcTo(w, m, fr, cone, a) { const [x0, y0] = fr.muz, within = laserEnd(w), at = en => [en.x, en.y + (en.cy || 0)], live = en => preyOf(en) && w.enemies.includes(en);
  const run = en => { const [X, Y] = at(en), D = Math.hypot(X - x0, Y - y0), h = 4 * PXM, ux = (X - x0) / D, uy = (Y - y0) / D; if (!within(X, Y, D)) return null;
    for (let d = h; d < D; d += h) { const x = x0 + ux * d, y = y0 + uy * d; if (solidAt(x, y)) return null; if (onPanel(en, x, y, 0, [x - ux * h, y - uy * h])) return { en, at: [x, y], kept: 1 }; } return { en, at: [X, Y] }; };
  const old = a.tgt && live(a.tgt) && run(a.tgt); if (old) return old; a.tgt = null;
  for (const en of w.enemies) { if (!live(en)) continue; const [X, Y] = at(en); if (Math.abs(wrap(Math.atan2(Y - y0, X - x0) - m.aim)) >= cone * Math.PI / 128) continue; const q = run(en); if (q) { a.tgt = en; return q; } } return null; }
// 放電の道：照準から少しそれて出て、ARC.step px ごとに、だんだん大きく曲がって届く所へ向く（近い敵のまわりを回らないように、届くのに要る角までは曲がる【案】）。1 f おきに光る（読 $C1:9876）。届く敵がいない時は、砲口で火花が散るだけ
const ARC = { step: 13, max: 21, near: 12, off: [7, 16], turn: 10, more: 2 };
function arcPath(w, [x, y], aim, to, now) { const px = GAME_U.g.px, U = Math.PI / 128, arc = [], q = { muz: [x, y], arc, now, live: !!to }; if (!to || !(now & 1)) return q; let h = aim - (ARC.off[0] + rnd(w) * ARC.off[1]) * U, b = ARC.turn * U;
  for (let i = 0; i < ARC.max && Math.max(Math.abs(to[0] - x), Math.abs(to[1] - y)) > ARC.near * px; i++) { x += Math.cos(h) * ARC.step * px; y += Math.sin(h) * ARC.step * px; arc.push([x, y]); const X = to[0] - x, Y = to[1] - y, d = wrap(Math.atan2(Y, X) - h), k = Math.max(b, 2 * Math.abs(Math.sin(d / 2)) * 2 * ARC.step * px / Math.hypot(X, Y)); h += clamp(d, -k, k); b += ARC.more * U; }
  q.end = to; return q; }
// ── 電流で操縦を止める（ガンハザードのパラライザー。読 $C4:3442）── 刺さった電極が jolt f の間、操縦と装置を止める。体は物理のまま（宙なら落ちる）。止まる敵は原作の定義の印（en.jolts。src/gunhazard.js）、印の無い作品では、操縦者のいる機体。効いている間は、重ねて当てても延びない
const joltOn = (en, s) => { if (en.jolt > 0 || !(en.jolts ?? !!en.w)) return; en.jolt = s.jolt; en.cling = { pic: 'ghprz', tier: s.tier, at: [s.x - en.x, s.y - en.y] }; };
// ヴァルケンの LASER の線の太さ（1 f に 1 回。上の VWPN の laW）：a.laR 今の太さの半分（px。0 は光っていない）、a.laN 光り始めてからの f、a.laOut 閉じている間
function laserW(a, held, want, W) { if (!held) { a.laR = a.laN = 0; a.laOut = false; return; }
  if (a.laOut) { if (--a.laR <= 0) { a.laN = 0; a.laOut = false; } return; }
  if (!a.laR && !want) return; a.laOut = !want && a.laN >= VWPN.laMin; a.laR = W[Math.min(a.laN++, W.length - 1)]; }
// レイノス2 のレーザー（検証 296.4・297.1。プ＋実）：押して chg f 溜めると線が出て、出ている間 1 f に use ずつ力が減り、0 で切れる（押し続けても戻らない。実：1920 を 146 f で使い切り、離すまで 0 のまま）。
//  離している間は 1 f に fill ずつ戻り、その f ごとに機体の力 a.pow（画面の計器。満タンは機体ごと：fit.pow）を pow 使う。機体の力が 0 だと戻らない。線は突き抜け、地形か画面の端（w.view。場面が入れる）で止まる。
//  傷は毎 f 入れようとし、敵の側が 17 f 受けない（l2harm）。その決まりの無い面でも同じ間になるよう、同じ相手には LA_GAP f に 1 回とする
const LA_GAP = 17;
// 音を鳴らす出来事 ['se', 番号]：番号は作品ごとの原作の番号（武器の表の欄 se など）。空なら鳴らない。画面が「作品＋番号」の音を鳴らす。
//  鳴り続ける音（レーザー）は出来事でなく状態：一式の欄 hum が、今鳴っている音の番号を返す（検証 401.6 の案）
const seOut = (m, n) => { if (n) m.ev.push(['se', n]); };
//  武器の音：武器と一式の表は原作の番号だけを持ち、鳴らす時に一式の作品を付けて「作品:番号」にする（別の作品の面でも、その武器の音が鳴る。読むのは src/game.js の seOf）。armOut：いま鳴らす、armSe：弾などに持たせる名前（音なしの '' と、書いていない undefined はそのまま）
const armSe = (m, n) => n && kitOf(m).game + ':' + n, armOut = (m, n) => seOut(m, armSe(m, n));
// 使っていない間に戻る武器（欄 fill：レーザー・PUNCH）：1 f に fill ずつ満タン mag まで戻り、その f ごとに機体の力を pow 使う。力が 0 だと戻らない
function fillUp(P, a, q) { const p = q.pow || 0; if (a.mag < q.mag && (!p || P.pow > 0)) { a.mag = Math.min(q.mag, a.mag + q.fill); P.pow = Math.max(0, P.pow - p); } }
// PUNCH は腕を振っていない間だけ回復する。
function fillStep(w, m, a, q) {
  const f = clockOf(w);
  if (a.c === f) return;
  a.c = f;
  if (a.cd < 1 / 120) fillUp(m.wv, a, q);
}
// レイノス2 の PUNCH：肩から前へ水平に出る短い当たり。押す力はヴァルケンの PUNCH と同じ（欄 punch → VWPN.puImp）。原作は振っている 36 f の間、傷を受けない（検証 299.3）が、物理で説明できないので入れない【案】
//  at：拳が出る所（肩から前へ px。始めから持つ PUNCH。実）
function l2Punch(w, m, fr, q) { const f = m.facing, v = pxf(q.v, L2_PX) * f; w.shots.push({ x: fr.sho[0] + f * (q.at || 0) * L2_PX, y: fr.sho[1], vx: v + m.vx, vy: m.vy, life: q.life / 60, big: 0, own: 1, pw: q.pw, pt: q.pt, seH: armSe(m, q.seH), eJ: kitJ(m), wide: q.wide, punch: 1 }); }
// 機体の上に浮く 2 門の砲 S-COBRA（$060342B8。検証 299.4・333.4、道具 romtools/leynos2_scobra.py。プ＋実）。自機の武器（行 k: 'op'）と、試合 4 人目の相手（l2scene.js の hovStep）が同じ物を使う。
//  持ち主の足もとの span[0] px 上から、rise f で span[1] px 上まで上がり（自機は体の大きさに直した高さ。cobraArm）、着いた次の f と、そのあと every f おきに撃つ。左右 side px の 2 つの砲は別々にねらい、1 f に turn/1024 周まで回る（角は右が 0、下が＋、/1024 周）。弾は砲の向きへ fwd px 前から。
//  箱を持たないので撃たれない（プ）。砲は自分で浮いている物とし、撃つ反動は機体に伝えない【案】（持ち主が相手の時と同じ）。絵は描くだけの並び w.deco に置く（page.html の LAYERS の l2_hov）
//  cobraNew・cobraStep：span 高さ [しまった所, 上がった所]（at から px）、out 出すか、at 持ち主の所 [x, y]（相手は足もと、自機は胴の中心）、aim(i, x, y) ねらう角（null なら今の向きのまま）、shoot(x, y, 角) 撃つ
const SCOBRA = { span: [29, 53], rise: 12, every: 43, side: [-16, 16], fwd: 6, turn: 100, lim: [-508, 508], from: -512 };
const cobraNew = (mom, span) => ({ span, ext: 1, type: 'l2hov', vart: 'l2_hov', hp: 1, hp0: 1, hb: pxBoxes([24, 6], L2_PX), vx: 0, vy: 0, t: 0, ly: 1, col: '#7a7a8a', mom, side: SCOBRA.side, up: span[0], k: 0, out: false, arms: SCOBRA.side.map(() => SCOBRA.from) });
function cobraStep(h, out, at, aim, shoot) { const Q = SCOBRA; if (out !== h.out) { h.out = out; h.k = 0; }
  h.up = clamp(h.up + (out ? 1 : -1) * (h.span[1] - h.span[0]) / Q.rise, ...h.span); h.x = at[0]; h.y = at[1] + h.up * L2_PX; const fire = out && h.up === h.span[1] && h.k++ > 0 && (h.k - 2) % Q.every === 0;
  Q.side.forEach((d, i) => { const x = h.x + d * L2_PX, u = aim(i, x, h.y); if (u === null) return; h.arms[i] += clamp(clamp(u, ...Q.lim) - h.arms[i], -Q.turn, Q.turn); if (fire) shoot(x, h.y, h.arms[i]); }); }
//  自機の S-COBRA：押すたびに出し入れする。使えるのは値の組の欄 cobra の機体だけ（原作は機体の番号 3。ほかの機体では何も出ない。プ＋実）。出している間 1 f に use 減り、0 になるとしまって rest f 待つ。しまっている間 1 f に fill 戻る（機体の力は使わない）。
//   ほかの武器に持ちかえても出たまま（検証 422）。的は近い敵で、seek f ごとに選び直す（2 つの砲で半分ずらす）。的がいなければ撃たない。浮いている間だけ機体の欄 pod に持ち、飾りの並び w.deco に置く。しまうと背中に付く（機体の絵の一部。page.html の MECH_ART の wear）
function cobraArm(w, m, a, q, press) { const c = clockOf(w); if (!m.P.cobra) return; if (press && !(a.rest > 0) && (a.on || a.mag > 0)) { a.on = !a.on; armOut(m, q.se); }
  if (a.c === c) return; a.c = c; if (a.rest > 0) a.rest--; else if (!a.on) fillUp(m.wv, a, q);
  if (a.on && !(a.mag = Math.max(0, a.mag - q.use))) { a.on = false; a.rest = q.rest; }
  const D = w.deco || (w.deco = []); if (!a.on && (!m.pod || m.pod.up === m.pod.span[0])) { w.deco = D.filter(q => q !== m.pod); m.pod = null; return; }
  if (!m.pod) { D.push(m.pod = cobraNew(m, SCOBRA.span.map(y => onBody(m.P, [0, y])[1] / L2_PX))); if (m.facing < 0) m.pod.arms = m.pod.arms.map(() => 0); }   // 背中の砲は後ろ向きなので、そこから回り始める
  const h = m.pod; a.tgt = a.tgt || [];
  cobraStep(h, a.on, [m.x + onBody(m.P, [0, 0])[0] * m.facing, m.y], (i, x, y) => { let t = a.tgt[i]; if ((c + i * q.seek / 2) % q.seek === 0 || !(t && t.hp > 0)) t = a.tgt[i] = seekOf(w, { own: 1, x, y }); return t ? -Math.atan2(t.y - y, t.x - x) / U1024 : null; },
    (x, y, u) => { const an = -u * U1024, dx = Math.cos(an), dy = Math.sin(an), v = pxf(q.v, L2_PX), E = q.kr * keMG(); w.shots.push({ x: x + dx * SCOBRA.fwd * L2_PX, y: y + dy * SCOBRA.fwd * L2_PX, vx: dx * v + m.vx, vy: dy * v + m.vy, life: q.life / 60, rim: L2RIM, big: 0, own: 1, art: q.art, pw: q.pw, pt: q.pt, wdB: q.bd, E, p: 2 * E / v }); armOut(m, q.seShot); }); }
//  溜めている間も、照準の細い線が 2 f おきに点く（傷は無い。絵のコマが押してからの f なので、同じ線を絵だけのために引く。試作 425。実：romtools/leynos2_laser.py --pics）
function laserStep(w, m, fr, a, q, on) { const c = clockOf(w), cast = () => beamCast(w, m, fr, laserEnd(w), q.art, a.t - 1); if (a.c === c) { if (a.t && a.mag > 0) cast(); return; } a.c = c;   // 数えは原作の 1 f に 1 回。線の絵は毎歩
  if (on) a.t++; else a.t = 0;
  a.on = on && a.t > q.chg && a.mag > 0;
  if (!on) return fillUp(m.wv, a, q);
  if (!a.on) { if (a.mag > 0) cast(); return; } a.mag = Math.max(0, a.mag - q.use); if (a.t === q.chg + 1) m.ev.push('mg');
  for (const en of cast().keys()) { if (en.hard || c - (a.hit.get(en) ?? -LA_GAP) < LA_GAP) continue; a.hit.set(en, c); harmEn(w, en, enDmg(w, { pw: q.pw, pt: q.pt, eJ: kitJ(m) }, en)); m.ev.push(['spark', en.x, en.y]); } }
// 線の端：画面の端。画面を持たない世界（試験）では、始めの倍率の画面の幅の半分 128 px まで
const laserEnd = w => { const v = viewOf(w); return v ? (x, y) => x > v[0] && x < v[1] && y > v[2] && y < v[3] : (x, y, d) => d < 128 * PXM; };
// レイノス2 の自機の銃弾は、移動前に画面の端から 16 px を超えていたら消える（$06021BCC：$0602085E に縁 $FE00。両側あわせて 32 px。検証 348.3。プ＋実）。
//  誘導弾（種類 24・25・26・35）は $06021BC2 で $060208A4 を呼ぶ＝作品の決まり GAME_U の keep（試作 373 で読んだ。プ）
const L2RIM = 16;
// 自機の弾の置き場（同時に出ていられる数。プ。検証 295・296.3・298.1。試作 386）：g 誘導弾・爆発する弾（物 20〜32 番）、b ほかの弾（33〜80 番。実：MSL.100-S は 8 発ずつ 6 回で止まり、8 個空くと次が出る）。どの武器で撃った弾も同じ置き場を分けあう
const L2BANK = { g: 13, b: 48 };
// 散布の幅は原作の表 $060219DC の横断方向の値（1/16 px）。$060218E4 の符号付き積を 8 ビット右にずらす。
// $06021C62 は弾を 16 px 以下に分割し、その回数 + 1 回だけずれを加える。
// 水平射撃で測った傾きを射出角に換算する。向きによらず初速と運動エネルギーは一定。
function l2Spread(q, firing, k) {
  if (q.arc) return (q.arc[0] + k * q.arc[1]) * U1024;
  if (!q.spread) return 0;
  const width = Array.isArray(q.spread) ? q.spread[dice(firing, 2)] : q.spread;
  const roll = dice(firing, 512);
  const offset = Math.floor((roll & 255) * (roll < 256 ? width : -width) / 256);
  let parts = 1;
  while (q.v > 16 * parts) parts *= 2;
  return Math.atan2(offset * (parts + 1), q.v * 16);
}
// 銃口の速度は frame の肩・腕・銃身の位置を時間で微分する。照準は世界に対する角度。
// 盾による引きと、下を狙うときの垂直な上腕は、照準が回っても動かない。
function muzzleVelocity(m, { sho, muz, back, turn }) {
  const ca = Math.cos(m.aim), sa = Math.sin(m.aim);
  const dx = muz[0] - sho[0] + m.facing * back;
  const dy = muz[1] - sho[1] + (sa < 0 ? m.P.uArm : 0);
  return [m.vx - m.om * (sho[1] - m.y) - turn * dy - m.rcv * ca,
          m.vy + m.om * (sho[0] - m.x) + turn * dx - m.rcv * sa];
}
function l2Volley(w, m, fr, q) { if (q.k === 'ms') return mslVolley(w, m, fr, q);
  // 散弾は一射分のエネルギーを各粒に分ける。連装砲は一発ごとに全量を使う。
  const F = 1 / 60, n = q.n, grp = q.grp ? {} : undefined;
  const v = pxf(q.v, L2_PX), E = q.kr * keMG() / (grp ? n : 1), p = 2 * E / v;
  const firing = w.firing ??= { seed: w.carry?.seed ?? 1 };
  const [vx, vy] = muzzleVelocity(m, fr);
  let axial = 0, lateral = 0;
  for (let k = 0; k < n; k++) {
    // 原作の初期位置のずれを発射時刻の差に換算。銃身の内側に当たりを作らない。
    const releaseF = q.back ? dice(firing, 256) / 256 * q.back / q.v : 0;
    const angle = -m.facing * l2Spread(q, firing, k);
    axial += p * Math.cos(angle);
    lateral += p * Math.sin(angle);
    const ca = Math.cos(m.aim + angle), sa = Math.sin(m.aim + angle);
    // 通常弾（$06021AF0）は発射の拍に銃口へ置く。次の拍まで飛距離・寿命・威力の時間を進めない。
    const launchWait = q.bank || q.thru || q.stay ? 0 : F, t = launchWait + releaseF * F;
    w.shots.push({ x: fr.muz[0] + vx * t, y: fr.muz[1] + vy * t, launchWait, age: 0, releaseF, vx: ca * v + vx, vy: sa * v + vy, life: q.life * F, rim: L2RIM, bank: q.bank || 'b', big: 0, own: 1, art: q.art, pw: q.pw, pt: q.pt, seH: armSe(m, q.seH), fx: q.fx, bl: q.bl, wdB: q.bd, E, grp, ...(q.stay || q.thru ? { p, pierce: 1, per: 1, wide: q.wide, fan: q.fan } : { kg: p / v }), ...(q.stay ? { solidFrom: Infinity } : {}) });
  }
  // 同時発射の全弾を出した後、銃身に沿う反動は後退ばねへ、直角の反動は銃口から機体へ。
  m.rcv += axial / m.P.gunM;
  if (lateral) impulse(m, fr.muz[0], fr.muz[1], lateral * Math.sin(m.aim), -lateral * Math.cos(m.aim));
}
// 撃つと後ろ上へ飛ぶ小さい物（薬莢と見る【推定】）。絵だけで、当たりは無い。軽いので反動は数えない
//  表 CASE（武器の一式の作品ごと。機体を選ぶと、面の作品とは別になる。プ＋実）：pic 絵、half 絵の半分 px、v：[後ろの最小, 最大, 上の最小, 最大] px／f、life 命 f（無ければ、居られる範囲を出るか、床で 1 度はねて次に着くまで）
//   レイノス2（$060214CE。検証 450.4）：武器の欄 shell を持つ物が 1 回撃つごとに 1 つ。l2Case の at：銃口から [前, 上] px、pic：水平からの銃の角（度）でコマを選ぶ境
//   ヴァルケン（$82:9E2B、$84:8B6F。検証 391.3。試作 597）：機体のまん中から。VWPN の欄 shell の数（撃つ何回に 1 つか）。後ろへの速さが 1 f に 0.04 px／f ずつ落ちるのは入れていない
//   ガンハザード（実：ghcase.py）：機体のまん中から。武器の欄 shell：残りの弾がこの数で割り切れた時に 1 つ（無ければ毎回）。上への速さは決まっていて、後ろへの速さだけ散らばる。hop：床で跳ね返る割合
//  飛び方は、原作と同じ形の弧になる時間 airK で進め、出た時の機体の速さを足す【案】（原作は機体の速さを足さない）。無重力ではまっすぐ飛ぶ。ヴァルケンの物は、原作では重さを受けずに画面の上へ出ていくが、本物の重さで落とす【案】
const CASE = { v: { pic: 'vcase', half: [3, 3], v: [4, 4, 3, 3] }, l2: { pic: 'l2case', half: [4, 1.5], v: [0.375, 0.75, 0.75, 1.5], life: 30 }, g: { pic: 'ghcase', half: [2.5, 2.5], v: [1, 2, 2, 2], hop: 0.46, se: '1b' } };
function casing(w, m, x, y, q) { const g = kitOf(m).game || w.game, { px } = GAME_U[g], C = CASE[g], k = airK(), [a, b] = scatter(w), V = k * pxf(1, px);
  fleck(w, C.pic, C.half.map(r => r * px), x, y, C.life && C.life / k, { lo: C.half[1] * px, hop: C.hop ?? 0.25, se: armSe(m, C.se), vx: m.vx - m.facing * V * (C.v[0] + (C.v[1] - C.v[0]) * a), vy: m.vy + V * (C.v[2] + (C.v[3] - C.v[2]) * b), ...q }); }
const L2CASE = { at: [-13, 2], pic: [29.5, 60.5] };
function l2Case(w, m, fr) { const C = L2CASE, c = Math.cos(m.aim), s_ = Math.sin(m.aim), f = m.facing, tilt = Math.asin(Math.min(1, Math.abs(s_))) * 180 / Math.PI;
  casing(w, m, fr.muz[0] + (C.at[0] * c - f * C.at[1] * s_) * L2_PX, fr.muz[1] + (C.at[0] * s_ + f * C.at[1] * c) * L2_PX, { fr: C.pic.filter(q => tilt >= q).length, face: f }); }
// slots：装備の名前（L2WPN）。無ければ任務 1 の始めの 3 つ（解析 42）
// レイノス2 の盾（検証 299.1。プ＋実。K の決定 2026-12-22：原作の板の形にする）
//  plate：板の四角 [後ろ, 下, 前, 上]（足もとの中心から px。体に付く点 onBody）。原作の盾の点（足もとの 32 px 上）から前へ 10〜26・下へ 0〜16 px と、前へ 0〜10・上下 4 px の 2 つ。脚・頭・背中は守らない
//  kind：盾の [装甲の表の行, 耐久, 重さ, 必要な WEAPON]。傷は体と同じ式（armDmg）で、防ぐのが得意な弾の種類が盾ごとに違う。尽きると下りて、もう構えられない（自然には戻らない）。持つのは SHIELD（任務 1 の装備）。ほかの 2 つは装備の枠で選ぶ（game.js の L2GEAR）
//  se：壊れた時の音（原作は 91。大爆発 08 と同じ音で、優先の順だけ違う。プ＋実：romtools/scratch/verify/l2shieldbreak.py。試作 459）
const L2SHIELD = { se: '08', plate: [[10, 16, 26, 32], [0, 28, 10, 36]], kind: { SHIELD: [19, 5000, 200, 1], SHIELD_2: [20, 5000, 200, 1], SHIELD_3: [21, 5000, 200, 1], '': [19, 0, 0, 0] } };
// レイノス2 の装甲（検証 625.2。プ＋実。試作 651）：kg 1 段の重さ、fits 付けられる機体（番号 0〜7）、p 弾の種類 A・B・C ごとの守り（段 0〜25）。行は tools/make_l2plates.py が作る（手で書きかえない）
const L2PLATES = {
  'LTM ASSAULT ARMOR': { kg: 103, fits: '11101110', p: [[0, 8, 20, 28, 33, 37, 41, 44, 47, 50, 53, 55, 57, 59, 61, 63, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74], [0, 3, 7, 10, 12, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34], [0, 20, 24, 27, 30, 32, 34, 36, 38, 39, 41, 43, 44, 45, 46, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58]] },
  'XRM ASSAULT ARMOR': { kg: 120, fits: '11101010', p: [[0, 3, 21, 34, 43, 50, 55, 59, 62, 64, 66, 68, 70, 72, 74, 76, 78, 80, 82, 84, 86, 88, 90, 92, 94, 96], [0, 30, 31, 32, 32, 33, 34, 35, 35, 36, 37, 38, 38, 39, 40, 41, 41, 42, 43, 44, 45, 47, 50, 54, 61, 71], [0, 45, 53, 58, 62, 65, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86]] },
  'SOLID-L': { kg: 158, fits: '01110111', p: [[0, 25, 29, 32, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55], [0, 1, 16, 26, 33, 37, 39, 41, 43, 45, 47, 49, 51, 53, 55, 57, 59, 61, 63, 65, 67, 69, 71, 73, 75, 77], [0, 2, 7, 12, 15, 17, 18, 19, 20, 21, 21, 22, 22, 23, 23, 24, 24, 25, 25, 26, 26, 27, 28, 29, 32, 38]] },
  'HYBRYX PRO 800': { kg: 164, fits: '11110001', p: [[0, 10, 11, 12, 14, 15, 17, 19, 21, 24, 26, 29, 32, 35, 39, 42, 46, 50, 54, 59, 63, 68, 73, 78, 84, 89], [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26], [0, 20, 21, 23, 26, 30, 36, 44, 54, 69, 77, 82, 85, 87, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100]] },
  'SOLID-MAX ES COAT': { kg: 185, fits: '01110111', p: [[0, 40, 44, 47, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70], [0, 10, 30, 45, 57, 64, 69, 73, 76, 78, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95], [0, 5, 10, 15, 18, 20, 21, 22, 23, 24, 24, 25, 25, 26, 26, 27, 27, 28, 28, 29, 29, 30, 31, 32, 35, 41]] },
  'FORCE-1': { kg: 201, fits: '10001100', p: [[0, 4, 20, 35, 43, 48, 51, 54, 56, 58, 59, 39, 44, 49, 54, 59, 64, 69, 74, 59, 65, 71, 77, 83, 89, 95], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 20, 35, 75, 90, 95, 97, 98, 99, 100], [0, 3, 4, 5, 7, 9, 11, 13, 15, 20, 30, 70, 78, 82, 84, 85, 86, 86, 85, 80, 76, 73, 71, 70, 69, 68]] },
  'BRONTIC 3758': { kg: 223, fits: '00110011', p: [[0, 43, 55, 63, 69, 73, 76, 78, 80, 82, 83, 84, 85, 86, 86, 87, 87, 88, 88, 89, 89, 90, 90, 91, 91, 92], [0, 30, 31, 31, 32, 32, 33, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 48, 50, 53, 57, 65], [0, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 31, 33, 35, 37, 40, 45, 52, 62, 68, 72, 75, 76]] },
  'HVM ASSAULT ARMOR': { kg: 244, fits: '11101110', p: [[0, 35, 42, 48, 53, 57, 61, 64, 67, 70, 73, 75, 77, 79, 81, 83, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94], [0, 17, 21, 24, 26, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48], [0, 30, 34, 37, 40, 42, 44, 46, 48, 49, 51, 53, 54, 55, 56, 58, 59, 60, 61, 62, 62, 63, 63, 64, 64, 65]] },
  'HYPER BRONTIC 9000': { kg: 250, fits: '00110001', p: [[0, 45, 57, 65, 71, 75, 78, 80, 82, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100], [0, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 83, 85, 88, 92, 100], [0, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40, 42, 44, 46, 48, 52, 59, 67, 76, 96, 100]] },
  'DYNANIUM HG': { kg: 340, fits: '01101111', p: [[0, 75, 76, 76, 77, 77, 78, 78, 79, 79, 80, 80, 81, 82, 83, 84, 85, 86, 88, 89, 91, 92, 94, 96, 98, 100], [0, 1, 3, 5, 7, 9, 12, 15, 18, 21, 24, 27, 30, 33, 40, 55, 62, 66, 70, 74, 78, 82, 86, 90, 94, 98], [0, 20, 22, 23, 25, 26, 28, 29, 31, 32, 34, 35, 37, 38, 40, 41, 43, 44, 47, 53, 63, 69, 72, 73, 74, 75]] },
};
// レイノス2 の装置（4 つまで。検証 625.2。プ、名前と重さは実。試作 651）：kg 重さ、hp・pow・lv 耐久・力・装甲の段の上の限りに足す数（付けた数だけ足す）、cool・dash・load 噴射の冷やし・ダッシュ・込め直しの段（いちばん大きい 1 つだけ効く）。行は tools/make_l2plates.py が作る
const L2DEVS = {
  'HIT CAPACITY +50': { kg: 200, hp: 50 },
  'HIT CAPACITY +100': { kg: 250, hp: 100 },
  'HIT CAPACITY +200': { kg: 400, hp: 200 },
  'E-PACK +50': { kg: 200, pow: 50 },
  'E-PACK +100': { kg: 300, pow: 100 },
  'E-PACK +200': { kg: 500, pow: 200 },
  'ARMOR LEVEL EX +2': { kg: 400, lv: 2 },
  'ARMOR LEVEL EX +5': { kg: 800, lv: 5 },
  'HYPER BOOSTER 1': { kg: 400, cool: 1 },
  'HYPER BOOSTER 2': { kg: 600, cool: 2 },
  'POWERED DASH 1': { kg: 400, dash: 1 },
  'POWERED DASH 2': { kg: 600, dash: 2 },
  'POWERED DASH 3': { kg: 800, dash: 3 },
  'HI SPEED RELOADER 1': { kg: 100, load: 1 },
  'HI SPEED RELOADER 2': { kg: 150, load: 2 },
  'HI SPEED RELOADER 3': { kg: 200, load: 3 },
  'ADVANCED AIM UNIT 1': { kg: 100, aim: 1 },
  'ADVANCED AIM UNIT 2': { kg: 150, aim: 2 },
  'ES-SYSTEM 1': { kg: 500, es: 1 },
  'ES-SYSTEM 2': { kg: 800, es: 2 },
  'ENEMY D-ANALYZER': { kg: 100, ana: 1 },
  'EXTRA WEAPON BAY 1': { kg: 500, bay: 1 },
  'EXTRA WEAPON BAY 2': { kg: 500, bay: 1 },
  'G-UNIT': { kg: 1000, hp: 300, es: 2, total: 5 },
  'α-SYSTEM': { kg: 1000, cool: 2, dash: 3, load: 3, aim: 2, jump: 1 },
  'POWER GX +5': { kg: 200, total: 5 },
  'POWER GX +8': { kg: 250, total: 8 },
  'POWER GX +12': { kg: 350, total: 12 },
  'POWER GX +20': { kg: 500, total: 20 },
  'MOBILE EX +2': { kg: 200, mob: 2 },
  'MOBILE EX +5': { kg: 400, mob: 5 },
  'MOBILE EX +8': { kg: 600, mob: 8 },
  'WEAPON EX +2': { kg: 200, wp: 2 },
  'WEAPON EX +5': { kg: 400, wp: 5 },
  'WEAPON EX +8': { kg: 600, wp: 8 },
  'REPAIR EX +2': { kg: 200, repair: 2 },
  'REPAIR EX +5': { kg: 400, repair: 5 },
  'REPAIR EX +8': { kg: 600, repair: 8 },
};
const L2DEVK = { bay: 4, jump: [0, 10], aim: [0, 4, 6], cool: [100, 80, 60], dash: [0, 5, 10, 20], load: [4, 3, 2, 1], top: 999, lvTop: 25 };   // 段 → 熱の増え方 %、ダッシュと跳ぶ速さは、機体の % に足す数（% は L2BODY の [6]）、込め直しの数えの 1/4 の数、aim：武器の照準の速さの組から引く数。top：耐久と力の上の限り
// 機体ごとの配分総量と範囲。装置の加算前（tools/make_l2plates.py）。
const L2POWER = [
  { total: 46, mob: [10, 18], wp: [6, 17], repair: [14, 20] },
  { total: 60, mob: [10, 20], wp: [6, 25], repair: [14, 22] },
  { total: 65, mob: [10, 22], wp: [6, 30], repair: [14, 30] },
  { total: 62, mob: [10, 25], wp: [12, 21], repair: [20, 30] },
  { total: 43, mob: [5, 21], wp: [10, 24], repair: [1, 8] },
  { total: 52, mob: [12, 26], wp: [4, 15], repair: [8, 28] },
  { total: 58, mob: [12, 30], wp: [8, 26], repair: [3, 10] },
  { total: 68, mob: [20, 28], wp: [12, 30], repair: [15, 20] },
];
// ダッシュ・跳躍の初速倍率。全機体で 30 点にすると 90% に戻る。装置の補正はこの後に加える。
const L2MOBILE = [
  { 10: 100, 17: 110, 20: 120, 28: 130 },
  { 10: 100, 15: 110, 19: 120, 26: 130 },
  { 10: 100, 17: 110, 21: 120, 24: 130 },
  { 10: 90, 12: 100, 18: 110, 21: 120, 24: 130 },
  { 5: 90, 9: 100, 19: 110, 23: 120, 29: 130 },
  { 12: 90, 16: 100, 20: 110, 23: 120, 25: 130 },
  { 12: 90, 17: 100, 21: 110, 25: 120, 29: 130 },
  { 20: 100, 24: 110, 26: 120, 28: 130 },
].map((rates, n) => {
  for (let p = L2POWER[n].mob[0]; p < 30; p++) rates[p] ??= rates[p - 1];
  rates[30] = 90;
  return rates;
});
// 自機の装備の組 g（1 本の並び）：武器 7・装甲・段・装置 4・盾・機動力・武器点・修理。枠の番号は L2AT。空きは ''。武器の 7 は原作の置き場の数（$0606EA4A）
const L2AT = { arms: [0, 7], plate: 7, lv: 8, devs: [9, 13], sh: 13, mob: 14, wp: 15, repair: 16 }, L2ARMS0 = ['MG-120', 'MSL.45-A', 'SG-V20'], PLATE0 = ['LTM ASSAULT ARMOR', 20];
const padTo = (a, n) => [...a, ...Array(n).fill('')].slice(0, n), ownOf = n => L2BODY[n][10] || {};
// 機体 n の始めの組：機体の武器（後ろ）の前を、任務 1 の始めの 3 つの頭から、盾と合わせて持てる数まで埋める【案】（原作の機体 2〜7 は、機体の武器のほかが空き）。機体の武器だけで一杯なら（GARWIN）、盾は無い
function l2Start(n = 1) { const h = ownOf(n), own = h.arms || [], free = Math.max(0, L2BODY[n][9] - 1 - own.length); return [...padTo([...L2ARMS0.slice(0, free), ...own], L2AT.arms[1]), ...PLATE0, ...padTo(h.devs || [], L2DEVK.bay), own.length < L2BODY[n][9] ? 'SHIELD' : '', '', '', '']; }
// 任務 1 の初期装備から採用対象だけを使う。武器、装甲、段、装置、盾、MOBILE、WEAPON、REPAIR。
// 空き枠は末尾に寄せる。SHIELD は専用欄。固定装置は l2Set が加える。
const L2ORIGINAL = [
  [['SG-V20', 'MSL.45-A', 'MG-120', 'MG-100', 'ASR-15'], 'LTM ASSAULT ARMOR', 12, ['POWER GX +5', 'MOBILE EX +2'], 'SHIELD', 20, 15, 16],
  [['SG-V20', 'MSL.45-A', 'MG-120', 'PUNCH', 'ASR-15'], 'LTM ASSAULT ARMOR', 20, ['POWER GX +5', 'MOBILE EX +2'], 'SHIELD', 22, 21, 22],
  [['PUNCH_4'], 'XRM ASSAULT ARMOR', 6, [], '', 10, 6, 14],
  [['S-COBRA'], 'BRONTIC 3758', 5, ['G-UNIT'], '', 10, 12, 20],
  [['PUNCH_1'], 'FORCE-1', 2, [], '', 5, 10, 1],
  [['PUNCH_2', 'PR-FS1'], 'SOLID-L', 2, [], '', 12, 4, 8],
  [['MSL.100-S', 'GG-8015'], 'SOLID-L', 11, [], '', 12, 8, 3],
  [['G-CANNON', 'G-SHOT', 'G-SONIC', 'G-VIPER'], 'HYPER BRONTIC 9000', 9, [], '', 20, 12, 15],
];
function l2Original(n = 1) {
  const [arms, plate, lv, devs, ...rest] = L2ORIGINAL[n];
  return [...padTo(arms, L2AT.arms[1]), plate, lv, ...padTo(devs, L2DEVK.bay), ...rest];
}
// 機体 n に組 g を付けた物：付かない装甲なら、付く物の始めの 1 つ。段は機体の範囲に収める。持てる数 room をこえた枠の武器（盾も 1 つに数える。装置 EXTRA WEAPON BAY は 1 つずつ足す）と装置は付かない
//  外せない装置 own（機体の行の fix）は、装置の枠 K.bay の 1 つを使う。kg：付けた物の重さの合計（原作の単位 1 を 1 kg とする【案】）
function l2Set(n, g) { const Q = L2BODY[n], K = L2DEVK, own = ownOf(n).fix || [], add = g.slice(...L2AT.devs).slice(0, K.bay - own.length).filter(Boolean), D = [...own, ...add].map(q => L2DEVS[q]), sum = k => D.reduce((a, q) => a + (q[k] || 0), 0);
  const ok = q => L2PLATES[q].fits[n] === '1', nm = g[L2AT.plate], plate = ok(nm) ? nm : Object.keys(L2PLATES).find(ok), lv = clamp(g[L2AT.lv], Q[8][0], Math.min(K.lvTop, Q[8][1] + sum('lv'))), sh = g[L2AT.sh], room = Math.min(L2AT.arms[1], Q[9] + sum('bay')) - (sh ? 1 : 0), arms = g.slice(0, room).filter(Boolean);
  const carried = key => arms.reduce((total, name) => total + L2WPN[name][key], 0);
  const kg = L2PLATES[plate].kg * lv + sum('kg') + L2SHIELD.kind[sh][2] + carried('kg');
  const weaponPoints = L2SHIELD.kind[sh][3] + carried('points');
  return { own, add, D, sum, nm: plate, lv, sh, room, arms, kg, weaponPoints };
}
// 自動の枠は必要な武器点を先に確保し、残りを修理、武器の順に配る。
// 機体・装置を変更しても選択は保存し、出撃時の配分だけを補正する。
function l2Power(n, g, sum, need) {
  const base = L2POWER[n], total = Math.min(90, base.total + sum('total'));
  function range(key) {
    const [min, high] = base[key], max = Math.min(30, high + sum(key));
    const value = g[L2AT[key]];
    return { min, max, value: value >= min && value <= 30 ? value : null };
  }
  const mob = range('mob'), wp = range('wp'), repair = range('repair');
  const rates = L2MOBILE[n], normal = L2BODY[n][6][1];
  mob.standard = mob.max;
  while (mob.standard > mob.min && rates[mob.standard] !== normal) mob.standard--;
  mob.value ??= mob.standard;
  const remaining = total - mob.value;
  const reserve = wp.value ?? clamp(need, wp.min, wp.max);
  repair.value ??= clamp(remaining - reserve, repair.min, repair.max);
  wp.value ??= clamp(remaining - repair.value, reserve, wp.max);

  // 原作は総量を超えた分を先に減らす。個別の上限で余った点は配り直さない。
  const excess = Math.max(0, wp.value + repair.value - remaining);
  let rest = excess;
  for (const p of [repair, wp, mob]) {
    p.requested = p.value;
    const cut = Math.min(rest, p.value - p.min);
    rest -= cut;
    p.value = Math.min(p.max, p.value - cut);
  }
  const left = total - mob.value - wp.value - repair.value;
  return { total, mob, wp, repair, left, excess, shortage: Math.max(0, need - wp.value) };
}
// 機体 n に組 g を付けた時の値。守り p は傷の式の行 [1000 − 6p, 400p]（armDmg）になる
//  重さ：機体の重さは始めの組を付けた重さとみて、そこからの差をそのまま足す【案】。原作は、積める重さの上限があるだけで、動きは重さで変わらない。ここでは重さがそのまま効くので、上限は置かない
//  tune：機体の値の組に掛ける数（tuneTo）。跳ぶ速さを上げる装置は、脚の力を速さの 2 乗で上げる（跳ぶ勢い legE は、脚の力にほぼ比例する）
function l2Fit(n = 1, g = l2Start(n)) { const Q = L2BODY[n], K = L2DEVK, { D, sum, kg, ...set } = l2Set(n, g), most = k => Math.max(0, ...D.map(q => q[k] || 0)), p = L2PLATES[set.nm].p.map(r => r[set.lv]), more = k => Math.min(K.top, k);
  const power = l2Power(n, g, sum, set.weaponPoints);
  const top = Q[6][1], mobile = L2MOBILE[n][power.mob.value];
  const dash = (mobile + K.dash[most('dash')]) / top, leg = ((mobile + K.jump[most('jump')]) / top) ** 2;
  return { ...set, power, mobile, hp: more(Q[2] + sum('hp')) / Q[2], mend: Q[11][0], heal: Q[11][1], p, arm: p.map(v => [1000 - 6 * v, 400 * v]), load: 1 + (kg - l2Set(n, l2Start(n)).kg) / B.M, pow: more(Q[7] + sum('pow')) * 2 ** most('es'), aim: K.aim[most('aim')], quick: K.load[most('load')], ana: most('ana'), tune: { vDash: dash, vBack: dash, aDrive: dash, fJump: leg, fLeg1: leg, fLeg2: leg, fuelT: 100 / K.cool[most('cool')] } }; }
// 武器 q の込め直しの時間（f）：撃つ間 cd ＋ 数え ＋ 1。装置 HI SPEED RELOADER は、数えを 4 で割って quick 倍にする
const l2Rel = (a, q) => a.fit.quick < 4 && q.rel ? q.cd + 1 + (q.rel - q.cd - 1 >> 2) * a.fit.quick : q.rel;
//  手に持つ武器と持たない武器（行の欄 sub。検証 625.1。実）：手に持つ武器どうしは持ちかえ（cur・use）、撃つ入力 fire で撃つ。持たない武器（誘導弾・S-COBRA）は、手の武器を撃ちながらでも盾を構えていても、
//   入力 subs（押している枠の番号の並び）で撃つ。手に持つ武器が 1 つも無ければ、始めの枠を選んだままにする（fire で撃つ）
//   原作は、ほかの枠の武器を持ちかえるのも同じボタン（枠ごとに 1 つ）。2 つを同じ f に押すと両方出ない決まりは、読み取りの都合と見て入れない【案】
//   ガンハザードの主武器と特殊武器も、原作で別のボタンなので、同じ仕組みで撃つ。引き金は 1 つで、撃つ枠 sub を選んでおく（原作は X で次へ。弾の尽きた枠は飛ばす。読 $C4:2AB1）
const SUBOF = { l2: id => L2WPN[id].sub, g: id => ghWpn(id)[0].sub };
const subAll = a => a && SUBOF[a.kit] ? a.slots.map((_, i) => i).filter(i => i !== a.use && SUBOF[a.kit](a.slots[i])) : [];
const subSlots = a => { const all = subAll(a); return a && a.kit === 'g' ? all.includes(a.sub) ? [a.sub] : all.slice(0, 1) : all; };   // 今、引き金のある枠
const subTurns = a => a && a.kit === 'g' ? subAll(a).filter(i => a.ws[i].n > 0) : [];   // 選べる枠
function subNext(a) { const L = subTurns(a), [now] = subSlots(a); if (L.length) a.sub = L.find(i => i > now) ?? L[0]; }
// 枠 i の引き金 on と、押した瞬間 press。前の拍の押し具合 pf は、手の武器どうしで 1 つ（押したまま持ちかえても、押した瞬間にはならない）、持たない武器は枠ごと
const subName = (a, i) => a.kit === 'g' ? ghName(a.slots[i]) : a.slots[i];
function pulls(a, inp) { const hand = a.use, subs = subSlots(a), on = i => i === hand ? !!inp.fire : subs.includes(i) && !!inp.subs && inp.subs.includes(i), was = a.pf, press = i => on(i) && !was[i === hand ? 'hand' : i]; a.pf = Object.assign([], { hand: on(hand) }); for (const i of subs) a.pf[i] = on(i); return { hand, subs, on, press }; }
function l2Arms(slots = L2ARMS0, sh = 'SHIELD', fit = l2Fit()) { const ws = {}, i0 = Math.max(0, slots.findIndex(nm => !L2WPN[nm].sub)); for (const nm of slots) ws[nm] = Object.assign({ cd: 0, mag: L2WPN[nm].mag ?? 0, res: L2WPN[nm].res ?? 0, rel: 0 }, L2WPN[nm].fill ? { t: 0, on: false, hit: new Map() } : {}); return { kit: 'l2', slots, sh: { nm: sh, ar: L2SHIELD.kind[sh][0], hp: L2SHIELD.kind[sh][1] }, cur: i0, use: i0, ws, pf: [], fit, pow: fit.pow }; }   // 間・弾倉・込め直しは武器ごと（ws）
// held：持ち越す分（今の武器・レベル・残り P）。無ければゲームの始め
function valkenArms(held) { const h = held || { cur: 0, lv: [1, 0, 0, 1, 0], p: [4, 3, 4, 5, 5] }; return { kit: 'v', cur: h.cur, use: h.cur, lv: h.lv.slice(), p: h.p.slice(), mag: VWPN.mgN, rel: 0, cd: 0, la: VWPN.laE, laT: 0, laN: 0, laR: 0, laOut: false, laOn: false, laIn: new WeakMap(), ms: VWPN.msN, msK: 0, pu: Infinity, np: VWPN.npE, c: null, pf: false }; }
function armsNext(a, dir) { for (let i = 1; i <= 5; i++) { const k = (a.cur + i * (dir || 1) + 10) % 5; if (a.lv[k]) { a.cur = k; return k; } } return a.cur; }
function armsPick(w, kind) { const m = w.m; if (kind === 'H') { const over = Math.floor(hpN(w) + 64) - 256; m.hp = Math.min(m.hpMax, m.hp + 64 * w.dmgJ); note(w, 'chipH'); if (over > 0) gain(w, 10 * (over >> 4)); return; }   // H：耐久力 ＋64、上限 256。あふれた分は 16 ごとに 10 点（原作 $82:E167）。ほかは一式の決まり（KITS の pick。返す値は点）
  gain(w, kitOf(m).pick(w, m, kind) || 0); }
// ── 武器の一式（KITS）：作品ごとに、撃つ（fire）・切りかえ（first・next）・名前（name）・表示（hud）・箱を取る（pick）を 1 行の表で持つ（設計の見直し 08 の 2.1）。
//  一式は機体の m.wv.kit（'v'・'l'・'l2'）で引く。武器を持たない機体（m.wv が無い。試験の世界と試験場）は 'none'：P のバルカンだけ。
//  game：弾の威力の単位を引く作品（GAME_U[game].hit × DMGJ が威力 1 あたりの J。見直し 08 の 2.2）。fire の c は stepCore の中の物（機体・入力・砲の形・撃つ道具）
//  next は次の武器へ進め、最後を越えたら true を返す（画面はそこで主砲に切りかえる）。first は最初の武器へ戻す
const slotNext = (a, has = () => true) => { for (let i = a.cur + 1; i < a.slots.length; i++) if (has(a.slots[i])) { a.cur = i; return false; } return true; };   // レイノス・レイノス2：枠を順に
//  弾の残り（検証 412 章。試作 450）：どの武器も同じ形「弾 残り/弾倉 予備 n 込め直し」。q：弾倉 mag と予備 res の始めの数、s：今の数（rel・rest は残りの秒）
// 計器の行（欄 stock。page.html の gaugePut が描く）：{ n 名前, on 手に持つ, q 残りの割合 0〜1（無ければ棒を出さない）, t 後ろに出す文 }。ammoOf は弾の行の q と t
const ammoOf = (q, s) => ({ q: q.mag === Infinity ? null : clamp(s.mag / q.mag, 0, 1), t: [q.mag === Infinity ? s.mag > 0 ? '' : '弾なし' : Math.max(0, Math.ceil(s.mag)) + '/' + q.mag, q.res ? '予備 ' + s.res : '', s.rel > 0 ? '込め直し' : s.rest > 0 ? '戻り待ち' : ''].filter(Boolean).join(' ') });
//  盾（欄 shield。持たない一式は null）：front は前から来た物を決まり GUARD で防ぐ（ヴァルケン。下の guardMul）。plate は機体と一緒に動く板で、板に触れた弾だけが止まる（レイノス2。下の plateContact）。
//   down：離してから下ろしきるまでの f。その間は構えたままで、守り、撃てない（ヴァルケン $82:9194 ＋ レイノス2 の盾の物の箱。検証 550.2。プ＋実）
//  iA：持っている武器の回しにくさ（慣性の比。いちばん軽い武器を 1）。腕が銃を振るのに使う仕事はどの武器でも同じとみて、回る速さは 1/√iA（½Iω² が同じ）。
//   比は原作の照準の速さから：原作は一定の速さで、速さ ＝ 腕の力 ÷ 回しにくさ と読んだ（レイノス・レイノス2。検証 310）。ヴァルケンは武器で変わらない。いちばん軽い武器の速さは機体の値 aimRate（ユーザーの決定 2026-12-22：差だけ付ける。設計の見直し 63）
//  持ちかえ（検証 373.3。試作 395。入れるのは【案】）：選んだ武器 a.cur と、撃つ武器 a.use は別に持つ。違う間は撃てず、前の武器の決まり（一式の欄 off が返す名前）が済んだ拍に替わる。
//   keep：弾はそのままですぐ。wait：自機の弾が 1 つも無くなるまで待つ。gone：出ている弾を消してすぐ。hold：線を出している間は選ぶこともできない（レイノス2 のレーザー。検証 296.4。プ）
//   待つ間は引き金を引いていないのと同じなので、引いたままなら替わった拍に撃ちはじめる
//  込め直し（検証 375。試作 397）：3 作品とも、込め直しが進むのは、その武器を持っている間だけ（いつもの式）。レイノスは数えが 1 つで、2 丁の銃のどちらを持っていても進む。レイノス2 は、戻した時に始めからやり直す（下の take）
//  入れていない決まり【案】：レイノス2 の「替えると腕が真上から下りる」「押し直さないと撃てない」（タッチ操作で撃ち続けたまま替えるため）、ヴァルケン場面 10 で LASER と PUNCH を選べない（画面の仕組みの都合と見られるため）
//  水平にだけ撃つ武器（一式の欄 flat）を持つ間は、照準も前（水平）に置く。替えたあとは水平から動く（検証 375.1。プ＋実）。原作は替わった f に水平になるが、試作は腕の回る速さで動く（弾は始めから水平。下の gunDir）
const gunDir = (m, flat) => flat ? (m.facing > 0 ? 0 : Math.PI) : m.aim;   // 弾を出す向き：水平にだけ撃つ武器は前、ほかは照準
const SWAP = { keep: {}, wait: { done: w => !w.shots.some(inSlot(true)) }, gone: { done: w => { w.shots = w.shots.filter(q => !inSlot(true)(q)); return true; } }, hold: { may: (K, a) => !K.lit(a) } };
function nextArm(m) { const K = kitOf(m), a = m.wv, q = a && SWAP[K.off(a)]; return q && q.may && !q.may(K, a) ? false : K.next(a); }   // 次の武器を選ぶ（画面のボタン）。返す値は一式の next と同じ
// 持ちかえのボタンで順に届く武器の並び [選んでいる印 cur, 名前]（一時停止の間に選ぶ列。検証 637）
function armList(m) { const K = kitOf(m), out = []; if (!m.wv) return out; const a = Object.assign({}, m.wv); K.first(a); do out.push([a.cur, K.name(a)]); while (!K.next(a)); return out; }
function armReady(w, m) { const a = m.wv; if (!a || a.use === a.cur) return true; const q = SWAP[kitOf(m).off(a)]; if (q.done && !q.done(w)) return false; a.use = a.cur; if (kitOf(m).take) kitOf(m).take(a); return true; }   // 一式の欄 take：替わった拍に、新しい武器の数えを始めの値にする
// 欄 lead の武器：押した f（go）から lead f 目に true（弾や拳が出る拍）。欄が無ければその場
// 照準の速さの組 0〜31 → 自動の照準の速さ（1024 分の 1 周／f。BANK00.BIN の $06025563 から 5 バイトおき。検証 310.2・632.2。プ）
const L2TURN = [64, 60, 58, 56, 54, 52, 50, 48, 46, 44, 42, 40, 38, 35, 31, 28, 24, 22, 20, 18, 16, 14, 12, 10, 8, 7, 6, 5, 4, 3, 2, 1];
//  dueOut：残りの時間 a[k] を 1 拍ずつ減らし、尽きた拍に true。始めは『f × F ＋ 1 拍』を入れる（入れた拍を数えない）
function dueOut(a, k, dt) { const H = 0.5 * dt, out = a[k] > H && a[k] - dt <= H; a[k] = Math.max(0, (a[k] || 0) - dt); return out; }
function leadOut(a, q, dt, go) { return q.lead ? dueOut(a, 'lead', dt) : go; }
// 一式の欄 ev：武器と盾の出来事の音の番号（検証 401）。swap 武器の切りかえ、lock 照準の固定の切りかえ、reload 弾倉の入れ替えの始め、guard 盾を構えた、lower 盾を下ろし始めた。無い一式は鳴らさない
const KITSE = { v: { swap: '00', guard: '31' }, l2: { swap: '84', lock: '80', reload: '81', guard: '82' }, g: { guard: '26', lower: '26' } };
const KITS = {
  none: { game: 'v', ev: KITSE.v, cross: 1, shield: { front: 1, down: () => 4 }, iA: () => 1,
    fire: c => { const { w, m, inp, dt, fr, P, fire, mgDir, HALF_F } = c; if (inp.fire && m.cdMG < HALF_F) { m.cdMG = MG.cd; fire(MG.j, MG.v, 0, mgDir()); } },
    first: () => {}, next: () => true, name: () => 'バルカン', stock: m => [{ n: 'バルカン', on: 1, t: 'L' + m.lv + ' P' + m.chips + '/4' }],
    pick: (w, m, kind) => { m.chips++; if (m.chips >= 4) { m.chips = 0; m.lv++; } } },   // 武器を持たない機体は、前のとおり P を 4 個でレベルの数だけ上げる
  l2: { game: 'l2', ev: KITSE.l2, shield: { plate: () => L2SHIELD.plate, down: () => 6 }, iA: m => L2TURN[0] / L2TURN[Math.max(0, (L2WPN[m.wv.slots[m.wv.cur]].grpA || 0) - m.wv.fit.aim)],
    fire: c => { const { w, m, inp, dt, fr, P, fire, mgDir, HALF_F } = c; const A_ = m.wv, F = 1 / 60, { hand, subs, on, press } = pulls(A_, inp);
    if (press(hand) && L2WPN[A_.slots[hand]].z) A_.out = true; for (const k in A_.ws) A_.ws[k].cd -= dt;
    // 選んでいない武器の充填や再起動待ちも進める。
    A_.slots.forEach((k, i) => {
      const g = L2WPN[k], state = A_.ws[k];
      if (g.k === 'op') cobraArm(w, m, state, g, press(i));
      else if (g.k === 'la') laserStep(w, m, fr, state, g, on(i));
      else if (g.fill) fillStep(w, m, state, g);
    });
    for (const i of [hand, ...subs]) KITS.l2.shoot(c, A_.slots[i], on(i), press(i)); },
    // 武器 nm を 1 拍進めて撃つ（on 引き金、press 押した瞬間）
    shoot: (c, nm, on, press) => { const { w, m, dt, fr, HALF_F } = c, A_ = m.wv, q = L2WPN[nm], F = 1 / 60, a = A_.ws[nm]; a.rel -= dt;
    if (q.k === 'pu') { const go = press && a.cd < HALF_F && a.mag >= 1; if (go) { a.cd = q.cd * F; a.seT = q.seAt * F + dt; if (q.lead) a.lead = q.lead * F + dt; } if (dueOut(a, 'seT', dt)) armOut(m, q.se); if (leadOut(a, q, dt, go)) { a.mag--; l2Punch(w, m, fr, q); } return; }
    if (q.fill) return;
    if (press && q.run) a.run = q.run * F; const trig = (q.hold ? on : press) || a.run > HALF_F; a.run = (a.run || 0) - dt;   // run：1 回押すと、離してもこの長さだけ続けて出る（検証 298.2）
    const bk = q.bank || 'b', room = w.shots.filter(s => s.bank === bk).length + q.n <= L2BANK[bk];   // 弾の置き場に、1 回分の空きがある時だけ撃てる
    // lead：押すと腕を振りはじめ、lead f 目に弾が出る（弾と力が減るのも、その時）。振りはじめたら、離しても出る
    if (trig && a.mag <= 0 && !(a.res > 0) && !q.fill) note(w, 'dry');
    let go = trig && room && (!q.pow || A_.pow > 0) && a.mag > 0 && a.cd < HALF_F && a.rel < HALF_F; if (go) { a.cd = q.cd * F; if (q.lead) { a.lead = q.lead * F + dt; a.windF = clockOf(w, dt); } }
    go = leadOut(a, q, dt, go) && room;
    if (go) { A_.pow = Math.max(0, A_.pow - (q.pow || 0)); l2Volley(w, m, fr, q); if (q.shell) l2Case(w, m, fr); m.ev.push('mg'); a.shotF = clockOf(w); if (!(a.shotF - a.litF < q.litGap)) a.litF = a.shotF;   /* 光は、出てから litGap f は出し直さない */ if (!q.seGap) armOut(m, q.se); a.mag = Math.max(0, a.mag - (q.k === 'ms' ? q.n : 1));   // 誘導弾は出た数だけ減る（検証 296.2）
      if (a.mag <= 0 && a.res > 0) { a.res--; a.mag = q.mag; a.rel = l2Rel(A_, q) * F; if (q.rel) m.ev.push('reload'); } }
    // seGap：連射の間、弾とは別の拍子で鳴る撃つ音の間 f（検証 415.3。実）。無ければ 1 発ごと（上）
    if (q.seGap && a.shotF != null) { const c = clockOf(w); if (c - a.shotF <= q.cd + 1 && c - (a.seF ?? -q.seGap) >= q.seGap) { a.seF = c; armOut(m, q.se); } } },   // 1 回撃つと弾倉が 1 減る（弾が何個出ても。実）。予備の弾倉が尽きたら撃てない（原作どおり）
    zoom: a => a.out ? L2WPN[a.slots[a.cur]].z : 256,   // 選んでいる武器の画面の倍率（cam.js の LENS。検証 296.1）。欄 out：倍率のある武器を撃つか、持ちかえたら立つ（それまでは、どの武器も選んでいない。検証 552）
    glow: (a, now) => { const nm = a.slots[a.use], t = a.ws[nm].litF; return L2WPN[nm].lit && t != null ? [L2WPN[nm].lit, now - t] : null; },   // 銃口の光：[絵の名前, 撃ってからの f]。絵のコマが尽きたら描かない。銃に付いて動き、次を撃つと始めのコマに戻る（$060D1880。プ＋実。試作 538）
    // G-SONIC。入力から 2〜35 f は拳を出し、19 f 目からは弾の絵で光を描く（l2sonic.py）。
    sonic: (a, now) => {
      if (a.slots[a.use] !== 'G-SONIC') return null;
      const state = a.ws['G-SONIC'], f = now - state.windF;
      if (state.windF == null || f < 2 || f > 35) return null;
      const reach = [1, 2, 5, 9, 15, 10, 6, 2, 2, 1][f - 15] || 0;
      const light = f < 14 ? 1 + Math.floor((f - 2) / 4) : f < 19 ? 4 + (f - 14) % 3 : 0;
      return { reach, light };
    },
    held: a => L2WPN[a.slots[a.cur]].gun,   // 手に持つ武器の絵（原作の種類の番号。無い武器は、手に何も持たない。試作 523）
    first: a => { a.cur = Math.max(0, a.slots.findIndex(nm => !L2WPN[nm].sub)); }, next: a => { a.out = true; return slotNext(a, nm => !L2WPN[nm].sub && (a.ws[nm].mag > 0 || a.ws[nm].res > 0 || L2WPN[nm].fill) && !(a.ws[nm].rest > 0)) /* 弾も予備も無い武器は飛ばす（$0602DBCE。検証 375.2。プ） */; }, name: a => a.slots[a.cur], take: a => { const nm = a.slots[a.use], q = a.ws[nm]; if (q.rel > 0) q.rel = l2Rel(a, L2WPN[nm]) / 60; q.lead = 0; }, off: a => L2WPN[a.slots[a.use]].k === 'la' ? 'hold' : 'keep', lit: a => a.ws[a.slots[a.use]].on, hum: a => { const nm = a.slots[a.use]; return L2WPN[nm].k === 'la' && a.ws[nm].on ? L2WPN[nm].se : ''; }, flat: a => L2WPN[a.slots[a.use]].flat,
    stock: (m, a, w) => { const e = a.fit.ana && w ? aimedAt(w) : null;
      return [...a.slots.map((nm, i) => ({ n: nm, on: i === a.cur || !!L2WPN[nm].sub, ...(L2WPN[nm].k === 'op' && !m.P.cobra ? { t: 'この機体では使えない' } : ammoOf(L2WPN[nm], a.ws[nm])) })),
        { n: '力', q: a.pow / a.fit.pow, t: Math.ceil(a.pow) + '/' + a.fit.pow }, { n: '盾', t: '' + Math.ceil(a.sh.hp) }, ...(e ? [{ n: '敵の耐久', q: e.hp / e.hp0, t: hpText(e) }] : [])];
    }, pick: () => {} },
  l: { game: 'l', shield: null, iA: m => LWPN.turn[1] / (LWPN.turn[m.wv.slots[m.wv.cur]] || LWPN.turn[1]),   // 弾を防ぐ盾は無い（原作の SHIELD は耐久力の品。レイノス 解析 02）
    fire: c => { const { w, m, inp, dt, fr, P, fire, mgDir, HALF_F } = c; const a = m.wv, id = a.slots[a.use], K = LWPN.k[id], F = 1 / 60, LP = 60 * LY_PX, pw = LWPN.pw[id]; a.cd -= dt; if (LWPN.rel[id]) { a.rel -= dt; if (a.n[a.use] <= 0 && a.rel < HALF_F) a.n[a.use] = LWPN.n[id]; }   // 込め直しの数えは、込め直せる銃を持っている間だけ進む
    if (inp.fire && a.n[a.use] > 0 && a.cd < HALF_F && shotRoom(w, true)) {   /* BURST も撃つ */ a.cd = LWPN.cd[id] * F;
      if (--a.n[a.use] <= 0 && LWPN.rel[id]) a.rel = LWPN.rel[id] * F;   // LWPN の n・rel
      const base = gunDir(m, LWPN.flat[id]), v = LWPN.v[id] * LP;
      const one = (ang, extra) => { const c = Math.cos(ang), s_ = Math.sin(ang); const q = Object.assign({ x: fr.muz[0], y: fr.muz[1], vx: c * v + m.vx, vy: s_ * v + m.vy, life: 3, big: 0, own: 1, wd: pw, seH: armSe(m, LWPN.seH[id]), art: LWPN.art[id], skip: LWPN.skip[id], mir: [c < 0, 0] }, J ? { p: J / nShot } : {}, extra); w.shots.push(q); };
      // dirs：弾の向き。散弾の、真下より後ろへ（間の角の半分をこえて）向く 1 発は出ない（真下で 2 発。検証 321.3。実）
      const J = lwRecoil(id), nShot = K === 'sc' ? 3 : 1, dirs = (K === 'sc' ? [-1, 0, 1] : [0]).map(d => base + d * LWPN.scStep).filter(g => K !== 'sc' || Math.sin(g) > 0 || Math.cos(g) * m.facing > -Math.sin(LWPN.scStep / 2)).slice(0, shotFree(w, true));   // 枠の空きの数だけ出る（検証 427.2。実）。反動も出た数の分
      if (J) m.rcv += J * dirs.length / nShot / P.gunM;   // 反動のある弾は、反動を弾の数で分けた運動量を持つ（案 A）
      if (K === 'mg') one(base);
      else if (K === 'sc') { for (const g of dirs) one(g); }
      else if (K === 'gl') one(base, { grav: 1, bl: ['ly1', 'lygl'] });
      else if (K === 'bz') one(base, { boom: armSe(m, LWPN.seB[id]) });
      else if (K === 'hm') one(base, { pm: 2, turn: LWPN.hmTurn, life: 5, bl: [null, 'ly1'] });   // 地形に当たると爆発を 1 つ残す（$74D4。検証 321.3。実）
      else if (K === 'pr') one(base, Object.assign({ pierce: 1, per: LWPN.prPer }, LWPN.light[id] ? { light: 1 } : {}));   // 敵を突き抜ける光（E-AS・E-CN）。どれも地形で消える（BURST は原作も。$743C）
      else if (K === 'dd') one(base, { path: 'dd', life: 6, nohit: 1 });
      else if (K === 'bu') one(base, { path: 'bu', per: 4, bmode: 0, bf: Math.cos(base) >= 0 ? 1 : -1, life: 600 / 60 });   // BURST（レイノス 解析 32。プ：$E728・$743C・$755A）：威力 1（表は 0 だが、弾を作る処理が 1 を入れる）。動きは LYPATH   // D-D 本体は当たりを見ない（$72C8 は当たりの処理を呼ばない）
      m.ev.push('mg'); muzLit(w, fr.muz[0], fr.muz[1], LWPN.lit[id], K === 'hm' ? { vx: -Math.cos(base) * LWPN.v[id] } : {}); armOut(m, LWPN.se[id]); } },
    zoom: a => LWPN.z[a.slots[a.cur]], first: a => { a.cur = 0; }, next: slotNext, name: a => LWPN.name[a.slots[a.cur]], off: () => 'keep', flat: a => LWPN.flat[a.slots[a.use]],
    stock: (m, a) => a.slots.map((id, i) => ({ n: LWPN.name[id], on: i === a.cur, ...ammoOf({ mag: LWPN.n[id] }, { mag: a.n[i], rel: i === a.cur && !(a.n[i] > 0) && LWPN.rel[id] ? a.rel : 0 }) })), pick: () => {} },   // 原作レイノスに箱は無い
  // ガンハザード。主武器は手の武器、特殊武器は手に持たない武器（subSlots）
  g: { game: 'g', ev: KITSE.g, shield: { plate: m => m.P.plates[m.wv.sh.size], up: m => m.P.guardF[m.wv.sh.fast], down: m => m.P.guardF[2] }, iA: () => 1,
    // 間・込め直し・補充は、引いていない武器でも進む。殴っている間は、ほかの武器を撃てない
    fire: c => { const { m, inp, dt, P, HALF_F } = c, A_ = m.wv, F = 1 / 60, { on, press } = pulls(A_, inp); A_.low = !!inp.crouch;
      A_.ws.forEach((q, i) => { const [R, l] = ghWpn(A_.slots[i]); q.cd -= dt; if (R.rel && q.n <= 0 && dueOut(q, 'rel', dt)) q.n = R.mag[l]; if (R.fill && !(on(i) && q.n > 0) && q.n < R.mag[l] && (q.back += dt) >= R.fill[l] * F - HALF_F) { q.back = 0; q.n++; } });
      const fist = A_.ws.find(q => q.sw != null); if (fist && (fist.sw += dt) >= P.swing.reduce((t, r) => t + r[0], 0) * F - HALF_F) fist.sw = null;
      A_.slots.forEach((_, i) => KITS.g.shoot(c, i, !fist && on(i), press(i))); },
    // 枠 i の武器を 1 拍進めて撃つ（pull 引き金、press 押した瞬間）
    shoot: (c, i, pull, press) => { const { w, m, dt, fr, P, HALF_F } = c, a = m.wv.ws[i], [Q, L] = ghWpn(m.wv.slots[i]), F = 1 / 60, px = GAME_U.g.px, pw = Q.pw[L];
      const want = pull && a.n > 0, on = want && a.cd < HALF_F && (Q.out ? press && !(podsOf(w, m).length >= Q.max) : Q.gap || shotRoom(w, true)) && (!Q.salvo || press && !w.shots.some(q => q.own && q.salvo)); if (Q.hum && Q.se && a.lit && !want) armOut(m, Q.se); a.lit = want;   // lit：光が出ているか。消えた時に終わりの音
      if (Q.arm) { if (!pull || !press) return; a.sw = 0; a.shot = 1; armOut(m, Q.se);
        const all = P.swing.flatMap(([f, , at]) => Array(f).fill(at && onBody(P, at))), lead = all.findIndex(at => at), to = all.findLastIndex(at => at) + 1, reach = all.slice(0, to);
        w.shots.push({ x: m.x, y: m.y, vx: m.vx, vy: m.vy, life: to * F, releaseF: lead, art: 0, limb: reach, face: m.facing, big: 0, own: 1, wd: pw, lv: L, thick: Q.r * px, seH: armSe(m, Q.seH), seG: armSe(m, Q.seG), lull: Q.lull, eJ: kitJ(m), punch: 1, bl: Q.bl }); return; }
      if (Q.arc) { if (!want) { a.tgt = null; return; } const now = clockOf(w), q = arcTo(w, m, fr, Q.arc[L], a); m.beam = { art: Q.art, tier: L, ...arcPath(w, fr.muz, m.aim, q && q.at, now) };
        if (q && now - (a.beat ?? -Q.gap) >= Q.gap) { a.beat = now; a.n--; harmEn(w, q.en, enDmg(w, { wd: q.kept ? pw / 4 : pw, lv: L, eJ: kitJ(m) }, q.en)); } return; }
      if (want && Q.gap) { const now = clockOf(w);   // 光の線：引いている間出て、最初に当たった敵か地形で止まる。gap f に 1 回、止まった所に傷と光が出る。盾の板に当たると、傷は 1/4 で、光は地形と同じ（読 $C1:B980〜BA2B）。反動は無い
        const [[en, len] = []] = beamCast(w, m, fr, laserEnd(w), Q.art + (L + 1), 0, Q.r[L] * px, undefined, true), [, , x, y] = m.beam.p;
        if (now - (a.beat ?? -Q.gap) >= Q.gap && (en || solidAt(x, y))) { a.beat = now; if (en && !en.hard) harmEn(w, en, enDmg(w, { wd: len ? pw : pw / 4, lv: L, eJ: kitJ(m) }, en)); blastAdd(w, Q.bl[!en ? 1 : len ? 0 : 2], x, y); } }
      if (!on) return; a.shot = 1; a.cd = Q.cd[L] * F; a.back = 0; if (--a.n <= 0 && Q.rel) a.rel = Q.rel[L] * F + dt; m.ev.push('mg'); if (Q.gap) return;
      if (Q.out) { Q.out(w, m, fr, Q, L); return; }
      // lob：山なりに落ちる弾。出る速さを airK 倍にして、本物の重力で原作と同じ弧を描く。fall：原作では落ちない弾を、速さはそのままで、本物の重力で落とす
      const lob = !!Q.lob, Y = Q.fly, v = pxf(Q.v[L], px) * (lob ? airK() : 1), p = Y ? 0 : ghKg(Q) * v, dirs = (Q.dirs ? Q.dirs[L] : [0]).slice(0, shotFree(w, true)), turn = Y && Y.turn && Y.turn[L] * Math.PI / 128;
      const [x, y] = Q.from === 'body' ? [m.x, m.y] : Q.from === 'top' ? fr.loc([0, P.head]) : fr.muz, to = Q.way === 'front' ? (m.facing > 0 ? 0 : Math.PI) : Q.way === 'up' ? Math.PI / 2 : m.aim;
      if (Q.from) impulse(m, x, y, -Math.cos(to) * p, -Math.sin(to) * p); else m.rcv += p * dirs.length / P.gunM;   // 銃口からの反動は腕で、体に付いた砲の反動は体で受ける
      for (const d of dirs) { const g = to + d * m.facing * Math.PI / 128; w.shots.push({ x, y, vx: Math.cos(g) * v + m.vx, vy: Math.sin(g) * v + m.vy, life: Q.life ? Q.life * F : Q.lob || Q.ric || Y ? 8 : 3, big: 0, own: 1, art: Q.art, tier: Q.crew ? w.st && w.st.tier : L, wd: pw, lv: L, bl: Q.bl, ...(Q.jolt && { jolt: Q.jolt[L] }), ...(Q.blast && { blast: { r: Q.blast[L], me: Q.pw[0] / 4 } }), ...(Y ? { ...Y, turn, h: g, to, base: [m.vx, m.vy], kg: Q.kg, k: 0, seek: SEEK.g } : { p }), ...(Q.tail && { tail: Q.tail }), ...(Q.salvo && { salvo: 1 }), ...(Q.pass && { pierce: 1, pass: Q.pass[L] }), ...((lob || Q.fall) && { grav: 1 }), ...(Q.ric && { ric: Q.ric[L], ricSe: armSe(m, Q.ricSe), rest: Q.rest }), ...(Q.run && { ball: { r: Q.run.r * px, e: 0, mu: 0 }, om: 0, run: pxf(Q.run.v, px) * Math.sign(Math.cos(g)), landSe: armSe(m, Q.run.se) }), ...(Q.lay && { lay: { ...Q.lay, f: (Q.lay.f || Q.jolt)[L], r: (Q.lay.r || 0) * px } }), ...(Q.flow && { flow: m.facing }) }); }
      if (!Y && !Q.life) muzLit(w, x, y, Q.lit || 'ghmuz', { tier: L }); armOut(m, Q.se); if (!Q.lob && !(Q.sub && Q.kg) && !(a.n % (Q.shell || 1))) casing(w, m, m.x, m.y); },
    zoom: a => ghWpn(a.slots[a.cur])[0].z || 256, first: a => { a.cur = 0; }, next: a => slotNext(a, id => !SUBOF.g(id)), name: a => ghName(a.slots[a.cur]), off: () => 'keep', flat: () => 0, hum: a => a.ws.reduce((h, q, i) => h || q.lit && ghWpn(a.slots[i])[0].hum || '', ''),
    stock: (m, a) => a.slots.flatMap((id, i) => { const [Q, L] = ghWpn(id), s = a.ws[i]; return Q.sub && i !== a.cur && !subSlots(a).includes(i) ? [] : { n: ghName(id), on: i === a.cur || !!Q.sub, ...ammoOf({ mag: Q.mag[L] }, { mag: s.n, rel: s.n > 0 ? 0 : s.rel }) }; }), pick: () => {} },
  v: { game: 'v', ev: KITSE.v, shield: { front: 1, down: () => 4 }, iA: () => 1,
    fire: c => { const { w, m, inp, dt, fr, P, fire, mgDir, HALF_F } = c; const a = m.wv, k = a.use, L = Math.max(1, a.lv[k]) - 1, F = 1 / 60, press = inp.fire && !a.pf; a.pf = !!inp.fire; a.cd -= dt; a.rel -= dt;
      const shot = n => { muzLit(w, fr.muz[0], fr.muz[1], VWPN.lit[k]); if (VWPN.shell[k] && n % VWPN.shell[k] === 0) casing(w, m, m.x, m.y); };   // 撃った時の光と薬莢。n：何回目か（0 から）
    const c1 = clockOf(w), tick = c1 !== a.c, want = () => k === 1 && inp.fire && a.la > 0; a.c = c1;   // tick：原作の 1 f に 1 回数える物（どれも上の VWPN の注）
    if (tick) {   // 力が進むのは、今使っている武器だけ（検証 422 章）
      laserW(a, k === 1, want(), VWPN.laW[L]);
      if (a.laR) { a.laT = 0; if (!a.laOut && c1 % VWPN.laUse === 0) a.la = Math.max(0, a.la - 1); } else if (k === 1 && a.la < VWPN.laE && ++a.laT > VWPN.laBack[L]) { a.la = VWPN.laE; a.laT = 0; }
      if (k === 1 && !a.laR && a.la < VWPN.laE) trail(w, TRAIL.vmote, c1, m.x, m.y);   // 力が満ちるまで、機体のまん中へ火花が集まる（$84:87F0。プ＋実。試作 598）
      if (k === 3) a.pu = Math.min(VWPN.puCap[L], a.pu + (a.cd >= HALF_F ? 0 : 1)); if (k === 4 && c1 % VWPN.npBack === 0) a.np = Math.min(VWPN.npE, a.np + 1); }
    if (k === 0 && inp.fire && a.cd < HALF_F && a.rel < HALF_F && shotRoom(w, true)) {   // バルカン：20 発撃つと、次の 1 発まで間があく（実：48・36・21 フレーム）
      a.cd = VWPN.mgCd[L] * F; fire(MG.j, MG.v, 0, mgDir()); Object.assign(w.shots[w.shots.length - 1], { art: VWPN.art[k][L], wd: VWPN.mgDmg[L], ric: VWPN.ric[L], bl: VWPN.mgBl }); shot(VWPN.mgN - a.mag); armOut(m, VWPN.se[0]);
      if (--a.mag <= 0) { a.mag = VWPN.mgN; a.rel = VWPN.mgGap[L] * F; } }
    const on = a.laR > 0; if (on && !a.laOn) { m.ev.push('mg'); shot(0); } if (!on && a.laOn) armOut(m, VWPN.laEnd); a.laOn = on;
    if (on) {   // レーザー（閉じる間も）
      for (const [en, len] of beamCast(w, m, fr, laserEnd(w), VWPN.art[k][L], a.laN - 1, a.laR * PXM, a.laOut ? a.laR : undefined)) { if (en.hard) continue; const q = (a.laIn.get(en) || 0) + len / PXM * dt * 60; a.laIn.set(en, q % VWPN.laPer);
        if (q >= VWPN.laPer) { harmEn(w, en, VWPN.laDmg[L] * DMGJ / w.enJ); blastAdd(w, 'vhit', en.x, en.y); } }
      const [, , bx, by] = m.beam.p; if (tick && a.laN % 8 === 0 && solidAt(bx, by)) blastAdd(w, 'vglint', bx, by); }   // 地形に当たった先で 8 f おき（$82:973A）
    if (k === 2 && inp.fire && a.cd < HALF_F) {   // ミサイル：1 回に 1 発。反動はない（自分で飛ぶ）。残りが無ければ、押している間、撃てない音を頼み続ける
      if (a.ms <= 0) { if (tick) armOut(m, VWPN.dry); if (!a.told) { a.told = 1; note(w, 'dry'); } }   /* told：武器を持ちかえるまで、文は 1 回（$1990） */
      else if (shotRoom(w, true)) { a.cd = VWPN.msCd[L] * F; a.ms--; const ca = Math.cos(m.aim), sa = Math.sin(m.aim), v = pxf(VWPN.msV, PXM); w.shots.push({ x: fr.muz[0], y: fr.muz[1], vx: ca * v + m.vx, vy: sa * v + m.vy, life: VWPN.msLife, box: VWPN.msBox, big: 0, own: 1, art: VWPN.art[k][L], wd: VWPN.msDmg, pm: L ? 6 : 4, h: m.aim, acc: VWPN.msAcc, accAt: VWPN.msWait, homeAt: VWPN.msWait, seek: SEEK.v, k: a.msK++, kg: VWPN.kg, bl: L === 2 ? 'ms' : undefined }); m.ev.push('mg'); shot(0); armOut(m, VWPN.se[k]); } }
    if (k === 3 && press && a.cd < HALF_F) {   // パンチ：押すたびに 1 回。【案：腕は動かさず、短い当たりで表す】
      a.cd = VWPN.puSwing * F; const at = VWPN.puAt * PXM, g = gunDir(m, VWPN.flat[k]), ca = Math.cos(g), sa = Math.sin(g), v = pxf(VWPN.puV, PXM);
      w.shots.push({ x: fr.sho[0] + ca * at, y: fr.sho[1] + sa * at, vx: ca * v + m.vx, vy: sa * v + m.vy, life: VWPN.puLife[L] * F, big: 0, own: 1, art: 0, wd: VWPN.puTab[a.pu >> 1], thick: VWPN.puBox * PXM, punch: 1, bl: 'v36', tail: VWPN.puTail[L] }); a.pu = 0; shot(0); armOut(m, VWPN.se[k]); }
    if (k === 4 && inp.fire && a.cd < HALF_F && a.np > VWPN.npUse && shotRoom(w, true)) { a.np -= VWPN.npUse; a.cd = VWPN.npCd * F; const v = pxf(VWPN.npV, PXM), p = VWPN.kg * v, g = m.aim + mgDir(); m.rcv += p / P.gunM; m.ev.push('mg'); shot(0); armOut(m, VWPN.se[k]);
      w.shots.push({ x: fr.muz[0], y: fr.muz[1], vx: Math.cos(g) * v + m.vx, vy: Math.sin(g) * v + m.vy, life: 3, big: 0, own: 1, art: VWPN.art[k][L], wd: VWPN.npDmg, p, ric: VWPN.ric[L] }); }
    },
    zoom: a => VWPN.z[a.cur], first: a => { a.cur = 4; armsNext(a, 1); }, next: a => { const k0 = a.cur; armsNext(a, 1); if (a.cur <= k0) { a.cur = k0; return true; } return false; }, name: a => VWPN.name[a.cur], off: a => VWPN.off[a.use], hum: a => a.laOn ? VWPN.laHum : '', take: a => { a.cd = VWPN.take[a.use] / 60; a.rel = 0; a.told = 0; if (a.use === 1) { a.la = VWPN.laE; a.laT = 0; } if (a.use === 3) a.pu = 0; }, flat: a => VWPN.flat[a.use], pose: a => a.use === 3 && a.cd > 0 && [VWPN.art[3][Math.max(1, a.lv[3]) - 1], VWPN.puSwing - a.cd * 60],   // pose：武器が上半身ごと絵を替えている間、[絵の名前, 何 f 目か]（PUNCH の腕。試作 427）
    stock: (m, a) => VWPN.name.flatMap((n, k) => a.lv[k] ? [{ n, on: k === a.cur, ...[{}, { q: a.la / VWPN.laE }, ammoOf({ mag: VWPN.msN }, { mag: a.ms }), {}, { q: a.np / VWPN.npE }][k], lv: 'L' + a.lv[k] + (a.lv[k] >= 3 ? ' MAX' : ' あと P' + a.p[k]) }] : []),
    //  アイテムを取ったとき（原作 $82:E18E〜）：P は今の武器の残りを 1 減らし、0 でレベルが上がる。残りが 0 の武器（育ち切った武器など）では 50 点。武器の箱は、持っていなければ L1 で持ち、持っていれば 100 点（返す値が点）
    pick: (w, m, kind) => { const a = m.wv; if (kind === 'P') { const k = a.cur; note(w, 'chipP'); if (a.p[k] <= 0) return 50; if (--a.p[k] <= 0) { note(w, 'power'); armOut(m, VWPN.up); a.lv[k]++; a.p[k] = a.lv[k] >= 3 ? 0 : VWPN.need[k][a.lv[k] - 1]; } return; }
      if (typeof kind === 'number') { if (a.lv[kind]) return 100; a.lv[kind] = 1; note(w, 'arm', VWPN.name[kind]); } } } };
const rolls = m => m.feet.every(f => f.st === 'RL');   // 両足ともローラーで床の上
// 力を出している噴射口の並び [横, 縦, 力の横, 力の縦]（噴射口ごとの力 m.thr のうち、JET_MIN N 以上：無重力か面の欄 fly の面で宙にいる間と、背中の噴射で押す歩き出しとダッシュ）。炎の絵が見る。噴射の音は宙だけ（ダッシュの音は欄 roll）
const JET_MIN = 1500, jetsOn = m => (m.thr || []).filter(q => Math.hypot(q[2], q[3]) >= JET_MIN);
// 今、鳴り続けている音の番号の並び（敵の構えや突進の間の音は、物の欄 tone。レイノス2 の 20：同じ口の次の音まで鳴る。検証 584.2）：一式の欄 hum（レーザー）、面の始まりの動きの欄 hum（game.js の ENTER）、走っている間の作品の欄 roll（ヴァルケン 2D：始まりに頼み、足が離れるか止まると 75 で止める。プ＋実：vplayersnd.py。レイノス2 72：毎 f 頼む。検証 519.2。プ＋実）、噴いている間の欄 burn（レイノス2 71。無重力の A8 も同じ音。録って同じと確かめた）
function humsOf(w) { const m = w.m, K = kitOf(m); return m.hp > 0 ? [armSe(m, K.hum && K.hum(m.wv)), ...(w.enter ? w.enter.hums : []), ...(w.st && w.st.hums || []), ...w.enemies.map(e => e.hp > 0 && e.tone), rolls(m) && GAME_U[w.game].roll, (m.boost || !planted(m) && jetsOn(m).length) && GAME_U[w.game].burn].filter(Boolean) : []; }
function kitOf(m) { return KITS[m.wv ? m.wv.kit : 'none']; }
function kitJ(m) { return GAME_U[kitOf(m).game].hit * DMGJ; }   // 一式の弾の威力 1 あたりの J
function boxKind(sub) { return sub & 0x8000 ? (sub & 0x7fff) >> 1 : sub === 0 ? 'H' : 'P'; }   // 箱の副番号：0 は H、2 は P、0x8000 ＋ 2×番号 は武器（解析 73）
// レイノス2 の武器画像の肘・銃口の座標 [px] と、胴の奥に描く印。原作の配置表 $060D02B0。
const HOLD0 = [[11.5, 13.5], [43.5, 9.5]], HOLDR = [[11.5, 13.5], [45.5, 8.5]], HOLDV = [[11.5, 13.5], [47.5, 8.5]], HOLDC = [[13.5, 25.5], [63.5, 11.5], 1], HOLDG = [[11.5, 13.5], [35.5, 15.5]];
const L2HOLD = { '02': [[11.5, 13.5], [42.5, 9.5]], '03': [[13.5, 25.5], [64.5, 13.5], 1], '1c': HOLDC, '1d': HOLDC, '09': HOLDR, '0d': HOLDR, '0e': HOLDR, '0f': HOLDR, '10': HOLDR, '11': HOLDR, '12': HOLDV, '13': HOLDV, '14': HOLDV, '20': HOLDG, '21': HOLDG };
function frame(m, turn = 0) {
  const P = m.P;
  const c = Math.cos(m.th), s = Math.sin(m.th), f = m.facing;
  const loc = p => [m.x + c * p[0] * f - s * p[1], m.y + s * p[0] * f + c * p[1]];
  const sho = loc(P.armRoot || P.sho);   // 武器を支える関節。肩の噴射器の支点 P.sho とは独立。
  // 肘は90°屈曲：上腕は照準に直角（下向き側）、前腕と砲は照準の向き
  const ca = Math.cos(m.aim), sa = Math.sin(m.aim);
  // 上腕：水平より上を狙うときは照準に直角（肘は90°のまま、肩で回す）。水平より下は真下のままで、肘を伸ばして前腕と砲を向ける（真下を撃つときは腕が一直線）
  // 反動で砲が後ろへ下がるぶん（m.rc）、肘が砲身の線に沿って後ろへ動く
  const up = sa >= 0, ux = up ? sa * f : 0, uy = up ? -ca * f : -1, rc = m.rc || 0;
  const elb = [sho[0] + P.uArm * ux - rc * ca, sho[1] + P.uArm * uy - rc * sa];
  const id = P.l2Arm && m.wv?.kit === 'l2' && KITS.l2.held(m.wv);
  const hold = id && (L2HOLD[id] || HOLD0);
  const back = hold ? (m.shield ? 14 : 2) * P.artPx : 0;
  const gun = hold ? [elb[0] - f * back, elb[1]] : elb;
  const length = hold ? (hold[1][0] - hold[0][0]) * P.artPx : P.fArm;
  const rise = hold ? (hold[0][1] - hold[1][1]) * P.artPx : P.gunUp;
  const muz = [gun[0] + ca * length - sa * f * rise, gun[1] + sa * length + ca * f * rise];
  return { c, s, loc, hip: loc(P.hip), turn, sho, elb, gun, hold, back, rise, muz, noz: loc(P.noz) };
}
// 脚の形（関節の角度。画面の絵と試験が同じこれを使う。設計の見直し 56）：足 ft の位置から、大腿の向き a1・すねの向き a2・足裏の向き foot（どれも機体の向きを ＋ にした角。真下・水平が 0）と、膝 (kx, ky)・足首 (ax, ay)、関節の角 hip・knee・ankle を返す。
//  足裏は、支えている脚・運ぶ脚では水平、支えの無い空中では力を抜いて下がる（地面が近いと水平へ戻す）。水平だと足首の範囲を超える時と脚が届かない時、支えている脚と車輪で走る脚は、つま先を支点にかかとが上がり（後ろへ超える時はかかとを支点に）、運ぶ脚は足首で足裏が傾く。
//  足が離れている・倒れている・起き上がりの時は、足の位置より関節の範囲を優先する。それでも範囲に入らない角は、超えたまま返す（守らせるのは物理の側）
// 力を抜いた脚の足首が、点 (x, y) にいちばん近づける所と、その関節の角。hip 股関節の位置、f 向き、tb 胴の傾き（前が ＋）。股関節と膝の範囲（jHip・jKnee）の外なら：
//  膝が曲がりきる近さより内なら、股関節から離す。ももが範囲の端を超えるなら、ももを端に止めて、膝だけを点へ向ける。宙の足の動き（step）と脚の絵（legPose）の両方がこれを使う
function legReach(P, f, hip, tb, x, y) { const L1 = P.thigh, L2 = P.shin, k = P.knee, dx = (x - hip[0]) * f, dy = y - hip[1], d = Math.hypot(dx, dy) || 1e-6, near = Math.sqrt(L1 * L1 + L2 * L2 + 2 * L1 * L2 * Math.cos(P.jKnee[1])), dd = clamp(d, near, L1 + L2 - 0.008);
  const px = dx / d * dd, py = dy / d * dd, want = wrap(Math.atan2(dx, -dy) + k * Math.acos(clamp((L1 * L1 + dd * dd - L2 * L2) / (2 * L1 * dd), -1, 1)) - tb), a1 = tb + clamp(want, P.jHip[0], P.jHip[1]), kx = L1 * Math.sin(a1), ky = -L1 * Math.cos(a1);
  const a2 = a1 - k * clamp(k * wrap(a1 - Math.atan2(px - kx, ky - py)), P.jKnee[0], P.jKnee[1]);   // out：関節の範囲の外（伸びきるより遠いだけの時は含めない）
  return { a1, a2, kx: hip[0] + kx * f, ky: hip[1] + ky, ax: hip[0] + (kx + L2 * Math.sin(a2)) * f, ay: hip[1] + ky - L2 * Math.cos(a2), far: d > L1 + L2 - 0.008, out: d < near || want < P.jHip[0] || want > P.jHip[1] }; }
// 足首が動ける向き（股関節から見て、胴の下が 0・前が ＋）の範囲の真ん中：ももの範囲 jHip から、膝を曲げきった時に足首がももからずれる角の分だけ、膝の曲がる側へ広い
const legMid = P => (P.jHip[0] + P.jHip[1] - P.knee * Math.atan2(P.shin * Math.sin(P.jKnee[1]), P.thigh + P.shin * Math.cos(P.jKnee[1]))) / 2;
// 脚の向き m.lf（右 1・左 −1。膝・足首・足の裏・足を置く所。胴・腕・武器の向き m.facing とは別）。向きを決めるのは faceTo 1 つ：
//  床の上で、胴の向きと逆へ進んでいる間、脚は、膝が進む向きへ曲がる方を向く。そのほかの時は胴と同じ。宙では床を踏みかえられないので、離れた時のまま。胴が向きを変えたら一緒に回る
//  膝の曲がる側へは足を遠くまで出せるので、よく止まれる（設計の見直し 163・検証 612・613）
//  rockV：立ったまま後ろへ押された時、足を運ばずに、かかとまでの間で踏みとどまれる速さ（倒立振子の、腰の真下からかかとまでの長さ × √(重力 ÷ 腰の高さ)）。gM は足が床へ引かれる重力（無重力では磁石の分）。これより遅いのは「進んでいる」に数えない（撃つ反動でよろめくたびに脚が裏返らないように）
const rockV = (P, gM) => P.heel * Math.sqrt(gM / P.hStand);
function faceTo(m, f, gM) { if (planted(m)) m.lf = m.vx * f < -rockV(m.P, gM) ? sgn(m.vx) * m.P.knee : f; else if (f !== m.facing) m.lf = f; m.facing = f; }
function legPose(m, ft) { const P = m.P, f = m.lf, hj = frame(m).hip, L1 = P.thigh, L2 = P.shin, tb = m.th * f, down = m.getup > 0 || Math.abs(wrap(m.th)) >= 0.9, free = ft.st === 'AIR' || down, hung = !planted(m);
  const solve = (x, y) => { const dx = x - hj[0], dy = y - hj[1], d = Math.hypot(dx, dy) || 1e-6, dd = clamp(d, Math.abs(L2 - L1) + 0.03, L1 + L2 - 0.008), ax = hj[0] + dx / d * dd, ay = hj[1] + dy / d * dd;
    let a1 = Math.atan2(dx * f, -dy) + P.knee * Math.acos(clamp((L1 * L1 + dd * dd - L2 * L2) / (2 * L1 * dd), -1, 1)), kx = hj[0] + L1 * Math.sin(a1) * f, ky = hj[1] - L1 * Math.cos(a1), a2 = Math.atan2((ax - kx) * f, ky - ay);
    return { a1, a2, kx, ky, ax, ay, far: d > L1 + L2 - 0.008 }; };
  // 着いている足の裏は、床の面に沿う（fo：床の傾きの角。つま先上がりが ＋）。at(e, t)：足裏の、足の真ん中から e m の点を支点に、つま先側へ t だけ回した時の、足首の位置
  const st = !free && ft.st !== 'SW' && !hung, fo = st ? soleAng(P, slopeOf(groundRect(ft.x, ft.y + 0.05, m.ign)) * f) : 0, at = (e, t) => solve(ft.x + f * (e * (Math.cos(fo) - Math.cos(fo - t)) - P.ankle * Math.sin(fo - t)), ft.y + e * (Math.sin(fo) - Math.sin(fo - t)) + P.ankle * Math.cos(fo - t));
  let q = free ? legReach(P, f, hj, tb, ft.x, ft.y + P.ankle) : at(0, 0), foot = fo, tip = 0; if (ft.st === 'AIR' || hung) foot = clamp((q.ay - P.ankle - groundAt(q.ax, q.ay + 0.1) - 0.15) / 0.9, 0, 1) * (q.a2 + P.ankleRest);
  const fit = a2 => a2 + clamp(wrap(foot - a2), P.jAnkle[0], P.jAnkle[1]);
  const over = q => { const e = wrap(foot - q.a2); return e > P.jAnkle[1] ? 1 : e < P.jAnkle[0] ? -1 : q.far ? ((hj[0] - ft.x) * f > 0 ? 1 : -1) : 0; }, side = st ? over(q) : 0;
  if (side) for (let t = 0.05; t < 1.3; t += 0.05) { const z = at(side > 0 ? P.toe : -P.heel, side * t); if (P.knee * wrap(z.a1 - z.a2) > P.jKnee[1]) break; if (!z.far && side * wrap(fo - side * t - z.a2) <= side * P.jAnkle[side > 0 ? 1 : 0]) { q = z; tip = -side * t; foot = fo + tip; break; } }   // 足首の範囲の端か、脚が伸びきった所では、つま先かかかとを支点に足が浮く
  q.tip = tip; q.fo = fo; q.foot = st ? foot : fit(q.a2); q.hip = wrap(q.a1 - tb); q.knee = P.knee * wrap(q.a1 - q.a2); q.ankle = wrap(q.foot - q.a2);
  q.sole = u => [q.ax + f * (u * Math.cos(q.foot) + P.ankle * Math.sin(q.foot)), q.ay + u * Math.sin(q.foot) - P.ankle * Math.cos(q.foot)]; return q; }   // sole(u)：足裏の、足首の真下から前へ u m の点

// 試験用：機体を倒す。向いている側へ（dir = +1）か、背中側へ（dir = -1）、回る速さと横の速さを足す
function topple(m, dir, k = 1) { const d = dir * m.facing * k; m.om -= d * 3.6; m.vx += d * 1.5; }
// 胴体の重さ：宙で振れている足（f.mass。別の重さのある点として動く）の分を除く。じかに押されるのは胴体で、足は脚の棒に引かれてあとから付いてくる（設計の見直し 158）
const trunkM = m => m.P.M - m.P.mFoot * m.feet.filter(f => f.mass).length;
function impulse(m, px, py, jx, jy) {
  const M = trunkM(m); m.vx += jx / M; m.vy += jy / M;
  m.om += ((px - m.x) * jy - (py - m.y) * jx) / m.P.I;
}
// 自機を押す道は pushMe 1 つ（設計の見直し 23）。無敵（w.ghost）は押されない（傷を受けないのは loseJ）。力積 (jx, jy) N·s を点 (px, py) にかける
// 盾（ユーザーの決定 2026-12-17：前から来た弾だけを防ぎ、防げる弾の種類は作品ごとに原作どおり）。自機の傷にかける倍率を返す。
//  前から（点 x が自機の向きの側）で盾を構えているときだけ、決まり g の倍率：stop 0（止まる）・half 0.5（半分。ヴァルケン場面 16 の 7E の光線）・pass 1（止まらない。体当たり・落とす物・投げる物など）。既定は stop。
//  ヴァルケンの盾が見る物は 11 か所（検証 132・133.6。プ＋実）で、そこに無い物は pass。レイノス2 は板の盾（L2SHIELD・plateContact。K の決定 2026-12-22）、レイノスに盾は無い
const GUARD = { stop: 0, half: 0.5, pass: 1 };
// 1 拍で胴体を通過する点の弾にも、盾と同じ線分の判定を使う。
function crossTrunk(m, from, x, y) {
  if (!from) return null;
  const b = m.P.box, top = Math.max(b[3], m.P.head);
  const r = Math.max(-b[0], b[2]) + Math.max(-b[1], top);
  if (Math.abs(x - m.x) > r + Math.abs(x - from[0]) || Math.abs(y - m.y) > r + Math.abs(y - from[1])) return null;
  return panelContact(m, [[x, y]], [[b[0], b[1], b[2], top]], from);
}
function plateContact(m, at, from) {
  const plate = m.shield && kitOf(m).shield?.plate;
  if (!plate || !(m.wv.sh.hp > 0)) return null;
  return panelContact(m, at, plate(m).map(r => [...onBody(m.P, r), ...onBody(m.P, r.slice(2))]), from);
}
// 胴体に固定した板と、弾の点または箱が重なる位置。板は重心からの距離（m）。
function clipPanel(poly, [x0, y0, x1, y1]) {
  for (const [axis, edge, sign] of [[0, x0, 1], [0, x1, -1], [1, y0, 1], [1, y1, -1]]) {
    const clipped = [];
    let a = poly[poly.length - 1];
    for (const c of poly) {
      const u = (a[axis] - edge) * sign, v = (c[axis] - edge) * sign;
      if ((u > 0) !== (v > 0)) {
        const t = u / (u - v);
        clipped.push([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]);
      }
      if (v > 0) clipped.push(c);
      a = c;
    }
    poly = clipped;
    if (!poly.length) break;
  }
  return poly;
}
function panelContact(m, at, panels, from) {
  // 点の弾は更新前からの線分で調べる。薄い板を 1 回の更新で通り越す場合もある。
  if (from && at.length === 1 && at[0].length === 2) {
    const start = toBody(m, ...from), line = [...start, ...toBody(m, ...at[0])];
    let first = null, best = Infinity;
    for (const panel of panels) {
      const box = lineBox(line, panel, 0);
      if (!box) continue;
      const point = [0, 1].map(i => clamp(start[i], box[i], box[i + 2]));
      const distance = Math.hypot(point[0] - start[0], point[1] - start[1]);
      if (distance < best) { first = point; best = distance; }
    }
    return first && frame(m).loc(first);
  }
  for (const b of at) {
    const [x, y, right, top] = b;
    const corners = b.length === 2 ? [toBody(m, x, y)] :
      [[x, y], [right, y], [right, top], [x, top]].map(([u, v]) => toBody(m, u, v));
    for (const [x0, y0, x1, y1] of panels) {
      if (b.length === 2) {
        const [u, v] = corners[0];
        if (u > x0 && u < x1 && v > y0 && v < y1) return b;
        continue;
      }
      const poly = clipPanel(corners, [x0, y0, x1, y1]);
      if (poly.length) return frame(m).loc([0, 1].map(i => poly.reduce((n, p) => n + p[i], 0) / poly.length));
    }
  }
  return null;
}
// 胴に付く盾の板 P.guardBox が、今効いているか。欄 guardDuck の機体は、操縦の guard で構えている間だけ
const guardAt = m => m.P.guardBox && (!m.P.guardDuck || m.guardUp);
// 敵の機体が構えた盾の板に、点（太さの半分 r）が当たった所。無ければ偽
const onPanel = (en, x, y, r, from) => { const b = en.w?.m; return b?.P && guardAt(b) && panelContact(b, [spotOf(x, y, r)], [b.P.guardBox], from); };
function frontContact(m, x, at, from) {
  if (!m.shield || !kitOf(m).shield.front) return null;
  if (m.P.guardBox) return guardAt(m) && panelContact(m, at, [m.P.guardBox], from);
  return (x - m.x) * m.facing > 0 ? at[0] : null;
}
// 振った物の箱 box が、構えた盾に触れたか。板の盾は板に、板の無い盾は体の前に触れた時
const shieldMeets = (w, x, box) => plateContact(w.m, [box]) || (w.m.P.guardBox || touchMe(w, box)) && frontContact(w.m, x, [box]);
function guardMul(w, x, g, at) { return frontContact(w.m, x, at) ? GUARD[g] : 1; }
//  how：力の伝わり方。弾は strike（脚に当たれば股関節と足に分かれる）、触れる物は impulse（体を 1 つの物とみる）
function pushMe(w, px, py, jx, jy, how = impulse) { if (!w.ghost && !aboard(w)) how(w.m, px, py, jx, jy); }
// 物とのはね返りなしの当たり：点 (px, py) で、押し出す向き (nx, ny)、質量 mo kg・その向きの速さ v m/s の物に当たる。自機の当たった点が近づく速さだけを、運動量の釣り合いで消す。
//  当たった点の速さには体の回りも入る（v ＋ ω × r）。効く質量は 1 ÷（1/M ＋ (r × n)²/I ＋ 1/mo）。もう v より速く離れていれば何も起きない（引きもどす力は無い）。mo が Infinity なら動かされない物
//  q：押す側が機体なら、その機体。同じ力積を同じ点で逆向きに受ける（作用と反作用。設計の見直し 114）。max：力積の上限
function contactMe(w, px, py, nx, ny, mo, v, q, max = Infinity) { const m = w.m, d = v - alongN(m, px, py, nx, ny); if (d <= 0 || w.ghost || aboard(w)) return;
  const J = Math.min(d / (yieldN(m, px, py, nx, ny) + 1 / mo), max), vx = m.vx; pushMe(w, px, py, J * nx, J * ny); m.shoved += m.vx - vx; if (q) impulse(q, px, py, -J * nx, -J * ny); }
// 機体 m の点 (px, py) の、向き (nx, ny) への速さと、そこを力積 1 で押した時の速さの変わり
const armN = (m, px, py, nx, ny) => (px - m.x) * ny - (py - m.y) * nx, alongN = (m, px, py, nx, ny) => m.vx * nx + m.vy * ny + m.om * armN(m, px, py, nx, ny), yieldN = (m, px, py, nx, ny) => { const a = armN(m, px, py, nx, ny); return 1 / trunkM(m) + a * a / m.P.I; };
// 頭と胴の向きつきの箱。脚は独立して動くので含めない。
function hullOf(m) {
  const [l, b, r, t] = m.P.box, h = Math.max(t, m.P.head), c = Math.cos(m.th), s = Math.sin(m.th);
  const points = [[l, b], [r, b], [r, h], [l, h]].map(([x, y]) =>
    [m.x + c * m.facing * x - s * y, m.y + s * m.facing * x + c * y]);
  return { points, axes: [[c, s], [-s, c]], box: [l, b, r, h] };
}
// 2 機の胴の接触。両方の箱の辺に垂直な 4 軸のうち、重なりが最小の軸で押し合う。
function suitContact(a, b, dt = 0) {
  if (!boxMeet(bodyBox(a, a.P), bodyBox(b, b.P))) return 0;
  const u = hullOf(a), v = hullOf(b);
  let depth = Infinity, nx, ny;
  for (const [x, y] of [...u.axes, ...v.axes]) {
    const project = ([px, py]) => px * x + py * y;
    const p = u.points.map(project), q = v.points.map(project);
    const left = Math.max(...p) - Math.min(...q), right = Math.max(...q) - Math.min(...p);
    const d = Math.min(left, right);
    if (d <= 0) return 0;
    if (d < depth) {
      depth = d;
      const sign = left <= right ? 1 : -1;
      nx = sign * x; ny = sign * y;
    }
  }
  const polygon = clipPanel(v.points.map(point => toBody(a, ...point)), u.box);
  if (!polygon.length) return 0;
  // 接触面の両端で回転を含む法線速度をそろえる。各点は押すことだけができる。
  const {loc} = frame(a);
  const points = polygon.map(loc).sort(([x,y], [u,v]) => (x-u) * ny - (y-v) * nx);
  const ends = [points[0], points[points.length - 1]];
  if (!dt) return resolveContact(a, b, ends, nx, ny);
  // この刻みのうち接触した後の時間を、重なりと接近速度から見積もる。
  const speed = Math.max(...ends.map(([x,y]) => alongN(a, x, y, nx, ny) - alongN(b, x, y, nx, ny)));
  if (speed <= 0) return 0;
  const left = Math.min(dt, depth / speed);
  const atHit = m => ({P:m.P, feet:m.feet, x:m.x - m.vx * left, y:m.y - m.vy * left,
                       vx:m.vx, vy:m.vy, om:m.om});
  const uHit = atHit(a), vHit = atHit(b);
  const contact = ends.map(([x,y]) => [x - (a.vx + b.vx) * left / 2, y - (a.vy + b.vy) * left / 2]);
  const j = resolveContact(uHit, vHit, contact, nx, ny);
  // すでに積分した自由飛行のうち、接触後の分だけ衝突後の速度で積分し直す。
  for (const [m, hit] of [[a, uHit], [b, vHit]]) {
    m.x += (hit.vx - m.vx) * left;
    m.y += (hit.vy - m.vy) * left;
    m.th += (hit.om - m.om) * left;
    m.vx = hit.vx; m.vy = hit.vy; m.om = hit.om;
  }
  return j;
}
function resolveContact(a, b, ends, nx, ny) {
  const [u0, u1] = ends.map(([x,y]) => alongN(a, x, y, nx, ny) - alongN(b, x, y, nx, ny));
  if (u0 <= 0 && u1 <= 0) return 0;
  // Kij は j 端を単位力積で押したときの i 端の相対速度の変化。
  const [k00, k11] = ends.map(([x,y]) => yieldN(a, x, y, nx, ny) + yieldN(b, x, y, nx, ny));
  const coupling = m => 1 / trunkM(m) + armN(m, ...ends[0], nx, ny) * armN(m, ...ends[1], nx, ny) / m.P.I;
  const k01 = coupling(a) + coupling(b), det = k00 * k11 - k01 * k01;
  let j0, j1;
  if (u0 > 0 && u1 <= u0 * k01 / k00) { j0 = u0 / k00; j1 = 0; }
  else if (u1 > 0 && u0 <= u1 * k01 / k11) { j0 = 0; j1 = u1 / k11; }
  else if (det > 1e-12 * k00 * k11) {
    j0 = (k11 * u0 - k01 * u1) / det;
    j1 = (k00 * u1 - k01 * u0) / det;
  } else { j0 = Math.max(0, u0 / k00); j1 = 0; }
  for (const [i, j] of [j0, j1].entries()) {
    impulse(a, ...ends[i], -j * nx, -j * ny);
    impulse(b, ...ends[i], j * nx, j * ny);
  }
  return j0 + j1;
}
function formationContacts(w, dt) {
  const team = w.st?.allies;
  if (!team?.length || w.st.gOn) return;
  const bodies = w.ghost || aboard(w) ? [] : [w.m], start = [];
  for (const a of team) if (a.hp > 0 && a.w?.m) {
    const b = a.w.m;
    start.push([a, b.x, b.y]);
    for (const other of bodies) suitContact(other, b, dt);
    bodies.push(b);
  }
  for (const [a, x, y] of start) { a.x += a.w.m.x - x; a.y += a.w.m.y - y; }
}
// 重い物と、中心どうしを結ぶ向きでぶつかる：相手の位置 (x, y)、質量 mo kg、速さ (evx, evy) m/s（力の線が重心を通るので、回す力は出ない）
function bumpMe(w, x, y, mo, evx, evy) { const m = w.m, dx = m.x - x, dy = m.y - y, L = Math.hypot(dx, dy) || 1, nx = dx / L, ny = dy / L; contactMe(w, x, y, nx, ny, mo, evx * nx + evy * ny); }
// 点 (x, y) の物から離れる向きへ押し出される（触れると爆発する物・はじく物。原作の $82:EA28）。v は原作の速さ m/s。原作の強い重さと床の抵抗で進む道のりに合わせて、airK 倍で押す
//  足が床に着いている間は、床に沿う分だけ：原作は、床に立つ自機の縦の速さを次のフレームで 0 に戻す（斜めに押されても床から離れない。knock.py）
function awayMe(w, x, y, v) { const m = w.m, dx = m.x - x, dy = m.y - y, L = Math.hypot(dx, dy) || 1, u = v * airK();
  if (m.feet.some(onLeg)) contactMe(w, x, m.y, sgn(dx), 0, Infinity, u * Math.abs(dx) / L); else contactMe(w, x, y, dx / L, dy / L, Infinity, u); }
// 押し出す物に当たる：物の箱 b と自機の胴の箱が重なった面で、向き (nx, ny) へ速さ v m/s で押す。面と面の当たりは、回ると端がめりこむので、力の中心は重なりの中で重心にいちばん近い所になる（重心の高さが重なりの中なら回らず、外れて当たれば払われて回る）。原作の値は当たったあとの速さなので、相手の質量は v に含まれている（mo は Infinity）。原作の自機の速さの書きかえはここへ移した（設計の見直し 54）
//  by：押す物が機体の腕などなら、その機体（反作用を受ける。速さ v を出す仕事は、その機体の腕がする）
function knockAt(w, b) { const q = shapeBox(w.m, w.m.P, b) || bodyBox(w.m, w.m.P), c = (i, u) => clamp(u, Math.max(b[i], q[i]), Math.min(b[i + 2], q[i + 2])); return [c(0, w.m.x), c(1, w.m.y)]; }
function knockMe(w, b, nx, ny, v, by) { contactMe(w, ...knockAt(w, b), nx, ny, Infinity, v, by); }
// 機体 q の体（世界の箱 b）が自機にぶつかる（設計の見直し 114）。返り値：ぶつかったか。胴体どうしで見る（先に触れる脚は、押せば逃げる）。自機の当たった点が速さ v（原作の速さ m/s。awayMe と同じく airK 倍）になるまで押すが、力積は、はね返りの係数 1（失うエネルギーが無い）のぶつかりの分まで。離れていく時は押さない
function clashMe(w, b, nx, ny, v, q) { if (!boxMeet(bodyBox(w.m, w.m.P), b)) return false;
  const [x, y] = knockAt(w, b); contactMe(w, x, y, nx, ny, Infinity, v * airK(), q, reboundJ(w.m, q, x, y, nx, ny)); return true; }
// 2 機が、エネルギーを失わずにはね返る力積。離れていく時は 0
function reboundJ(m, q, x, y, nx, ny) { const k = a => yieldN(a, x, y, nx, ny), u = a => alongN(a, x, y, nx, ny); return Math.max(0, 2 * (u(q) - u(m)) / (k(m) + k(q))); }
// 自機と機体 q の胴体が重なっているか
const meetMe = (w, q) => boxMeet(bodyBox(w.m, w.m.P), bodyBox(q, q.P));
// 自機と機体 q が、胴体どうしで、重心を結ぶ向きにはね返る（bumpMe と同じく、回す力は出ない）。返り値：近づいてぶつかったか
function reboundMe(w, q) { const m = w.m; if (!meetMe(w, q)) return false; const dx = m.x - q.x, dy = m.y - q.y, L = Math.hypot(dx, dy) || 1, nx = dx / L, ny = dy / L, J = reboundJ(m, q, m.x, m.y, nx, ny);
  if (J) contactMe(w, m.x, m.y, nx, ny, Infinity, Infinity, q, J); return J > 0; }

// 磁石の靴（無重力のときだけ働く）：足の裏が床を引く。
//  足が床に着いているあいだ：足は床に吸いついていて、脚は胴体を床へ引き寄せることも押すこともできる（引ける力は磁石の力まで）。
//   脚に重さがないので、これは「胴体に aMag の重さがかかり、脚が押して支える」のと式の上で同じになる（足が床を押す力 ＝ 磁石の力 ＋ 脚が押す力）。そこで、そのあいだだけ G を aMag として計算する。
//  足が離れていて、床が届く距離にあるあいだ：磁石が足（重さのある点）を床へ引く。反作用は床が受ける。
// 段階 3：この機体がこのステップで感じる重力 gM と磁石の状態（magN・magOn）は、step が求めて stepCore へ渡す。
// 噴射の燃料を進める（値は機体の表：L2HEAT の上の説明）。thr：噴いている強さ（0 なら離している）、re：離している間に満タンまで戻る秒
// m.spare：拾った予備の推進剤 [s]。噴く時は、これを先に使う
function fuelStep(m, P, dt, thr, re) { if (m.cold) { m.fuel = 0; return; } if (thr && m.spare > 0) { m.spare -= dt * thr; return; } m.fuel = Math.min(1, m.fuel + (m.hot ? dt / P.fuelHot : thr ? -dt * thr / P.fuelT : dt / re));
  if (thr && m.fuel <= 0 && P.fuelHot) { m.hot = true; m.fuel = 0; } else if (m.fuel >= 1) m.hot = false; }
const AUTO_CONE = Math.PI / 8;   // 照準の補助が敵へ寄せる角の幅（片側）【案】
const PAD0 = { mx: 0, my: 0 };   // 入力の無い欄は「押していない」
// 無敵（試験用）で、無重力の地形をすり抜けるか。操縦を面の係が持つ間（w.held）は、すり抜けない（甲板に着けなくなる）
const slips = w => w.ghost && !w.held;
// 体が倒れているか：股関節の可動範囲を超えて傾き、脚で支えられない
// 速さで決まる力 −D·v（D は 3×3 の対称な表、W は質量・質量・回りにくさ）を、押したあとの速さ v で働かせた答え：(1 + dt·D/W)·v = v0 を解く
function dampV(D, W, v0, dt) { const A = [0, 1, 2].map(i => [0, 1, 2].map(j => (i === j ? 1 : 0) + dt * D[i * 3 + j] / W[i])), det = (a, b, c) => a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]), d = det(A[0], A[1], A[2]);
  return [0, 1, 2].map(k => { const B = A.map((r, i) => r.map((q, j) => j === k ? v0[i] : q)); return det(B[0], B[1], B[2]) / d; }); }
const lies = m => Math.abs(wrap(m.th)) > 1.25;
// 耐久が尽きた自機：操縦が切れ、力を出す物（脚・噴射・姿勢のバーニア・磁石）が全部止まる。残るのは重さ・持っていた速さ・地形との当たりだけで、体は物理で崩れ落ちる（検証 556。設計の見直し 144）
const spent = m => m.hpMax > 0 && m.hp <= 0;
// 段差で足が床に入り込んだ時も、接触力と磁石は同じ上面を見る。すり抜け足場は下から拾わない。
function magGap(m, x, y) {
  const floor = groundRect(x, y + m.P.gProbe, m.ign);
  if (!floor) return Infinity;
  const gap = y - topOf(floor, x);
  return floor[4] && gap < -0.3 ? y - groundAt(x, y + 0.3, m.ign) : gap;
}
function step(w, inp, dt) {
  const m = w.m, P = m.P, off = spent(m), aMag = w.aMag || 0, magOn = G === 0 && aMag > 0 && !slips(w) && !off; let gM = G, magN = false;
  inp = Object.assign({}, PAD0, off ? {} : inp); if (off) m.getup = 0;
  if (!inp.mx || P.man) inp.dash = false;   // ダッシュは、向きを押している間だけ（検証 620.1。プ＋実）
  if (m.pack) { m.packF = m.packA || [0, 0]; m.packA = null; }
  const dip = sunkIn(w, m); m.buoy = dip && w.sea.lift * dip; gM *= 1 - m.buoy;   // buoy：水が支えている重さの割合
  if (magOn) {
    if (planted(m)) gM = aMag;
    else if (Math.abs(wrap(m.th)) < 0.9) magN = m.feet.some(f => magGap(m, f.mass ? f.px : f.x, f.mass ? f.py : f.y) < P.dMag);
  }
  // 足が床を踏んでいられるのは、床へ引く力（重力か磁石）がある間だけ（検証 381.2・382.2）。無ければ触れていても宙の足にする（噴射は宙の間だけ働くので、立った足のままだと床から離れられない）
  if ((G === 0 && !magOn || w.fly) && !inAir(m)) { m.jump = false; for (const f of m.feet) if (f.st !== 'AIR') { f.st = 'AIR'; f.phi = 0; f.om = 0; } }
  const F = m.floor && SOLIDS.includes(m.floor.r) && m.feet.some(f => f.st !== 'AIR') ? m.floor : null, vF = F && F.r[7], n0 = w.shots ? w.shots.length : 0;   // 動く床の上：床が動いた分だけ機体を運び、床の座標で 1 拍解いて、速さを戻す（この拍に出た弾の速さも）
  if (F) carry(m, slid(F.r) - F.x, F.r[2] - F.y);
  if (vF) { FRAME = vF; shiftV(w, -vF[0], -vF[1]); }
  stepCore(w, inp, dt, gM, magN, magOn, off);
  if (vF) { shiftV(w, vF[0], vF[1], w.shots ? n0 : null, dt); FRAME = [0, 0]; }
  m.floor = floorOf(m) || (F && m.feet.some(f => f.st === 'SW') ? { r: F.r, x: slid(F.r), y: F.r[2] } : null);   // 両足とも踏みかえの途中（SW）でも、歩いている間は同じ床の上
}
// 起き上がりで手足が押す床。支える位置は胴の幅に収める。
//  天井が低くて、しゃがんだ姿勢でも立てない所（low）では、起き上がらずに這う：体を床と天井の間に浮かせ、向き dir（操作の向き。無ければ、立てる所が近い側）へ手足で運ぶ
const CRAWL = 40;   // 這う時に、立てる所を探す長さ [m]
const riseOn = (m, fr, gnd, mx) => {
  const P = m.P, b = P.box, corners = [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]].map(v => fr.loc(v));
  const xs = corners.map(v => v[0]), low = m.y - Math.min(...corners.map(v => v[1]));
  const center = gnd(m.x, m.y);
  let x = m.x, y = center, clear = center + low;
  for (const [u, v] of corners) {
    const ground = gnd(u, m.y);
    if (ground > y) { x = u; y = ground; }
    // 高い段の真上にある角だけをその段から浮かせる。低い側の角に段の高さを足さない。
    clear = Math.max(clear, ground + m.y - v);
  }
  const reach = P.legMax + P.ankle - P.hip[1];
  if (m.y - y - low > reach + b[1]) return null;
  const floor = gnd(fr.hip[0], m.y), top = Math.max(floor + P.hStand - P.hip[1], clear + Math.min(P.upGap, (reach + b[1]) / 2));   // 短い脚では、手足が床に届く高さの半ばまで
  // 胴の端が坂に乗り、腰の真下へ脚が届かない時は、高い側から離れて足を下ろす。
  //  離れる速さは、下ろした脚が床に当たっても倒れない vTrip（下の up の所）。
  const dir = y > floor && top - floor > reach ? Math.sign(m.x - x) : 0, at = { y, r: groundRect(x, m.y, m.ign), lo: Math.min(...xs), hi: Math.max(...xs), top, dir, low: false };
  // 天井の下にある点：胴の四隅と頭（並びは m.inFace と同じ）。壁の横の面に当たっている点は、天井の下ではない
  const under = [...corners, fr.loc([0, P.head])].filter((q, i) => !(m.inFace?.[i] >= 2));
  const need = P.hCrouch - P.hip[1] + Math.max(P.head, b[3]) + P.roofGap, roof = (u, v) => roofAt(u, Math.max(v, gnd(u, m.y) + SEAM)), room = (u, v) => roof(u, v) - gnd(u, m.y);   // 床へめりこんだ点は、床の上から見上げる
  if (under.every(([u, v]) => room(u, v) >= need)) return at;
  const open = d => { for (let q = 0; q < CRAWL; q += P.stepReach / 4) { const u = m.x + d * q; if (q && solidAt(u, m.y)) break; if (room(u, m.y) >= need) return q; } return Infinity; }, L = open(-1), R = open(1);
  const gap = Math.min(...under.map(([u, v]) => roof(u, v) - v)), rise = Math.min(...under.map(([u, v]) => v - gnd(u, m.y)));
  return { ...at, low: true, top: m.y + (gap - rise) / 2, dir: mx || (Math.min(L, R) === Infinity ? 0 : L < R ? -1 : 1) };
};
function stepCore(w, inp, dt, gM, magN, magOn, off) {   // gM：この機体が感じる重力、magN・magOn：磁石、off：力を出す物が全部止まっている（上の step）
  const m = w.m, P = m.P, gnd = (x, y) => groundAt(x, y, m.ign); m.ev.length = 0; w.t += dt;
  // シールド（原作：R ボタン）：構え始めてから下ろし終わるまで撃てない。一式の欄 shield：up 押してから効くまでの f（無ければすぐ）、down 離してから下ろし終わるまでの f。弾の傷は受けないが、勢いは受ける。
  // 原作は構えているあいだ歩けず跳べないが、ここでは動きはそのまま（ユーザーの決定）
  const held = m.shield, SH = m.hp > 0 && !(m.wv && m.wv.sh && m.wv.sh.hp <= 0) && kitOf(m).shield, want = !!(SH && inp.shield && !(m.jam > 0));   // jam：電気で盾の腕が利かない残り [秒]
  if (m.jam > 0) m.jam -= dt;
  if (want && !m.shUp && !held) m.ev.push('guard');
  if (!want && m.shUp) m.ev.push('lower');
  m.shUp = want ? (m.shUp || 0) + dt : 0;
  m.shT = !SH ? 0 : want && (held || !SH.up || m.shUp > (SH.up(m) - 1) / 60 + 0.5 * dt) ? SH.down(m) / 60 + dt : Math.max(0, (m.shT || 0) - dt); m.shield = m.shT > 0.5 * dt;
  if (m.shield || want) inp = Object.assign({}, inp, { fire: false, cannon: false });
  // 照準を前に固定する（原作レイノス2 の切りかえ。$0602D676 がボタンを押した瞬間に印を反転する。解析 56 の 10 章。試作 222）：
  //  固定している間は、照準を体の前（横）に置く。向きは左右の入力で替える。倒した量の上乗せ（固定していないとき 1/4）は面の側（vscene.js の l2Kill）
  if (inp.lockPressed) { m.aimLock = !m.aimLock; m.ev.push('lock'); }
  const K0 = kitOf(m), level = !!K0.flat && !!K0.flat(m.wv);   // 水平にだけ撃つ武器も、照準を前に置く。向きは照準の側（固定している間だけ左右の入力）
  // 熱を持つ機体は無重力で方向＋ジャンプを押すと加速する。肩の噴射口は上腕と一緒に向きを変える。
  const zgHeat = gM === 0 && P.fuelHot > 0;
  // 気流は胴と空中の足を、それぞれの質量と対気速度に応じて押す。無敵中は押されない。
  const sunkK = sunkIn(w, m), air = sunkK ? { vx: 0, vy: 0, k: w.sea.drag * sunkK * Math.hypot(m.vx, m.vy) } : !w.ghost && w.air;
  // レイノス2 は気流に対して制動する。
  const rvx = (zgHeat ? air?.vx : null) ?? (w.refVx || 0), rvy = (zgHeat ? air?.vy : null) ?? (w.refVy || 0);
  const directed = !!(inp.mx || inp.my);
  const boost = zgHeat && !off && !m.hot && !!inp.jump && directed;
  const autoAim = zgHeat && !off && !m.hot && !level && !m.aimLock && !inp.fire && !inp.cannon && !inp.subs?.length;
  // 加速をやめて縦の速度が目標を 1 f 分以上超えていれば、制動のために噴射の向きを逆にする。
  const relativeY = m.vy - (air?.vy ?? w.refVy ?? 0);
  const slowY = autoAim && !boost && inp.my && (relativeY - inp.my * L2_CRUISE) * Math.sign(inp.my) > L2_ACCEL / 60;
  const raise = autoAim && (slowY ? inp.my < 0 : inp.my > 0) && (inp.aimX == null || inp.idleAim);
  // マウスのない操作でも、自動で上げた肩は制動時に下ろす。真上を向いたままだと斜め上から減速できない。
  const lower = autoAim && m.zgRaised && !raise && (directed || !inp.noBrake) && inp.aimX == null && Math.sin(m.aim) > .05;
  if (zgHeat || m.zgRaised) m.zgRaised = raise || lower;
  if (raise) {
    inp = { ...inp, aimX: m.x + (Math.sign(inp.mx) || m.facing) * P.uArm, aimY: m.y + 30 };
  } else if (lower) {
    inp = { ...inp, aimX: m.x + m.facing * 30, aimY: m.y + 1 };
  }
  // 拾った道具（src/gunhazard.js の TOOL）の残り [s]。auto：照準の補助。ねらった向きの近くの敵へ、照準を寄せる。chaff：誘導弾が自機を見失う（seekOf）
  for (const k of ['auto', 'chaff']) if (m[k] > 0) m[k] -= dt;
  const mark = m.auto > 0 && !off && inp.aimX != null && aimedAt(w, Math.atan2(inp.aimY - m.y, inp.aimX - m.x), AUTO_CONE); if (mark) inp = { ...inp, aimX: mark.x, aimY: mark.y + (mark.cy || 0) };
  const tilt = Math.abs(wrap(m.th));
  if (off || lies(m)) { m.jump = false; for (const f of m.feet) f.st = 'AIR'; } // 股関節の可動範囲を超えた → 脚は支えられない
  // ── 向きと照準 ──
  // 照準入力がなくても脚は速度に合わせて踏み替える。胴の向きは保つ。
  const locked = !off && m.aimLock, horizontal = locked || !off && level && inp.aimX != null;
  const side = inp.aimX == null ? m.facing : inp.aimX >= m.x ? 1 : -1;
  faceTo(m, locked ? Math.sign(inp.mx) || m.facing : side, gM);
  let turn = 0;
  if (horizontal || inp.aimX != null) {
    let want;
    if (horizontal) want = m.facing > 0 ? 0 : Math.PI;   // 固定時も銃を回す速さは守る。銃口の高さは武器ごとに異なる。
    else {
      const { sho, back, rise } = frame(m);
      const ddx = inp.aimX - sho[0] + m.facing * back, ddy = inp.aimY - sho[1];
      // 前腕の線（肩から上腕の長さだけずれている）が照準点を通る角度
      // 砲身の線は肩を通らない（肘ぶん下、砲身の軸ぶん上にずれる）ので、そのぶん向きを補正する
      want = Math.atan2(ddy, ddx) + m.facing * Math.asin(clamp((P.uArm - rise) / Math.max(0.01, Math.hypot(ddx, ddy)), -1, 1));
      if (Math.sin(want) < 0) { // 水平より下：上腕は真下のまま、肘を伸ばして狙う。肘（肩の真下）から的への向き
        const ex = ddx, ey = ddy + P.uArm, L = Math.max(0.01, Math.hypot(ex, ey));
        const w2 = Math.atan2(ey, ex) - m.facing * Math.asin(clamp(rise / L, -1, 1));
        if (Math.sin(w2) < 0) want = w2; else want = m.facing > 0 ? 0 : Math.PI;
      }
    }
    let d = want - m.aim;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    const r = P.aimRate / Math.sqrt(kitOf(m).iA(m)) * dt;   // 銃の回しにくさで遅くなる（KITS の上の iA の説明）
    const delta = clamp(d, -r, r);
    turn = dt > 0 ? delta / dt : 0;
    m.aim += delta;
  }
  let fr = frame(m, turn);
  const hip = fr.hip;
  // ── 射撃：銃の付け根に、砲身の線に沿った力積 ──
  m.cdMG -= dt; m.cdCN -= dt; const HALF_F = 0.5 * dt;
  // 間の数え（秒で持つ）は、残りが半ステップ（dt の半分）未満で「撃てる」とする。0 以下で比べると、1/60 を足し引きした丸めの誤差で 1 フレーム遅れ、どの武器も原作より 1 フレーム長い間になっていた（試作 198 で直した。解析 45。1 フレームを何ステップに分けても同じ間になる）
  const ax_ = Math.cos(m.aim), ay_ = Math.sin(m.aim);
  const fire = (J, spd, big, da) => {
    m.rcv += J / P.gunM; // 反動はまず砲を後ろへ動かす。胴体へは上腕のばね・減衰を通して伝わる
    const sa_ = m.aim + (da || 0) * m.facing, cx = Math.cos(sa_), cy = Math.sin(sa_);
    w.shots.push({ x: fr.muz[0], y: fr.muz[1], vx: cx * spd + m.vx, vy: cy * spd + m.vy, life: 1.3, big, own: 1, p: J });   // p：反動と同じ運動量（案 A）
    m.ev.push(big ? 'cannon' : 'mg');
  };
  const mgDir = () => { m.mgN = ((m.mgN || 0) + 1) % 3; return [MG.sp, -MG.sp, 0][m.mgN === 1 ? 0 : m.mgN === 2 ? 1 : 2]; };
  m.beam = null; const n0 = w.shots.length;
  kitOf(m).fire({ w, m, inp: armReady(w, m) ? inp : Object.assign({}, inp, { fire: false }), dt, fr, P, fire, mgDir, HALF_F });   // 一式の撃つ決まり（KITS）
  if (inp.cannon && m.cdCN < HALF_F) { m.cdCN = CANNON.cd; fire(CANNON.j, CANNON.v, 1); w.shots[w.shots.length - 1].E = 0.5 * CANNON.j * CANNON.v; }   // 主砲：運動エネルギー ＝ ½ × 反動 × 速さ（試作 186）
  for (let i = n0; i < w.shots.length; i++) if (w.shots[i].eJ == null) w.shots[i].eJ = kitJ(m);   // 撃った弾に「威力 1 あたりの J」を付ける（一式の作品の単位。計画 E、試作 186。見直し 08 の 2.2）
  { // 砲の後退：胴体が受ける力 F = 質量 ×（ω²×後退量 ＋ 2ω×後退の速さ）。行程の端に当たったら残りの勢いは一度に伝わる
    const F = P.gunM * (P.rcW * P.rcW * m.rc + 2 * P.rcW * m.rcv);
    let J = F * dt;
    m.rcv -= F / P.gunM * dt; m.rc += m.rcv * dt;
    if (m.rc > P.rcMax) { m.rc = P.rcMax; if (m.rcv > 0) { J += P.gunM * m.rcv; m.rcv = 0; m.ev.push('rcstop'); } }
    if (m.rc < 0) { m.rc = 0; if (m.rcv < 0) { J += P.gunM * m.rcv; m.rcv = 0; } }
    impulse(m, fr.muz[0], fr.muz[1], -J * ax_, -J * ay_);   // 力の線は砲身の線（弾の通る線）。点は線の上のどこでも同じ
    m.dbg.rcF = F; m.aRc += (J * ax_ / P.M / dt - m.aRc) * Math.min(1, dt / P.tRc);   // aRc：続けて撃つ間の、ならした反動 [m/s²]（前が ＋。反動を打ち消すのに要る横の加速）。歩く傾きと足の置き所が使う
  }
  if (inp.hit) { // 試験用の被弾：正面から胸へ
    shotOut(w, m.x + m.facing * 14, m.y + 0.6, -m.facing * 40, 0, KINDS._.dmg * DMGJ / w.dmgJ, { art: 'shotShell', kg: slugKg({ game: 'v', dmgJ: DMGJ }, KINDS._.dmg) });   // どの作品でも、ヴァルケンの砲台の弾と同じ重さ・エネルギー
  }

  // ── 力の集計 ──
  m.burnT += dt; let fx = 0, fy = -P.M * gM, tq = 0; const wallWas = m.wallN; m.wallN = 0; m.rub = false;   // m.rub：この拍に体が地形の横の面か下の面に当たったか（床と、自機だけの見えない壁は含めない）。m.wallN：この拍に胴か脚が横から当たった壁の向き（押し返す向き ±1。足が上がれない段も。操縦者が見る。力ではない。設計の見直し 50）
  const feet = m.feet;
  const sup = feet.filter(onLeg);
  const rolling = sup.length > 0 && sup.every(f => f.st === 'RL');
  const D = m.dbg; D.sup = sup.length; D.slip = false; D.Fx = 0; D.Fy = 0; D.cop = 0;
  D.cp = m.x + m.vx / Math.sqrt(gM / Math.max(0.5, m.y - (m.dbg.ys || 0)));
  let vdes = 0; if (!inp.jump) m.lit = false;   // lit：今の押している間に、もう噴いたか（噴き始めの音は、新しく押してから 1 回だけ。ヴァルケン $82:9372。検証 542.2。プ＋実）
  m.boost = m.zgBoost = false;
  let jets = false;
  const sinkT = Math.sqrt(2 * (inp.jump ? P.jDeep : P.jPrep) / Math.max(gM, 0.1));   // 脚の力を抜いて、溜めの深さまで沈むのにかかる時間

  if (m.ign !== null && ((hip[1] < m.ign - 0.5 && !(m.over >= m.ign)) || w.t > m.ignT)) m.ign = null; // 足場の下へ抜けた
  if (inp.jumpPressed && feet.some(f => f.st !== 'AIR') && !m.jump) {   // 走りの歩と歩の間（両足とも運んでいる途中）に押しても、溜めに入り、次の足が着いてから蹴る（設計の見直し 64）
    if (inp.crouch && sup.length && sup.every(f => thinAt(f.x, f.y, 1))) { // 下＋ジャンプ：すり抜け足場から降りる
      m.ign = sup[0].y; m.ignT = w.t + 1.5; for (const f of feet) f.st = 'AIR'; sup.length = 0; m.ev.push('drop');
    } else { m.jump = true; m.rise = inp.rise; m.jPrep = true; m.jumpT = 0; m.jD = 0; m.jR = sup.length && sup.every(f => f.st === 'RL') && (inp.dash || landOn(P, m.vx, true) === 'RL') ? P.dashJump : [1, 1]; m.ev.push('jump'); }
  }

  const mean = h => sup.length ? sup.reduce((a, f) => a + h(f), 0) / sup.length : 0, yC = mean(f => f.y), yS = mean(f => floorAlong(f.x, f.y, hip[0], m.ign)); D.ys = yS; // yC：足の着いた点の高さ、yS：腰の真下の床の高さ
  // 3 基の噴射への配分は、機体座標で最大 1 フレーム保つ。振り向きで軸が変わる時と、加速の切り替えで
  // 背中と肩の出力範囲が変わる時は、熱を計上する物理ステップで配分し直す。nextJets が返す関数に、欲しい加速と回す力を渡す（保つ間は null）
  const nextJets = () => {
    jets = true; const f = m.facing; m.zgN = ((m.zgN || 0) + 1) % 4;
    const prev = m.zg?.face === f && m.zg.boost === boost ? m.zg : null;
    return m.zgN !== 1 && prev ? null : (axW, ayW, tauW, gain = 1, main = true) => {
      const c = Math.cos(m.th), s = Math.sin(m.th), Dx = (c * axW + s * ayW) * f * P.M, Dy = (-s * axW + c * ayW) * P.M;
      const e = clamp(wrap((f > 0 ? m.aim : Math.PI - m.aim) - m.th * f), 0, Math.PI / 2);
      m.zg = zgAlloc(P, [Dx, Dy], tauW * f, e, prev, gain, main);
      m.zg.face = f; m.zg.boost = boost;
    };
  };
  const pushJets = () => { const f = m.facing;
    m.thr = [];
    for (let i = 0; i < 3; i++) { // 力は、その時点の噴射口の位置にかける。回す力はここから自然に出る（別に足さない）
      const F = m.zg.F[i], q = fr.loc(m.zg.TH[i].p), Fx = fr.c * F[0] * f - fr.s * F[1], Fy = fr.s * F[0] * f + fr.c * F[1];
      fx += Fx; fy += Fy; tq += (q[0] - m.x) * Fy - (q[1] - m.y) * Fx;
      m.thr.push([q[0], q[1], Fx, Fy]); m.zgImp = (m.zgImp || 0) + Math.hypot(Fx, Fy) * dt;
    }
  };
  // 当たって押された横の速さのうち、まだ残っている分 shoved（contactMe が足す）。操縦が同じ向きへ進もうとしていなければ、噴射で打ち消す：自分で出した速さ（ダッシュを離した後や跳んだ勢い）には触れない
  m.shoved = P.man || gM === 0 ? 0 : sgn(m.shoved) * clamp(m.vx * sgn(m.shoved), 0, Math.abs(m.shoved));
  const shoved = Math.abs(m.shoved) > 0.1 && inp.mx * m.shoved <= 0 ? m.shoved : 0, calmA = k => { const q = clamp(-k * shoved, -P.zgA, P.zgA); m.shoved += q * dt; return q; };   // 強さは zgA まで
  if (sup.length) {
    // 進みたい速度 → 欲しい水平力
    const sF = mean(f => slopeOf(groundRect(f.x, f.y + 0.05, m.ign)));   // 立っている床の傾き
    const cB = 1 / Math.hypot(1, sF), sB = sF * cB;   // その角 β の cos・sin
    // 足が滑る急な坂（傾きが足の静止摩擦を超える）では立ち止まれない。入力が無ければ、坂の下へ歩いて降りる（止まろうとすると、足だけが坂に残って体が先に落ち、胴が坂に当たって倒れる）
    const slide = !rolling && !m.jump && !inp.mx && !standable(P, groundRect(sup[0].x, sup[0].y + 0.05, m.ign)), mx = slide ? -sgn(sF) : inp.mx;
    let a, wheel = null; const dir = sgn(mx), v0 = m.vx * dir;
    const along = (a, q) => clamp(a, cB * (-q - gM * sB), cB * (q - gM * sB));   // 面に沿う力 q（1 kg あたり）で出る横の加速 cosβ（±q − g sinβ）の間に、狙う加速 a を収める
    // 歩いて進みたい速さ。上がれない段の手前では、脚が当たってよい速さ vTrip まで、止まる時と同じ強さで落とす（設計の見直し 92）。車輪で進む間（ダッシュと、離した後の惰行）は、噴射 aRoll で落とす（車輪の速さのまま段に当たると、足だけが止まって前へ倒れる）。段に当たったら脚で押さずに立つ（wallWas：前の拍に触れた壁の向き。押し続けると、胴が段の上へ乗り出す）。跳ぶ溜めの間は落とさない
    const over = Math.max(0, v0 * v0 - P.vTrip * P.vTrip), wall = mx !== 0 && blockedAhead(m, hip[0], dir, (over && v0 > 0 ? rolling ? over / (2 * P.aRoll) : walkD(P, v0, P.vTrip, gM) : 0) + P.tripGap, yS, Math.max(0, v0)), slow = !m.jump && wall, vWall = wallWas * dir < 0 ? 0 : P.vTrip;
    // stop：車輪で進む間、残りの道のりで vTrip までちょうど落としきる減速。速さの差に比例させると、終わりぎわが弱くて間に合わない
    const stop = rolling && slow && v0 > P.vTrip ? over / (2 * Math.max(slow - P.tripGap, 0.1)) : 0; D.wall = wall;
    const want = mx * P.vWalk * upRate(P.upK, sF * dir) * (inp.crouch ? 0.5 : 1), vCap = m.jump ? jumpCap(m, hip[0], yS, dir, want, gM) : v0 <= 0 ? Infinity : climbCap(m, hip[0], yS, dir, gM), goal = dir * Math.min(slow ? vWall : Infinity, vCap, Math.abs(want));
    if (rolling) {
      // ダッシュ入力なしで車輪に乗っているのは、勢いよく着地したときとダッシュをやめたとき。
      // 進んでいる向きへ入力していれば、勢いのまま転がり、歩きの速さまで落ちたら歩きに移る。入力がなければ全力で止める
      const keep = !inp.dash && inp.mx !== 0 && inp.mx * m.vx > 0;
      vdes = inp.dash ? inp.mx * (inp.mx * m.facing < 0 ? P.vBack : P.vDash) * upRate(P.dashK, sF * dir) : keep ? inp.mx * P.vWalk : 0;
      const vRoad = roadCap(m, hip[0], yS, gM); if (Math.abs(vdes) > vRoad && vdes * m.vx > 0) vdes = sgn(vdes) * vRoad; if (slow) vdes = dir * Math.min(Math.abs(vdes), vWall);
      a = (Math.abs(m.vx) > vRoad ? 8 : inp.dash || keep ? 3 : 8) * (vdes - m.vx); if (stop) a = -dir * stop;
      const drive = Math.min(P.aDrive, P.pw / Math.max(1, Math.abs(m.vx)));
      let lim = (a * m.vx > 0 || Math.abs(m.vx) < 0.5) ? drive : P.aBrake;
      const roll = 1.2, coast = keep && Math.abs(m.vx) <= vRoad; if (coast) lim = roll; // 惰行（転がりの抵抗だけ）
      if (keep) lim = Math.min(P.aBrake, roll + Math.max(0, -gM * sB * dir));   // 歩きへ移るまでの惰行は、下り坂でも平らな所と同じだけ遅くなる：坂が押す分はブレーキで受ける（受けないと、歩きの速さまで落ちずに転がり続ける。設計の見直し 159）
      // 狙う加速は、駆動・制動・惰行の強さ lim と、滑り出す手前の、弱い方まで
      a = along(a, Math.min(lim, P.mu[0] * gM * cB));
      // 実際に出る力の限り wheel：進む向きへは駆動まで、逆の向きへは車輪を止められるので摩擦まで（着地の勢いを受ける時も。止まっている時は両方）
      // 両輪で止まる時は姿勢を戻すために前へ駆動しない。片足で段を越える間は支えを優先。
      const braking = !inp.mx && sup.length === 2;
      const push = P.M * (braking ? 0 : coast ? roll : drive);
      wheel = Math.abs(m.vx) < 0.5 ? null : m.vx > 0 ? [-Infinity, push] : [-push, Infinity];
      fx -= P.M * P.drag * m.vx * Math.abs(m.vx); m.vcmd = m.vx;
    } else {
      // 脚の送り速度 vcmd は入力へ向かう。機体の速さから vWin より離さない
      m.vcmd += clamp(goal - m.vcmd, -12 * gM / G0 * dt, 12 * gM / G0 * dt);
      m.vcmd = clamp(m.vcmd, m.vx - P.vWin, m.vx + P.vWin);
      vdes = m.vcmd;
      a = along(clamp(P.kv * (vdes - m.vx), -P.aWalk, P.aWalk), P.mu[0] * gM * cB);   // 車輪と同じく、滑り出す手前まで：急な坂で前へ押しすぎると、床を押す力が減り、体が坂にもたれて滑り落ちる
      // 跳ぶ蹴り：蹴り終わりに進みたい速さになるよう、横へも蹴る。上へ蹴る力は減らさない（跳ぶ高さは同じ）。床を強く押している間なので、摩擦の限りも歩く時の fJump 倍ある（設計の見直し 164）
      if (m.jump && !m.jPrep) { const q = P.mu[0] * P.fJump * G0; a = clamp((goal - m.vx) / kickT(P, gM, m.vy, Math.sqrt(Math.max(0, m.jE - 2 * gM * (hip[1] - yS - P.hStand)))), -q, q); }
    }
    // 脚の伸縮（ばね・減衰）→ 欲しい垂直力。脚の出力で頭打ち
    // 動く時の腰の高さ hGo(速さ)：立つ高さから、歩く高さ hMove へ移す。腰を落とすのは速まるにつれて。上げる（立つ姿勢の低いレイノス2）のは、進みたい速さが出る前から：膝が曲がったままでは、後ろへ伸ばした脚で蹴れない
    const hGo = v => P.hStand - (P.hStand - P.hMove) * clamp(v / (0.5 * P.vWalk), 0, 1), vc = Math.abs(m.vcmd);
    let hT = inp.crouch ? P.hStand - (P.hStand - P.hCrouch) * inp.crouch : rolling ? P.hRoll : Math.max(hGo(vc), hGo(Math.max(vc, Math.abs(goal))));
    // 加速・減速のあいだは腰を落とす：重心が下がり、足を遠くへ置けるので、倒れずに強く蹴れる（踏ん張れる）
    //  速さの差を、今の速さを減らす分 cut と、足す分 add に分ける。減らす時は前の足を遠くへ置くので深く、足す時は後ろの足のかかとが浮かないように浅く落とす（設計の見直し 58）
    //  ローラーも同じ式：減らす時だけ、走る高さ hRoll から、進む側へ踏ん張って止まる高さ hStop へ（設計の見直し 61）
    const hull = h => Math.min(h, floorHip(m, sF) + P.upGap);   // 腰を落としてよい限り：今の傾きで、胴の角が床に着かない高さ（h より上へは求めない）
    if (!inp.crouch) {
      const vw = rolling ? vdes : goal, cut = Math.max(0, Math.abs(m.vx) - Math.max(0, vw * sgn(m.vx))), add = Math.abs(vw - m.vx) - cut, dip = (h, dv) => h * clamp(dv / (0.5 * P.vWalk), 0, 1);
      const dive = Math.max(dip(rolling ? 0 : P.hDip, add), dip(rolling ? P.hRoll - P.hStop[m.vx * m.lf > 0 ? 1 : 0] : P.hDipB, cut));
      hT = Math.max(hT - dive, rolling ? hull(hT) : 0);   // 車輪で深く傾いている間は、胴の角が床に着くほどは落とさない：着くと、足が床から浮いて体を起こせない（歩きの傾きは浅く、下の floorTilt で足りる）
    }
    // 進む先の坂に胴の角が当たりそうな時は、腰を落とさない：立った高さでも足りない分だけ、下で体を反らす
    const nose = noseSlope(m, hip[0], yS, sF, inp.mx ? sgn(inp.mx) : 0);
    if (!rolling && !inp.crouch && !m.jump && floorTilt(m, 0, nose, hT, sF)) hT = P.hStand;
    const kz = rolling ? P.kzRoll : P.kz, cz = rolling ? P.czRoll : P.cz;
    const fMax = P.M * G0 * (sup.length > 1 ? P.fLeg2 : P.fLeg1);
    // これから通る床の傾き sA：腰の真下から seeT 先までの床の上がり下がりの平均。長い坂では面に沿い、短い坂や段の終わりでは脚で受け流す（坂の終わりで体を打ち上げない）
    const go = m.vx * P.seeT, sA = Math.abs(go) > 0.5 ? mean(f => floorAlong(f.x, f.y, hip[0] + go, m.ign) - floorAlong(f.x, f.y, hip[0], m.ign)) / go : sF;
    const hipH = hip[1] - yS, cyS = Math.max(0.5, m.y - yC), vFl = roadV(m, hip, yS, go, sA * m.vx, mean), vyF = m.vy - Math.max(vFl, Math.min(0, m.vy) - P.vGive);   // vyF：これから通る床の面から離れていく速さ（縦）。床が下がっていく所では、脚は体が今落ちている速さより vGive だけ速く縮むまで（急な下り坂でも体を支え続ける）
    // 脚を伸ばす目標の高さ hRef：沈み込んだら、その少し上（0.25 m）までしか目標にしない（着地の衝撃は主に減衰で受け、ばねに溜めない）。そこからゆっくり立ち姿へ戻す。
    //  宙から足が着いた時（landed）も同じ：上へ動きながら高い段へ着いても、前の床での高さのまま全力で伸びない
    // 着地のあと全力で押し返すと、立ち姿を通り過ぎて足が浮き、次の動作ができない時間が増えるため
    // ジャンプの溜め：キーを押したら、まず腰を jPrep だけ落とし（脚の力を抜いて沈む）、沈みきって（jLow）両足が着いてから蹴る。足を運んでいる途中なら、沈んだ高さを保って待つ（溜めの間も歩は続ける。下の足の運び）
    //  深さ：短く押せば jPrep、押している間は jDeep（しゃがんだ姿勢の深さ）まで沈み続ける。離した所で蹴る（jD：押している間に、jPrep より深く沈んだ分。離したあとの行き過ぎは数えない）。もう腰が低くて jDeep まで沈めない時（車輪で滑る間）は、沈める分をいっぱいに沈めれば jDeep と同じに数える。蹴る力はどちらも同じ fJump で、深いほど長く蹴るので高く跳ぶ（設計の見直し 65）
    //  高さを選ぶ跳び（入力の欄 rise：立った高さから重心が上がる m。無ければいつもの高さ）：蹴る力は同じで、その高さの勢いに達したら蹴り終える（レイノス2 の歩く敵は初速が 4 通り。検証 431.1。試作 471）
    //  天井が低い所では、跳ぶ勢いを、頭が天井の roofGap 手前に届く分までにする（headRoom。設計の見直し 97・164：横へ進みながらかすると、頭が天井に引かれて体が回る）
    if (m.jump && m.jPrep) { const low = d => Math.max(P.hMin + P.jMargin, hT - d, rolling ? hull(hT) : 0), tap = low(P.jPrep), deep = low(P.jDeep); hT = inp.jump ? deep : tap; if (inp.jump) m.jD = clamp((tap - hipH) / Math.max(tap - deep, 1e-6), 0, 1) * (P.jDeep - P.jPrep); m.jLow = hipH <= hT;
      if ((m.jLow && m.feet.every(f => f.st !== 'SW')) || m.jumpT > sinkT + P.jWait) { m.jE = (m.jR[0] + (m.jR[1] - m.jR[0]) * m.jD / Math.max(P.jDeep - P.jPrep, 1e-6)) * legE(P, P.jPrep + m.jD); if (m.rise != null) m.jE = Math.min(m.jE, 2 * gM * m.rise);   /* 操縦が高さを選んだ跳び */ m.jPrep = false; m.jumpT = 0; m.ev.push('kick'); } }
    let hr = m.hRef === undefined ? hT : m.hRef;
    hr = Math.min(hr + Math.min(P.hRiseV[0], P.hRiseK * (hT - hr) + P.hRiseV[1]) * dt, hT);
    if (vyF < 0 || m.landed) hr = Math.min(hr, hipH + P.hDrop); m.hRef = hr; m.landed = false;
    const need = P.M * (gM + sA * a + kz * (hr - hipH) - cz * vyF); D.both = need > P.M * G0 * P.fLeg1;   // both：片脚では支えきれないので、両脚で受けている間
    let Fy = Math.min(need, fMax);   // sA·a：横へ a で加速しながら坂の面に沿うのに要る、縦の加速（設計の見直し 128）。負（腰を下ろしたい）のまま持ち、背中の噴射を支える分を足してから、脚が引けない 0 で切る
    // 着地で腰が沈んだまま次の段に進むと、足より先に胴の下端が角に当たるか、足を段に上げられない。
    // 一歩先までに上れる段があれば、胴の下端と腰が段に来るまでの時間と胴の回転から、必要な脚の力を求める。
    if (m.vx && gM > 0 && !m.jump && !inp.crouch) {
      const nose = fr.loc([m.vx * m.facing > 0 ? P.box[2] : P.box[0], P.box[1]]);
      const r = nextStep(P, hip[0], nose[0] - hip[0] + m.vx * P.tSwing, yS, m.ign);
      if (r) for (const [[x, y], gap] of [[nose, P.upGap], [hip, P.footUp]]) {
        const t = (r[m.vx > 0 ? 0 : 1] - x) / m.vx;
        const vy = m.vy + m.om * (x - m.x), rise = r[2] + gap - y - vy * t;
        if (t > 0 && rise > 0) Fy = Math.max(Fy, Math.min(fMax, P.M * (gM + 2 * rise / (t * t))));
      }
    }
    if (m.jump && !m.jPrep) {
      // 蹴り始めた後にも頭上の地形は変わる。足が離れるまでは蹴り終える高さを下げられる。
      if (gM > 0) m.jE = Math.min(m.jE, 2 * gM * Math.max(0, hipH + headRoom(m, fr) - P.roofGap - P.hStand));
      Fy = Math.min(fMax, P.M * G0 * P.fJump);
    }
    if (m.jump && m.jPrep && !m.jLow) { // 溜め：脚の力を抜いて腰を落とす。坂や段へ走り込んで床が速く上がってくる時は、平らな床で力を抜いて沈みきる速さまでに、脚で支える（抜いたままだと、胴の角が坂に突っ込む）。体が自分で落ちる分は数えない：着地してすぐの溜めは、落ちる勢いのまま沈む
      const sink = vyF - Math.min(0, m.vy) + Math.sqrt(2 * gM * P.jDeep); Fy = sink < 0 ? clamp(P.M * (gM - cz * sink), 0, fMax) : 0; }
    if (hipH < P.hMin && m.vy < 0) { // 底づき（構造の当たり）：落ちてくる勢いを止めるだけで、はね返さない。押し上げるのは脚の力（設計の見直し 100）
      const hs = P.M * (gM + P.kBot * (P.hMin - hipH) - P.cBot * m.vy);
      if (hs > Fy) { Fy = hs; if (m.vy < -1.5) m.ev.push('bottom'); }
    }
    // 床の上で進む向きへ速まる間は、脚・車輪に加えて背中の噴射でも押す（どの機体も。人には噴射が無く、後ろに荷を引く間 m.tow は使わない。歩きから跳ぶ溜めと蹴りの間は、脚が横へも蹴るので除く）。脚で蹴れるのは足が重心より後ろにある分だけで、歩き出しは原作の速まり方に届かない
    //  無重力で押す加速 zgA を限りに、力の線を噴射口から重心へ通す（回す力は出ない）。体が前へ傾くと力の線は床へも向くので、その分 press（1 kg あたり）は脚が支える
    //  足を床から引き離す向き（急な下り坂）には噴かない：脚が高さを保てず、車輪も床を押せない。jet：足りない速さ。詰める強さは、車輪・脚の力（上の a）と同じ。歩きは、脚が最後の vWin を詰める
    m.thr = []; m.press = 0;
    const win = P.keen ? 0 : P.vWin, lack = rolling ? vdes - m.vx : goal - m.vx, jet = rolling ? (inp.dash && a * lack > 0 ? lack : 0) : !m.jump && Math.abs(lack) > win ? lack - sgn(lack) * win : 0;
    // (ux, uy)：背中の噴射口から重心へ通る線。shove：胴の向きへ、加速 q（1 kg あたり）で押す（背中の噴射 1 基）
    const b = fr.loc(P.bp), ux = m.x - b[0], uy = m.y - b[1], l = Math.hypot(ux, uy), on = ux * sF - uy;   // on：足もとの床へ押しつける分（坂では、前へ押す力も床へ向く）
    const shove = q => {
      const F = on < 0 ? 0 : Math.min(P.M * q, on ? Math.max(0, fMax - Fy) * l / on : Infinity) / l;   // 床へ押しつける分は、脚が支えきれるだけ
      if (F) m.thr.push([b[0], b[1], F * ux, F * uy]); fx += F * ux; fy += F * uy; m.press = F * on / P.M; Fy += F * on; };
    const top = rolling ? P.aRoll : P.zgA, gain = (P.keen || 1) * (rolling ? 3 : P.kv);
    // tip：脚に荷重が乗っていない間に、バーニアでは足りない回す力（下の姿勢の所で決める。1 刻み前の値）。ある間は、進む力も止める力も、宙と同じ 3 基の配分で一度に頼む
    const tip = m.tip || 0, fwd = !P.man && !m.cold && !m.tow && on >= 0 && jet * inp.mx > 0 && inp.mx * m.facing > 0, push = Math.min(top, gain * Math.abs(jet)); m.tip = 0;
    if (fwd && !tip) shove(push);
    // calm：当たって押された速さ shoved を、噴射で打ち消す（上の m.shoved）
    // 胴の向きと逆へ進む時（back）も、同じ決まりで噴射で押す：目標の速さは、歩きは前と同じ、ダッシュは値の組の vBack（レイノス2 だけ、原作の機体の表に前と別の値がある）。登れない段の手前（slow）で落とす時も、脚と車輪の力で足りない分を噴射で押す。床でも噴く機体（P.keen。作品の表の説明）は、止まるか引き返す時も同じ。
    //  胴の向きへ押すなら背中の 1 基（上の shove。もう使っていれば、残りを 3 基で）、逆へ押すなら宙と同じ 3 基の配分（背中の噴射は、真後ろから前へしか強く押せない）
    if (!P.man && !m.cold && !m.tow && (!m.jump || tip)) {
      const off = Math.abs(m.vx) - (slow ? vWall : 0), back = !m.jump && inp.mx * m.facing < 0 && inp.mx * jet > 0, halt = !m.jump && !back && (P.keen && inp.mx * m.vx <= 0 || slow) && off > 0.1, calm = !back && !halt && shoved && !m.jump;
      const q = back || fwd && tip ? sgn(jet) * push : halt ? -sgn(m.vx) * clamp((stop || P.kv * off) - Math.abs(m.aAct), 0, slow ? top : P.zgA) : calm ? calmA(P.kv) : 0;
      if (q * m.facing > 0 && !m.thr.length && !tip) shove(Math.abs(q)); else if (back || halt || calm || tip) { const plan = nextJets(); if (plan) plan(q, 0, tip, 1, !!tip); pushJets(); }
      if (back) a = sgn(a) * Math.max(0, Math.abs(a) - Math.max(0, m.thr.reduce((r, t) => r + t[2], 0) * sgn(a) / P.M));   // 噴射で足りる分は、脚と車輪では押さない（床で押す分だけ、体を傾ける）
    }
    Fy = Math.max(0, Fy);
    // 姿勢：加速に合わせて前傾、欲しいトルク
    // ローラー中は加速に合わせて大きく傾ける。傾きは「実際に出ている加速＋leanLead」までに抑える（滑る路面で前のめりに倒れないため）
    const aL = rolling ? sgn(a) * Math.min(Math.abs(a), Math.max(0, m.aAct * sgn(a)) + P.leanLead) : a, gL = m.jump ? G0 * P.fJump : Math.max(gM + m.press + sA * aL, 0.2 * gM, 1e-3);   // gL：坂に沿って速さを変える間の、縦に支える重さ（1 kg あたり）。跳ぶ溜めと蹴りの間は、蹴る強さ。体は aL と gL の比だけ傾ければ釣り合う
    let thDes = rolling ? clamp(-Math.atan(aL / gL) * P.rollLean, -P.rollLeanMax, P.rollLeanMax)
      : clamp(-P.leanK * aL * gM / gL, -P.leanMax, P.leanMax) - clamp(m.aRc / gM, -P.leanMax, P.leanMax);   // 撃っている間は、反動と釣り合う分だけ先に傾ける（反動と床の力の比。歩きの傾きと同じ限りまで：大砲の 1 発で深く傾けると倒れる）
    // 短い脚で止まる時に胴を床へ傾けると、姿勢を保とうとして逆に加速する。
    thDes = floorTilt(m, thDes, nose, Math.min(hT, hip[1] - yS), sF);
    if (rolling) for (const f of sup) { const t = legPose(m, f).a1; thDes = m.lf * clamp(m.lf * thDes, Math.min(0, t - P.jHip[1]), Math.max(0, t - P.jHip[0])); }   // ローラーの傾きは、両脚の股関節の範囲の中で選ぶ（胴の傾き ＝ 大腿の向き − 股関節の角）。傾きを減らすだけで、逆の向きへは反らせない（設計の見直し 57）
    if (rolling && thDes && edgeNear(m, hip[0], yS)) thDes = 0;   // 床の端の手前では、離れる前に体を起こしておく
    if (m.jump && !rolling) thDes = canBoost(m, inp) ? boostTh(m, inp.mx) : 0;   // 跳ぶ溜めと蹴りの間に、離れたあとの姿勢を作っておく（噴くなら噴く姿勢、噴かないならまっすぐ。設計の見直し 164）
    m.acmd = aL;
    const tqDes = P.I * (P.kp * wrap(thDes - m.th) - P.kd * m.om);
    // 支持範囲（接地している足のかかと〜つま先。足の裏は床に沿うので cos で縮む）。歩きで足首の範囲の端に来て足が傾いた脚（legPose）は、床に残っているつま先（かかと）の 1 点だけで支える（設計の見直し 58）。車輪の脚も同じ（設計の見直し 61）
    let lo = 1e9, hi = -1e9;
    for (const f of sup) {
      const { tip, fo } = legPose(m, f), c = Math.cos(fo) * m.lf, back = f.x + c * (tip < 0 ? P.toe : -P.heel), front = f.x + c * (tip > 0 ? -P.heel : P.toe);
      lo = Math.min(lo, back, front); hi = Math.max(hi, back, front);
    }
    const grip = sup.reduce((q, f) => q + (P.spike ? 1 : gripOf(groundRect(f.x, f.y + 0.05, m.ign))), 0) / sup.length;   // 摩擦は機体の足の値 × 立っている床の滑りやすさ（両足の床が違えば平均）。滑り止めの足（P.spike）は床によらない
    const hold = holdOn(cB, sB, P.mu[0] * grip, wheel);
    // cop：体の重さを支えながら進む時に要る圧力中心（重心から横へ）。力は床が返せる分で見るので、上り坂に押し返される間は重心より前に来る。車輪はここを前後から挟む（下の RL）
    const roll = hold(P.M * aL, P.M * gL); D.cop = -cyS * roll.X / Math.max(roll.Y, 0.2 * P.M * gM, 1);
    if (Fy > 1) {
      // 地面反力は「支持範囲内の1点（圧力中心）に、摩擦円錐内の力」しか出せない
      let Fx = P.M * a;
      let p = m.x + (tqDes - cyS * Fx) / Fy;
      D.pReq = p;
      if (p < lo || p > hi) { p = clamp(p, lo, hi); Fx = (tqDes - (p - m.x) * Fy) / cyS; } // 姿勢を優先し、水平力を譲る
      const got = hold(Fx, Fy); D.slip = got.slip;
      if (got.cut) { Fx = got.X; Fy = got.Y; p = clamp(m.x + (tqDes - cyS * Fx) / Math.max(1, Fy), lo, hi); }
      fx += Fx; fy += Fy; tq += (p - m.x) * Fy + cyS * Fx;
      m.aAct += (Fx / P.M - m.aAct) * Math.min(1, dt * 8);
      D.p = p; D.Fx = Fx; D.Fy = Fy; D.lo = lo; D.hi = hi;
    }
    if (Fy < 0.3 * P.M * gM) { // 脚に荷重が乗っていない間は、空中と同じくバーニアで、脚と同じ目標の傾きへ保つ（跳ぶ溜めで脚の力を抜く間は、まっすぐ）。足りない分 tip は、空中と同じく 3 基の噴射に頼む
      const want = P.I * (30 * wrap((m.jump ? 0 : thDes) - m.th) - 8 * m.om), lim = P.I * P.rcs, got = clamp(want, -lim, lim); tq += got; if (!m.hot && !m.cold) m.tip = want - got;
    }
    fuelStep(m, P, dt, 0, P.fuelRe);
  } else {
    m.vcmd = m.vx; m.boost = false;
    // ── 空中：脚は力を出せない ──
    const rl = P.noz, f = m.facing, rise = m.getup ? riseOn(m, fr, gnd, inp.mx || 0) : null, up = rise?.low && inp.jump ? null : rise; m.grab = up && up.r; if (!up) m.getup = 0;   // 天井の下で跳ぶ操作をしている間は、手足で這う代わりに噴射で抜ける
    const alpha = Math.atan2(rl[1], rl[0] * f), d0 = alpha + Math.PI / 2, R = Math.hypot(rl[0], rl[1]);
    // vAir：宙で左右を押して、背中と肩の噴射で出す横の速さ。計画を追って飛ぶ操縦（chasePad）の mx は傾きの量 lean で、横の動きは主噴射の傾きが受け持つので使わない
    const vAir = inp.lean ? 0 : P.dashJet;
    // 宙で進む向きへ出してよい速さ。0（壁か天井に触れている）なら、噴射でも傾きでも押さない（押すと、摩擦や角の引っかかりで上がれない）
    const way = vAir && gM > 0 && !off && !up ? Math.sign(inp.mx || m.vx) : 0, top = way ? wallPace(m, fr, way) : Infinity;
    let over1 = 0, into = 0;   // over1：主噴射の首振りだけでは足りない、回す力（vAir がある時だけ、同じ噴射で出す）。into：触れている壁へ、主噴射が押しつける加速（壁との摩擦で昇れなくなる）
    if (off) { /* 噴射もバーニアも出ない */ }
    else if (zgHeat && m.hot) {
      // 過熱中は制動噴射も止める。気流や接触などの外力はそのまま受ける。
      fuelStep(m, P, dt, 0, P.fuelHot);
    }
    else if (up) {
      // ── 起き上がり：手足で床を押す ── 床の力は、立っている時と同じ決まり（支えの範囲の中の 1 点に、摩擦の限りの中で、両脚の力まで）。体を真っすぐに戻すのを優先し、横の力を譲る。足が床に着いたら（下の足の運び）、立つ脚に代わる
      //  回る速さは、床から離れてもバーニアで真っすぐに止められるまで（速く回すと、起きたあと反対側へ倒れる）
      //  上がる速さは upV まで。上げる高さの手前では、重さの半分の強さで止まれる速さまで（床は体を引けないので、止めるのは重さだけ）
      const h = m.y - up.y, d = up.top - m.y, Fy = clamp(P.M * (gM + P.upC * (sgn(d) * Math.min(P.upV, Math.sqrt(gM * Math.abs(d))) - m.vy)), up.low ? 0.5 * P.M * gM : 0, P.M * G0 * P.fLeg2);   // 這う間は、体を下ろす時も重さの半分は手足が持つ（床を押していないと、横へ運べない）
      const vx = up.low || Math.abs(wrap(m.th)) < P.upTilt ? up.dir * P.vTrip : 0;
      const e = up.low ? 0 : wrap(-m.th), tqDes = P.I * P.kd * (sgn(e) * Math.min(P.kp / P.kd * Math.abs(e), Math.sqrt(2 * P.rcs * Math.abs(e))) - m.om), lim = P.mu[0] * gripOf(up.r) * Fy, p = clamp(m.x + (tqDes - h * clamp(P.M * P.kv * (vx - m.vx), -lim, lim)) / Math.max(1, Fy), up.lo, up.hi);
      const cB = flatOf(up.r), got = holdOn(cB, slopeOf(up.r) * cB, P.mu[0] * gripOf(up.r))(clamp((tqDes - (p - m.x) * Fy) / Math.max(0.5, h), -lim, lim), Fy);   // 急な坂では、手足も面に沿って滑る
      fx += got.X; fy += got.Y; tq += (p - m.x) * got.Y + h * got.X;
      if (Fy < 0.3 * P.M * gM) tq += clamp(P.I * (30 * e - 8 * m.om), -P.I * P.rcs, P.I * P.rcs);   // 立っている時と同じ：荷重が乗っていない間は、バーニアで姿勢を保つ
    }
    else if (gM === 0 || w.fly) {   // w.fly：重さのある所を、無重力と同じ 3 基の噴射で飛ぶ（面の係が立てる。場面 17）。噴射で出せる強さのうち、重さを支える分 hold を先に取り、残りで動く。背負う噴射器（m.pack）があれば、重さはそれが支える（力は重心を通る。表 PACK）
      // ── 無重力：押したい向き（入力）か、止めにいく向き（入力なし）へ、3 基の噴射で押す。姿勢も噴射だけで戻す ──
      if (m.pack) { fy += P.M * gM; m.packF[1] += gM; }
      if (m.cold) tq += clamp(P.I * (P.zgKp * wrap(-m.th) - P.zgKd * m.om), -P.I * P.rcs, P.I * P.rcs);   // 火を入れない間は動けず、姿勢だけを、火の要らないバーニアで保つ
      const plan = !m.cold && nextJets();
      if (plan) {
        const hold = holdOf(m);
        const A = P.zgA - hold, br = inp.noBrake ? 0 : 1;
        const drive = (input, v, ref, horizontal) => {
          if (inp.flight && zgHeat) {
            const { target, acc } = inp.flight;
            // 脚が動く時も機体全体の運動量を基準にする。胴だけの揺れに噴射で対抗しない。
            let center = v;
            for (const foot of m.feet) if (foot.mass) center += ((horizontal ? foot.pvx : foot.pvy) - v) * P.mFoot / P.M;
            return clamp((target[horizontal ? 0 : 1] - center) * 60, -acc, acc);
          }
          if (!input) {
            if (zgHeat) return br * clamp((ref - v) * 60, -L2_COAST, L2_COAST);
            return br * clamp((ref - v) * P.zgKb, -A, A);
          }
          if (!zgHeat) return P.zgTop ? input * clamp((P.zgTop[horizontal ? 0 : 1] - input * v) * 60, 0, A) : input * A;   // 最高速に着いたら噴かない（それより速くても、止めにはいかない）
          return l2FlightAcc(input, v, ref, air?.k || 0, boost, horizontal);
        };
        const axW = drive(inp.mx, m.vx, rvx, true), ayW = hold + drive(inp.my, m.vy, rvy, false);
        // 上限を変えるのは背中と肩だけ。方向入力中の姿勢は減衰の比を保ち、4 倍の速さで戻す。
        const gain = zgHeat ? Math.max(boost ? 2 : 1, Math.hypot(axW, ayW) / P.zgA) : 1;
        const rate = zgHeat && directed ? 4 : 1;
        const tauW = P.I * (P.zgKp * wrap(-m.th) * rate * rate - P.zgKd * m.om * rate);
        plan(axW, ayW, tauW, gain);
      }
      if (!m.cold) pushJets();
      if (zgHeat) {
        // gbr+176/178。加速をやめた次の 1 フレームは熱を保つ。方向だけなら空中、無入力なら地上と同じ速さで冷える。
        m.zgBoost = boost;
        if (boost) m.zgWait = 1 / 60;
        if (!boost && m.zgWait > dt / 2) m.zgWait -= dt;
        else fuelStep(m, P, dt, boost ? 1 : 0, directed ? P.fuelAir : P.fuelRe);
      }
    } else if (canBoost(m, inp)) {
      // ブースト：ノズル位置に推力。重心からずれているのでトルクが出る。首振りで釣り合わせる
      const thr = inp.throttle == null ? 1 : inp.throttle, T = P.M * G0 * P.thrust * thr;   // thr：主噴射のしぼり（0〜1）。省けば 1（自機はいつも 1。K の決定 2026-12-20、設計の見直し 52）
      const thDes = boostTh(m, m.vx * way < top ? inp.mx : 0);
      const tqDes = P.I * (P.airKp * wrap(thDes - m.th) - P.airKd * m.om);
      const dl = clamp(-Math.asin(clamp(tqDes / (T * R), -1, 1)), -P.gimbal, P.gimbal);
      const most = T * R * Math.sin(P.gimbal); if (vAir) over1 = tqDes - clamp(tqDes, -most, most);
      const ang = m.th + d0 + dl, ux = -Math.sin(ang), uy = Math.cos(ang);
      fx += T * ux; fy += T * uy; if (!top) into = Math.max(0, T * ux * way) / P.M;
      tq += (fr.noz[0] - m.x) * T * uy - (fr.noz[1] - m.y) * T * ux;
      if (thr < 1) { const lim = (1 - thr) * P.I * P.rcs; tq += clamp(tqDes + T * R * Math.sin(dl), -lim, lim); }   // しぼった分だけ、噴かない時と同じ空中のバーニアで首振りの足りない分を補う（しぼり 1 で今までの噴く時、0 で噴かない時につながる）
      fuelStep(m, P, dt, thr); m.boost = thr; m.burnT = 0; if (!m.lit) { m.lit = true; m.ev.push('burn'); } m.gim = d0 + dl;
    } else {
      fuelStep(m, P, dt, 0, P.fuelAir);
      tq += clamp(P.I * (30 * wrap(-m.th) - 8 * m.om), -P.I * P.rcs, P.I * P.rcs);
    }
    // 重さのある宙でも、無重力と同じ 3 基の噴射で姿勢を保つ（人には無い）。横の速さも変える。主噴射を上へ飛ぶのに使っている間は、背中と肩だけで行う
    //  横：方向を押せば vAir まで速め、逆を押せば落とす。離すと落とす機体と、惰性で進む機体（P.coast）がある（原作の決まり。l2airrelease.py・gunhazard.py air）。P.coast が 2 の機体は、vAir より速い間は半分の強さでそこまで落とす。ほかの機体は、押す向きへもっと速い間は押さない。先に壁がある時は、当たってよい速さ vTrip で着くように落とし、触れている壁へは押さない（wallPace。主噴射の傾きが壁へ押しつける分 into も打ち消す）。強さは無重力で押す加速 zgA まで
    //  姿勢：バーニアだけでは足りない分を足す。主噴射の間は首振りが受け持ち、足りない分 over1 だけを足す。倒れて地形に横たわっている間は手足が姿勢を受け持つので、頼まない。噴き終わってから P.tBurn の間は、断続して噴いて飛ぶ途中かもしれないので、飛ぶ時の傾き boostLean を超えた分だけを戻す
    if (!P.man && gM > 0 && !off && !up && !jets && !m.hot && !m.cold) {
      const V = Math.min(vAir, top), fast = m.vx * way > V, over = fast && m.vx * inp.mx >= 0 && (P.coast === 2 || top < vAir), calm = !over && !inp.mx && P.coast && shoved;
      const dv = (over ? way * V : inp.mx || !P.coast ? inp.mx * V : m.vx) - m.vx, A = P.zgA / (over && top >= vAir ? 2 : 1), move = vAir && Math.abs(dv) > vAir / 100 && (over || dv * (inp.mx || dv) > 0), lim = P.I * P.rcs;
      const th = wrap(m.th), free = m.burnT < P.tBurn ? P.boostLean : 0, want = -P.I * (30 * (th - clamp(th, -free, free)) + 8 * m.om), rest = m.boost ? over1 : m.fallen ? 0 : want - clamp(want, -lim, lim);
      const stop = m.fallen ? null : landBrake(m, hip, gM);
      if (move || calm || rest || into || stop) {
        const plan = nextJets(); if (plan) plan(stop ? stop[0] : into ? -way * into : move ? clamp(dv * (over && top < vAir ? WALL_KB : P.zgKb), -A, A) : calm ? calmA(P.zgKb) : 0, stop ? stop[1] : 0, rest, 1, !m.boost);
        pushJets();
      }
    }
  }
  // 接地・過熱などで噴射を中断したら、離床時に古い推力を再使用しない。
  if (!jets) { if (!sup.length) m.thr = []; m.zg = null; m.zgN = 0; }
  // 胴体が地面に当たったとき（膝をつく・倒れる）
  const b = P.box; let touch = false, seat = false;   // touch：体が地形に触れている、seat：そのうち、床の面が胴を下から支えている
  const pts = [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]], [0, P.head], [b[0], 0], [b[2], 0]].map(q => fr.loc(q));
  // 押し返す力：点 wp が、地形 r の面（向き nx・ny）へ dm だけめりこんだ時
  //  式は、ばね kWall と、速さを減らす力 cWall・滑りを止める力（摩擦の限りまで）。速さで決まる 2 つの力は、押したあとの速さで働くように、まとめて積分の所で解く（表 Dv：機体の速さ [vx, vy, om] から力 [fx, fy, tq] への 3×3。dampV）。
  //  今の速さで働かせると、胴の角と脚が一緒に当たった時に、止める力が 1 刻みで止めすぎて、1 刻みごとに向きの替わる力が大きくなり続ける（設計の見直し 120）
  const Dv = [0, 0, 0, 0, 0, 0, 0, 0, 0], damp = (rx, ry, ux, uy, c, vs) => { const J = [ux, uy, rx * uy - ry * ux]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) Dv[i * 3 + j] += c * J[i] * J[j]; fx += c * vs * J[0]; fy += c * vs * J[1]; tq += c * vs * J[2]; };   // 点の、向き (ux, uy) の速さを、相手の速さ vs へ近づける力 c×差
  const press = (wp, r, nx, ny, dm) => { const rx = wp[0] - m.x, ry = wp[1] - m.y, rv = rectV(r), vpx = m.vx - m.om * ry - rv[0], vpy = m.vy + m.om * rx - rv[1], vn = vpx * nx + vpy * ny, fn = Math.max(0, P.M * (P.kWall * dm - P.cWall * vn));   // 当たった箱に対する速さ（動く地形。上の rectV）
    if (fn > 0) { const push = (ux, uy, F) => { fx += F * ux; fy += F * uy; tq += (rx * uy - ry * ux) * F; }, vt = vpx * ny - vpy * nx, rn = rx * ny - ry * nx, lim = 0.6 * gripOf(r) * fn / (1 + dt * P.M * P.cWall * (1 / P.M + rn * rn / P.I));   // 摩擦の限り：押したあとの速さで見た、押し返す力から
      push(nx, ny, P.M * P.kWall * dm); damp(rx, ry, nx, ny, P.M * P.cWall, rv[0] * nx + rv[1] * ny);
      if (Math.abs(vt) * P.M * 20 < lim) damp(rx, ry, ny, -nx, P.M * 20, rv[0] * ny - rv[1] * nx); else push(ny, -nx, -Math.sign(vt) * lim); }
    touch = true; if (ny > 0) seat = true; if (nx) m.wallN = nx; };
  // すり抜け足場は、足までまるごと上にいた機体の胴だけを支える（上からだけ。設計の見直し 73）。m.over：足場にめりこむ前の、機体のいちばん低い点の高さ（すり抜け足場に坂は無いので、高さ 1 つで足りる）
  if (gM > 0) { const low = Math.min(...pts.map(q => q[1]), feet[0].y, feet[1].y), y0 = Math.max(m.over == null ? low : m.over, low); let on = false;
    for (const wp of pts) { const t = groundRect(wp[0], y0, m.ign); if (!t || !t[4]) continue; const d = topOf(t, wp[0]) - wp[1]; if (d > 0 && d <= P.gProbe) { press(wp, t, 0, 1, d); on = true; } }
    m.over = on ? y0 : low; }
  const nBody = pts.length;
  if (sup.length) for (const d of [-0.9, 0.9]) { const x = hip[0] + d, y = Math.max(yS, Math.min(...sup.map(f => f.y)), floorAlong(hip[0], yS, x, m.ign)); pts.push([x, y + 1.6], [x, y + 2.6]); } // 脚の高さでも壁に当たる。支える足より下に脚は無い（坂の下り始めで体が先へ出ると、腰の真下の床は足よりずっと低い）
  // 自機だけに当たる見えない壁（w.sides。game.js の sides が置く：画面の端・自機を押す壁・動ける範囲）：当たるのは自機の体だけ（弾・足・敵の機体は素通り）。無敵（試験用）でも止まる（無重力の無敵は地形をすり抜けるので、これが無いと地図の外へ飛び続ける。設計の見直し 86）
  //  壁は厚みの無い片側の面：n＝内側を向いた向き [nx, ny]（どちらかが 0）、at＝面の位置（その軸の m）、v＝面の速さ。
  //  地形でなく「体の中心がどこまで行けるか」の決まり（原作は位置を止めるだけ）なので、力でなく位置と速さで書く：立った体の端が面を深さ d 過ぎたら（sideGap）、機体の全体（脚も。胴だけを止めると、脚が流れて胴が回る）の外へ向かう速さを面の速さに止め、
  //  位置を内側へ d×kWall/cWall [m/s]（地形のばねと、速さを減らす力が釣り合う速さ）で戻す。戻す速さは体に残らない。深さは gProbe までで頭打ち（遠く外に置かれた体も、とばずに戻る）
  if (w.sides) for (const q of w.sides) { const d = -sideGap(m, q); if (d <= 0) continue;
    const [nx, ny] = q.n, u = q.v || [0, 0], out = (u[0] - m.vx) * nx + (u[1] - m.vy) * ny, go = Math.min(d, P.gProbe) * P.kWall / P.cWall * dt; if (out > 0) shiftV(w, out * nx, out * ny); carry(m, go * nx, go * ny); if (nx) m.wallN = nx; }
  // 脚の途中の点 wp が、段 r の横の面から入ったなら、その面の番号（FACES）。脚は床に着いた足から立ち上がるので、足のある側から段に入る。坂の斜めの面から入ったなら 0
  const legFace = (r, wp) => { const xf = sup.reduce((a, f) => Math.abs(f.x - wp[0]) < Math.abs(a - wp[0]) ? f.x : a, Infinity), k = wp[0] > xf ? 0 : 1; return (wp[0] - r[k]) * (r[k] - xf) >= 0 && bareSide(r, k, wp[1]) ? 2 + k : 0; };
  const inFace = m.inFace || []; m.inFace = [];   // 点ごとに、今めりこんでいる面（FACES の番号。離れている点は無し）
  for (const [i, wp] of pts.entries()) {
    const r = (slips(w) && gM === 0) ? null : solidAt(wp[0], wp[1]); if (!r) continue; // 無敵（試験用）：無重力では地形をすり抜ける
    // 一番近い面へ押し出す
    // 隣の四角とくっついている面は、地形の中の継ぎ目で、本当の面ではない。浅くめりこんだ点は、継ぎ目でなく本当の面へ押し出す（坂の小さな四角の継ぎ目が壁になって、胴が坂に引っかかり動けなくなっていた。試作 169）。
    //  本当の面が遠い（gProbe より深い）ときは、今の四角のいちばん近い辺へ（大きな段にめりこんだ足が、段の上まで持ち上げられないように）
    //  天井に下から入った点（under）だけは、深くなっても下の面へ、gProbe の深さの力で押し続ける：斜めの天井の継ぎ目へ押し上げると、ほかの点を押し下げる力と釣り合って宙に止まる
    const E = SEAM, was = inFace[i], tp = topOut(wp[0], wp[1]), [yB, rB] = botOut(wp[0], wp[1]), under = was === 1 && wp[1] - yB < tp - wp[1];   // 天井とつながった坂へ移った点は、もう天井に入った点ではない
    let up = tp - wp[1], dT = up * flatOf(groundRect(wp[0], tp + E)), down = wp[1] - yB, dB = down * flatUnder(rB), dL = bareSide(r, 0, wp[1]) ? wp[0] - r[0] : Infinity, dR = bareSide(r, 1, wp[1]) ? r[1] - wp[0] : Infinity;
    // 坂の四角は、斜めの上の面がいつも本当の面なので、深くてもそこへ、gProbe の深さの力で押す：坂の下の継ぎ目へ押すと、坂と壁の間で、頭が坂の中に残って起き上がれない
    const ramp = r[5] !== undefined && r[5] !== r[6] && tp - topOf(r, wp[0]) < E, deep = !under && Math.min(dT, dB, dL, dR) > P.gProbe, seam = deep && !ramp; if (deep && ramp) { up = P.gProbe; dT = 0; }
    if (seam) { up = topOf(r, wp[0]) - wp[1]; dT = up * flatOf(r); down = wp[1] - botOf(r, wp[0]); dB = down * flatUnder(r); dL = wp[0] - r[0]; dR = r[1] - wp[0]; }
    // どの面が近いかは、面に直角に測って比べる：縦に測ると、急な坂へ浅く入った点が深いとみなされ、坂の下の継ぎ目へ押しつけられて動けなくなる
    // 触れた時の面から出るまで、同じ面に押す：めりこんだまま動くうちに、近い面が横から上へ替わっても、点は横から入ったまま
    const depth = [dT, dB, dL, dR], side = under || was !== undefined && depth[was] <= P.gProbe ? was : (i >= nBody && legFace(r, wp)) || depth.indexOf(Math.min(...depth)), dm = [up, under ? Math.min(down, P.gProbe) : down, dL, dR][side], [nx, ny] = FACES[side]; m.inFace[i] = seam && side === 1 ? undefined : side;   // 継ぎ目の下の辺は、天井に触れた記録にしない
    press(wp, r, nx, ny, dm); if (ny !== 1) m.rub = true;
    if (i >= nBody) m.wallN = hip[0] > wp[0] ? 1 : -1;   // 脚の高さの点は、上がれない段（stepMax）より上にある。段の上の面へ押し出された時も、進む向きにとっては壁（試作 390）
  }
  // 空中の足は、重さのある点として動かす（質量 P.mFoot。胴体はそのぶん軽くなり、合計は P.M のまま）。
  // 足は、股関節から伸びた重さのない棒（伸ばしきった脚）の先に付いている。棒が足を引く力・股関節の力は、同じ大きさで逆向きに胴体にもかける。
  // 接地している足（歩き・ローラー）は今までどおりで、重さは胴体に含める。
  let nAir = 0; const aim = feet.map((f, i) => sup.length || m.jump ? m.lf * P.standX : landAim(m, i, ...fr.hip, gM));
  { const hipP = fr.hip, hvx = m.vx - m.om * (hipP[1] - m.y), hvy = m.vy + m.om * (hipP[0] - m.x), mf = P.mFoot;
    feet.forEach((f, i) => {
      if (f.phi === undefined) { f.phi = 0; f.om = 0; }
      if (f.st !== 'AIR' || sup.length) { f.mass = false; f.phi *= Math.max(0, 1 - dt * 12); f.om = 0; return; } // どちらかの足で立っているあいだ（歩きの踏み替えなど）は今までどおり
      if (!f.mass) { f.mass = true; f.px = f.x; f.py = f.y; f.pvx = hvx; f.pvy = hvy;
        const d0 = Math.hypot(f.px - hipP[0], f.py - hipP[1]);
        if (d0 > 1.15 * P.lAir || d0 < 0.3 * P.lAir) { f.px = hipP[0] + P.lAir * Math.sin(m.th); f.py = hipP[1] - P.lAir * Math.cos(m.th); f.L = P.lAir; } // 足の位置が決まっていない（置き直した直後など）：胴体の真下に伸ばして始める
        else f.L = Math.min(P.lAir, d0); }
      nAir++;
      f.L += clamp(P.lAir - f.L, -6 * dt, 6 * dt);                       // 離れた瞬間の長さから、伸ばしきった長さへ
      const dx = f.px - hipP[0], dy = f.py - hipP[1], len = Math.hypot(dx, dy) || 1e-6, ux = dx / len, uy = dy / len;
      const a = Math.atan2(dx, -dy), tx_ = Math.cos(a), ty_ = Math.sin(a); // a：棒の向き（真下が 0、前後に振れる）。(tx_, ty_) は a が増える向き
      const rvx = f.pvx - hvx, rvy = f.pvy - hvy, wl = (rvx * tx_ + rvy * ty_) / len, wr = wl - m.om;
      const Il = mf * len * len;
      if (len - f.L > P.footReset) { f.px = hipP[0] + ux * f.L; f.py = hipP[1] + uy * f.L; f.pvx = hvx; f.pvy = hvy; return; } // 胴体が急に移された（起き上がりなど）：足を付け直す
      // 脚は曲げ伸ばしの力を抜いているので、引っぱる向きにだけ効く（伸びきったら止まる）。縮む向きには膝が曲がるだけで、押し返さない
      let Fr = len > f.L ? -Math.min(mf * 600, Math.max(0, mf * 3600 * (len - f.L) + mf * 120 * (rvx * ux + rvy * uy))) : 0;
      if (magOn) Fr = -clamp(mf * 3600 * (len - f.L) + mf * 120 * (rvx * ux + rvy * uy), -mf * 600, mf * 600); // 磁石の靴で床を待つときは、脚を伸ばしたまま保つ（膝の力。反作用は胴体）
      let th_ = -Il * (i ? 0.7 : 0.5) * wr;                                 // 股関節のまさつ（左右で少し変えてあり、ばらばらに揺れる）
      // 地面が近づいたら（あと LAND_T 秒ほどで届く）脚を、着く所（landAim。ふつうは真下）へ構える。脚を動かす力なので、胴体も逆に回される
      const to = hipP[0] + aim[i], below = groundRect(to, hipP[1], m.ign);
      const gap = below ? hipP[1] - P.lAir - topOf(below, to) : Infinity;
      // 磁石の届く坂では、上昇中でも床との距離が縮む。接地判定と同じく床に対する速さで脚を構える。
      const vy = magN ? offTop(below, m.vx, m.vy) : m.vy;
      const crossing = Math.abs(m.vx) > P.vTrip && vy <= P.landV && hipP[1] - f.y <= P.lAir;
      const appr = vy < (magN ? 0.5 : 0) || crossing;
      const aStand = Math.asin(aim[i] / P.lAir);
      const near = (!off && appr && tilt < 0.9 && (gM > 0 || magOn)) ?   // 足を着けられる傾き（下の着く決まりと同じ 0.9 rad）の間だけ：倒れた機体が構えると、脚が関節の端を押し続け、その反動で胴が床を這う（設計の見直し 159）
        clamp(1.6 - gap / (LAND_T * Math.max(0, -vy) + P.nearPad), 0, 1) : 0;
      // 脚を立ち姿へ垂らす関節の力：足りない重さの分（gM が G0 なら 0）の強さで、足首を立ち姿の脚の向きへ回し、膝を伸ばす。反作用は下で胴体が受ける
      //  回す向きは、股関節と膝の範囲の中を通る側（legMid から測る）。近い方へ回すと、後ろ回りに腰の上まで畳まれた脚が、前の範囲の端につかえて戻らない
      if (!off) { const home = mf * P.legHome * Math.max(0, G0 - gM), lx = dx, ly = dy + P.ankle, w0 = Math.atan2(lx, -ly), mid = m.th + m.lf * legMid(P), b = mid + wrap(w0 - mid) - m.th - aStand, turn = -home * (Math.abs(b) < Math.PI / 2 ? Math.sin(b) : Math.sign(b)), out = home * Math.max(0, Math.cos(b));
        const hx = turn * Math.cos(w0) + out * Math.sin(w0), hy = turn * Math.sin(w0) - out * Math.cos(w0); Fr += hx * ux + hy * uy; th_ += len * (hx * tx_ + hy * ty_); }
      if (near > 0) th_ += Il * (-260 * near * (a - aStand) - 26 * near * wl);
      const Ft = th_ / len, Fx = Fr * ux + Ft * tx_, Fy = Fr * uy + Ft * ty_;
      // 足先の接触力。すり抜け足場と腰より高い床には足を掛けない。
      let gx = 0, gy = 0;
      if ((gM > 0 || magOn) && hipP[1] > f.py + 0.3 * f.L) {
        const floor = groundRect(f.px, f.py + P.gProbe, m.ign);
        const y = floor ? topOf(floor, f.px) : -Infinity;
        if (f.py < y && !thinAt(f.px, y)) {
          // 段を横切ると、急に足が床に埋まる。上昇中に着地の構えを取っている時は、
          // 床が足を押し戻す目標速度を着地できる速さまでに抑える。
          const damping = 90, spring = 2000 * (y - f.py);
          const push = near > 0 && m.vy >= 0 ? Math.min(spring, damping * P.landV) : spring;
          gy = Math.max(0, mf * (push - damping * offTop(floor, f.pvx, f.pvy)));
          if (tilt > 0.9) gx = -clamp((f.pvx - rectV(floor)[0]) * mf * 20, -0.8 * gy, 0.8 * gy);
        }
      }
      if (magN) { const dd = magGap(m, f.px, f.py); if (dd < P.dMag) gy -= 0.5 * P.M * w.aMag * clamp(1 - dd / P.dMag, 0, 1); } // 磁石が足を床へ引く（反作用は床）
      if (air?.k) { gx += mf * air.k * (air.vx - f.pvx); gy += mf * air.k * (air.vy - f.pvy); }
      f.pvx += (Fx + gx) / mf * dt; f.pvy += (Fy + gy - mf * gM) / mf * dt; f.px += f.pvx * dt; f.py += f.pvy * dt;
      fx -= Fx; fy -= Fy; tq += -((hipP[0] - m.x) * Fy - (hipP[1] - m.y) * Fx) - th_;  // 胴体への反作用：股関節の位置に逆向きの力、股関節の力は逆向きの回す力
      f.phi = clamp(a, -2.6, 2.6); f.om = wl;
    });
    fy += nAir * mf * gM; }                                                  // 空中の足のぶんの重さは、足の側で引いている
  const Mb = P.M - nAir * P.mFoot;
  if (air?.k) { fx += Mb * air.k * (air.vx - m.vx); fy += Mb * air.k * (air.vy - m.vy); }
  // ── 積分 ──
  [m.vx, m.vy, m.om] = touch ? dampV(Dv, [Mb, Mb, P.I], [m.vx + fx / Mb * dt, m.vy + fy / Mb * dt, m.om + tq / P.I * dt], dt) : [m.vx + fx / Mb * dt, m.vy + fy / Mb * dt, m.om + tq / P.I * dt];
  m.x += m.vx * dt; m.y += m.vy * dt; m.th += m.om * dt;
  // 力を抜いて振れる足の、関節の範囲の端は、固い当たりにする：胴体と足を動かしたあと、超えていれば、届くいちばん近い所（legReach）へ戻す。止める力積は戻す向きにかけ、足と胴体に同じ大きさで逆向き（足の先の点で。全体の運動量と回る勢いは変わらない。設計の見直し 60・120）
  //  位置は足だけを戻す（胴体も動かす形は、転倒が増えたのでやめた。設計の見直し 158）
  if (nAir) for (const f of feet) if (f.mass) { const mf = P.mFoot, q = legReach(P, m.lf, frame(m).hip, m.th * m.lf, f.px, f.py + P.ankle), ex = q.ax - f.px, ey = q.ay - P.ankle - f.py, e = Math.hypot(ex, ey);
    if (!q.out || e < 1e-6) continue; const nx = ex / e, ny = ey / e; f.px += ex; f.py += ey;
    const rx = f.px - m.x, ry = f.py - m.y, vn = (f.pvx - m.vx + m.om * ry) * nx + (f.pvy - m.vy - m.om * rx) * ny;   // vn：足の先の点での、胴体に対する足の速さ（範囲の内へ向く向きが ＋）
    if (vn < 0) { const rn = rx * ny - ry * nx, J = -vn / (1 / mf + 1 / Mb + rn * rn / P.I); f.pvx += J / mf * nx; f.pvy += J / mf * ny; m.vx -= J / Mb * nx; m.vy -= J / Mb * ny; m.om -= J * rn / P.I; } }

  m.fallen = gM > 0 && !w.fly && (!!touch || !!m.getup) && lies(m);   // 倒れて、体が地形に触れている。操縦者は起きるまで何もしない（stepSuit）。宙で傾いただけの機体は、噴射で立て直せるので含めない
  // 起き上がりを始める時（足で支えられず、体が地形に乗っている時）：
  //  体の端の速さが、手足で体を押し上げる速さ upV より遅くなったら。坂をゆっくりずり落ちている間も、手足は床をつかめる。胴が立ったまま床に座りこんだ時（seat）も、足を下に入れられないので同じ（設計の見直し 120）
  //  足が着いていても、胴の角を段にもたれさせて傾いたまま止まった時は、足を引いて同じように起きる：もたれた角が重さを支えるので、足の力だけでは真っすぐに戻れない
  const edgeV = Math.hypot(m.vx, m.vy) + Math.abs(m.om) * P.box[3], slump = seat && sup.length && !m.jump && tilt > P.upTilt && edgeV < P.upStill;
  if (!off && gM > 0 && !w.fly && !m.getup && (slump || (tilt > 0.9 ? touch : seat) && !sup.length && edgeV < P.upV)) {
    m.downT += dt;
    if (m.downT > P.tDown) { m.downT = 0; m.getup = 1; for (const f of feet) f.st = 'AIR'; m.ev.push('getup'); }
  } else if (m.getup && edgeV < P.upStill) {
    // 天井などにつかえて、押しても体が動かない：手足の力を抜く。体は重さで滑り、操縦者は噴射で抜け出せる
    m.downT += dt;
    if (m.downT > 2 * P.tDown) { m.downT = 0; m.getup = 0; }
  } else m.downT = 0;
  // ── 足の運び ──
  fr = frame(m);
  const hp = fr.hip;
  const reachAt = (x, y) => Math.hypot(hp[0] - x, hp[1] - y - P.ankle) <= P.legMax, reach = f => reachAt(f.x, f.y);
  const stepMax = P.stepMax; // 一歩で上がれる段差
  if (m.jump) {
    m.jumpT += dt;
    const vEnd = m.vy + (P.fJump * G0 - gM) * dt / 2;   // 刻み半分先の速さ：終える拍が、ねらった勢いにいちばん近い刻みになる（前だけ・後だけにずれない）
    if ((!m.jPrep && (!sup.length || hp[1] - (D.ys || 0) >= P.hLift || (m.vy > 0 && vEnd * vEnd + 2 * gM * (hp[1] - (D.ys || 0) - P.hStand) >= m.jE))) || m.jumpT > (m.jPrep ? sinkT : 0) + 0.7) { m.jump = false; for (const f of feet) { f.st = 'AIR'; f.phi = 0; f.om = -m.vx * 0.12; } m.ev.push('liftoff'); }   // 蹴り終えたら、運んでいる途中の足も一緒に宙へ離れる（床に置く先がもう無い。設計の見直し 64）
  }
  // 蹴り出し：加速したいときは足を後ろへ引いて置き、止まりたいときは前へ出して置く。
  // 地面を押せるのは足裏の中だけなので、重心より後ろに支えがないと強く蹴れない（前へ出せば強く踏ん張れる）
  //  足を置く所 at（股関節から）：膝の曲がる側へ踏み出す時は歩幅のまま、逆の側へは、着いている間に床を押せる所がいちばん先になる所（上の stepAt。設計の見直し 159）
  const hNow = sup.length ? Math.max(hp[1] - D.ys, P.hCrouch) : clamp(hp[1] - gnd(hp[0], hp[1]), P.hCrouch, P.hStand);   // 立っている間は今の本当の高さ：低く見積もると、一歩の先が脚の届かない所になる
  const span = (h, s = 0) => { const H = h - P.ankle; return P.rollReach * Math.max(0.1, (Math.sqrt(Math.max(0, P.legMax * P.legMax * (1 + s * s) - H * H)) - s * H) / (1 + s * s)); };   // 腰の高さ h から、足の裏を着けて届く長さ。s：その側へ 1 m 進むと床が下がる m
  // lead：足を置く所（腰から）。撃っている間は、反動を受けて釣り合う分だけ、反動の向きへずらす。跳ぶ溜めの間は、蹴る力の線が重心を通る所：横へ蹴る強さの分だけ、進む向きの後ろ（設計の見直し 164）
  //  重心は蹴る間に平均 T·(vx/3 ＋ v/6) 進み、高さは沈んだ所から伸びきるまでの半ば：そこを、力の線（横と縦の比 (v − vx)/T ÷ fJump·G0）が通る。蹴り始めから終わりまでの 5 点で、足が床を押せる範囲の中で。at は腰から測るので、体が傾いている分（重心と腰の横のずれ）も足す
  // readyJump は待機中の跳躍方向。腰を落とした状態から蹴るので沈む速さは 0。
  const ready = !m.jump && !rolling && inp.readyJump;
  const leadJ = () => {
    const d = ready ? P.jPrep : inp.jump ? P.jDeep : P.jPrep + m.jD;
    const T = kickT(P, gM, ready ? 0 : -Math.sqrt(2 * gM * d), legV(P, d)), v = (ready || inp.mx) * P.vWalk, h0 = Math.max(P.hMin, P.hStand - d);
    let at = m.x - hp[0] + T * (m.vx / 3 + v / 6) - ((h0 + P.hLift) / 2 - P.hip[1]) * clamp((v - m.vx) / T / (P.fJump * G0), -P.mu[0], P.mu[0]);
    for (const q of [0, 0.25, 0.5, 0.75, 1]) { const go = T * q * (m.vx + (v - m.vx) * q / 2), h = h0 + (P.hLift - h0) * q * q; at = clamp(at, go - footFar(P, h, -m.lf), go + footFar(P, h, m.lf)); }
    return at; };
  const squat = ready || m.jump && m.jPrep && !rolling, lead = clamp(squat ? leadJ() : m.vx * P.tSwing * 0.5 + P.kCap * (m.vx - vdes) - m.aRc * hNow / Math.max(gM, 1), -P.leadMax, P.leadMax);
  const slope = slopeOf(groundRect(hp[0] + lead, hp[1], m.ign)), kn = -P.knee * m.lf, at = squat ? lead + m.lf * P.standX : kn * lead > 0 ? kn * stepAt(P, hNow, slope * m.lf, kn * lead, -kn * m.vx * P.tSwing, Math.max(0, kn * ((sup.length ? D.pReq : m.x) - hp[0]))) : lead;
  const dirJ = ready || squat && inp.mx !== 0, stray = dirJ ? P.landTol : P.stepThr;   // stray：足がねらいからこれより離れていたら、置き直す（横へ跳ぶ溜めの間は、ねらいどおりに置く）
  // spot：足 i が今から rem 秒後にあってほしい所（腰から）。溜めの間は、蹴り始めに at に来る所：それまで（沈みきるか、もう片方の足が着くまで left 秒）体が進む分だけ前
  const near0 = ready ? 0 : Math.max(0, sinkT - m.jumpT), left = q => q.st === 'SW' ? (1 - q.t) * P.tSwing : q.st === 'ST' && Math.abs(q.x - hp[0] - at - m.vx * near0) > stray ? P.tSwing : 0;
  const spot = (i, rem) => {
    if (!squat) return at;
    if (ready && i === 1) return m.lf * P.standX;   // 軸足は腰の下に残す。両足を引くと待機中に動き出す。
    const other = feet[1 - i], wait = Math.max(0, near0 - rem, left(other) - (other.st === 'SW' ? rem : 0));
    return clamp(at + m.vx * wait, -span(hNow, slope), span(hNow, -slope));
  };
  // 機体が、足もとの床の面から離れていく速さ（床の面に直角でなく縦で測る。坂は床の傾き、動く床は床の速さを引く）。これが landV より速い間は、足が床に触れても着地にしない：
  //  力を抜いて伸びた脚が床をかすめるだけで、体を支えない（設計の見直し 64）
  const leaving = (f, y) => offTop(groundRect(f.x, y + 0.05, m.ign), m.vx, m.vy);
  const release = f => { f.st = 'SW'; f.t = 0; f.x0 = f.x; f.y0 = f.y; };
  const push = inp.mx * m.vx > 0;
  // 着く足：床へ寄る速さを片脚では受けきれない時は、足を運ぶ余裕が無いので、両足の車輪で受ける（車輪では留まれない急な坂を除く）
  const land = (x, y) => { const r = groundRect(x, y + 0.05, m.ign), v = Math.max(0, -leaving({ x }, y)) * flatOf(r); return v * v > legStop(P, gM, P.fLeg1) * flatOf(r) && wheelUp(P, gM, Math.abs(slopeOf(r))) ? 'RL' : landOn(P, alongTop(r, m.vx, m.vy), push); };
  // ダッシュの操作で車輪を使うか：車輪では上れない急な上り坂と、上がれない段の手前で当たってよい速さまで落ちた時は、足で歩く（勢いのある間は landOn の決まりで車輪のまま）。段の前で車輪のまま押すと、前へ傾いて段に当たっては弾かれ、跳ぶ時も床を蹴れない
  const wheels = f => inp.dash && !(D.wall && Math.abs(m.vx) < 1.2 * P.vTrip) && wheelUp(P, gM, sgn(inp.mx) * slopeOf(groundRect(f.x, f.y + 0.05, m.ign)));
  const hipUp = hp[1] - gnd(hp[0], m.y);
  if (m.getup && tilt < P.upTilt && hipUp > P.lAir && !standable(P, m.grab)) m.getup = 0;   // 体がほぼ立って、手足のつかむ床（m.grab）が滑る急な坂で、伸ばした脚も床に届かない：もう床を押せないので、起き上がりを終え、ふだんどおりに着地する
  if (m.getup && tilt < P.upTilt && hipUp > P.hCrouch) for (const f of feet) if (f.st === 'AIR' && Math.abs((f.mass ? f.px : hp[0] + P.lAir * Math.sin(f.phi || 0)) - f.x) < P.landTol) release(f);   // 起き上がり：体がほぼ立って、腰がしゃがんだ高さまで上がり、宙の足が体に追いついたら（着地と同じ landTol。段の横に残った足から踏み出すと、段に阻まれて同じ所へ下ろし続ける）、歩く時と同じ足の運びで、足を体の下へ置く。着いたら（下の onLeg）、立つ脚に代わる
  feet.forEach((f, i) => {
    if (f.st === 'ST') {
      if (!reach(f) && legPose(m, f).far) { release(f); } // かかとを上げても脚が届かない → 足が離れる
      else if (gnd(f.x, f.y + P.gProbe) < f.y - P.floorGone) f.st = 'AIR';   // 足の下の床が無くなった（壊れた足場など。車輪の「足場が切れた」と同じ決まり。試作 216）
    } else if (f.st === 'RL') {
      // 車輪の位置：必要な圧力中心 cop（加速するほど重心の後ろ、坂に押し返されるほど前）を前後の車輪で挟む。脚の届く範囲に収める
      const h = hp[1] - f.y, side = i ? 1 : -1;
      let rH = span(h);
      // 下りで腰の真下より高い所にある足首が曲がり切る時は、足裏全体が着くなら脚を伸ばす。
      if (side * m.acmd < 0 && f.y > D.ys && h < P.hRoll) {
        const slope = slopeOf(groundRect(f.x, f.y + 0.05, m.ign));
        const flat = r => stands(P, h + (f.x - hp[0]) * slope, m.lf * slope, m.lf * side * r, true) === 1;
        const farther = rH / P.rollReach;
        if (!flat(rH) && flat(farther)) rH = farther;
      }
      const xc = clamp(m.x - hp[0] + P.rollShift * D.cop, -rH + P.rollHalf, rH - P.rollHalf);
      const tx = hp[0] + clamp(xc + side * P.rollHalf, -rH, rH);
      const nx_ = f.x + m.vx * dt + clamp(tx - f.x, -P.rollFootV * dt, P.rollFootV * dt), g = gnd(nx_, f.y + P.gProbe);
      if (g < f.y - P.floorGone) { f.x = nx_; f.st = 'AIR'; }       // 足場が切れた
      else { f.x = nx_; f.y = g; }
      if (f.st === 'RL' && !reach(f)) f.st = 'AIR';
    } else if (f.st === 'SW') {
      const rem = (1 - f.t) * P.tSwing; // 着地までの残り時間
      f.t = rem <= dt ? 1 : f.t + (1 - f.t) * dt / rem;
      let xt = hp[0] + clamp(m.vx * rem + spot(i, rem), -Math.min(P.stepReach, span(hNow, slope)), Math.min(P.stepReach, span(hNow, -slope)));   // 一歩の先は、足もとの坂で脚の届く長さまで
      const k = f.t * f.t * (3 - 2 * f.t);
      // 着地で腰が沈んでも、踏み出した床から一段で届く高さまでは足場を探す。腰より上には置かない。
      const top = Math.max(hp[1] - P.footUp, Math.min(hp[1], f.y0 + stepMax));
      // 真下の床に脚が届かず、進む先の上り坂の面なら届く時は、そこへ足を運ぶ（胴の角が坂に乗って、腰が高くなった時）
      if (inp.mx) for (let u = 0, d = sgn(inp.mx); u <= P.stepReach; u += P.stepReach / 8) { const h = gnd(xt + d * u, top); if (Math.hypot(xt + d * u - hp[0], hp[1] - h) > P.lAir) continue; xt += d * u; break; }
      // 進みたい向きと違う側へ体を支えに出す足は、立っていられない急な下り坂へは下ろさず、その手前の縁に置く
      const go = Math.sign(xt - f.x0), down = groundRect(xt, top, m.ign);
      if (go && go !== sgn(inp.mx) && go * slopeOf(down) < 0 && !standable(P, down)) { const edge = down[go > 0 ? 0 : 1]; if ((edge - f.x0) * go > 0) xt = edge - go * SEAM; }
      // 立ち止まっている時、脚の届かない深い床へは下ろさず、支えている足の側の縁に置く
      if (!inp.mx && sup.length && down && hp[1] - topOf(down, xt) > P.lAir) { const k = sgn(sup[0].x - xt); xt = down[k > 0 ? 1 : 0] + k * SEAM; }
      // 一歩の先が地形の中（面が、足場を探す高さ top より上）なら、中に埋まった下の床へは下ろさず、面が top より低い所まで手前に置く
      const wall = go && solidAt(xt, top);
      if (wall) { const k = go > 0 ? 0 : 1, h = topOf(wall, wall[k]), at = wall[k] + (h < top ? (top - h) / slopeOf(wall) : 0) - go * SEAM; xt = (at - f.x0) * go > 0 ? at : f.x0; }
      let gT = Math.max(gnd(xt, top), hp[1] - P.lAir - 1), xT = xt;   // 足場が無いか、脚の届かない下にある時は、届かない深さで止める（着けずに宙へ離れる）
      if (gT > f.y0 + stepMax && blockedAhead(m, f.x0, Math.sign(xt - f.x0), Math.abs(xt - f.x0), f.y0)) { if (sup.length) m.wallN = -Math.sign(xt - f.x0); xT = f.x0; gT = f.y0; }         // 段差が高すぎる → その場に下ろす。足だけが当たる段も、進めない壁として同じ印に出す（試作 390）
      f.x = f.x0 + (xT - f.x0) * k; f.y = f.y0 + (gT - f.y0) * k + P.swingLift * Math.sin(Math.PI * clamp(f.t, 0, 1));
      if (f.t >= 1) { f.x = xT; f.y = gT; if (reach(f)) { f.st = 'ST'; m.steps++; m.ev.push('step'); } else f.st = 'AIR'; }
    } else { // AIR：股関節の下に足を構え、地面に届いたら接地
      const yPrev = f.y;
      const ph = f.phi || 0;
      const tx = f.mass ? f.px : hp[0] + P.lAir * Math.sin(ph); // 接地していないときの足の位置：重さのある点として動かした結果
      const ty = f.mass ? f.py : hp[1] - P.lAir * Math.cos(ph);
      const gone = tx - f.x, near = clamp(gone, -P.airFootV * dt, P.airFootV * dt);   // 体から見た足の離れと、この刻みで詰める分。残りが landTol より小さければ着ける（体の横の速さにはよらない）
      f.x += m.vx * dt + near;
      let gA = gnd(f.x, Math.max(hp[1] - P.footUp, yPrev)); if (gA > hp[1] && !reachAt(f.x, gA)) gA = gnd(f.x, hp[1] - P.footUp);   // 腰より上の床は、脚の届く間だけ（検証 431.3）
       // 見る床は、腰より下の床と、足が今まで上にいた床
      f.y = (gM > 0 || magN) ? Math.max(gA, ty) : ty;
      if (!off && !m.getup && (gM > 0 || magN) && ty <= gA && leaving(f, gA) <= P.landV && Math.abs(gone - near) < P.landTol && Math.abs(ph - Math.asin(aim[i] / P.lAir)) < 0.25 && (!m.jump || m.jPrep) && tilt < 0.9 && !solidAt(f.x, gA + 0.05)) {   // 溜めの間は、浮いた足もまた着ける（蹴るには床が要る。設計の見直し 64）。床の真上が段の中なら、そこには着けない（胴が段の角に乗った時に下の床へ着くと、段の中の脚を押し出す力で跳ね飛ぶ）
        f.y = gA; f.st = wheels(f) ? 'RL' : land(f.x, gA); m.landed = true; m.ev.push(['land', -m.vy]);
      }
    }
  });
  if (m.getup && feet.some(onLeg)) m.getup = 0;
  if (!m.jump && tilt < P.upTilt && (inp.mx ? touch && inp.mx * m.vx < P.vTrip : Math.hypot(m.vx, m.vy) < P.upStill) && feet.some(f => f.st === 'ST')) for (const f of feet) if (f.st === 'AIR') release(f);   // 片足で立って止まっているか、進もうとして体が地形につかえている：宙の足は、真下に届く床が無いので、置ける所へ運ぶ
  const allST = feet.every(f => f.st === 'ST'), allRL = rolls(m), down = feet.filter(onLeg), along = f => alongTop(groundRect(f.x, f.y + 0.05, m.ign), m.vx, m.vy);
  if (allST && feet.every(wheels) || !allRL && !m.jump && feet.every(f => f.st === 'RL' || f.st === 'ST' && landOn(P, along(f), push) === 'RL')) { for (const f of feet) f.st = 'RL'; }
  else if (down.some(f => f.st === 'RL') && !D.both && down.every(f => f.st === 'ST' || !wheels(f) && Math.abs(along(f)) < (push ? 1.08 : 0.95) * footV(P, push)) && Math.abs(wrap(m.th)) < 0.3) { for (const f of down) f.st = 'ST'; }   // 片足だけ床にある時も、着く拍がずれて片足だけ車輪の時も、床にある足で決める
  else if (allST && (!m.jump || (m.jPrep && !m.jLow))) {
    // 進みたい向きへの勢いで届く所 xi（倒立振り子：腰の高さ h から √(h／重さ) 秒ぶん）でも、支えの範囲（D.lo〜D.hi）がまだ前にある間は、床に押し戻されるだけで進めない：離れが小さくても足を運ぶ（設計の見直し 139）
    const dir = sgn(inp.mx), xi = m.x + m.vx * Math.sqrt(Math.max(0, hp[1] - Math.min(feet[0].y, feet[1].y)) / Math.max(gM, 1));
    const stuck = dir && D.Fy > 0 && !m.jump && Math.min((D.lo - xi) * dir, (D.hi - xi) * dir) > 0;
    let worst = -1, we = stuck ? 0 : stray;
    feet.forEach((f, i) => { const e = Math.abs(f.x - (hp[0] + spot(i, 0))); if (e > we) { we = e; worst = i; } });
    if (worst >= 0) release(feet[worst], worst);
  }

  stepShots(w, fr, dt);
}

// 地上の敵メカ。数値は原作のプログラムから。
//  walker（種類 1A）：盾を構え、自機から離れる向きへ歩く（最高 0.375 px/フレーム）。256 フレームごとに跳ぶ
//  suit（種類 10）：自機の近く（前後 ±4.8 m のどこか）へ歩いて寄る（最高 0.5 px/フレーム）。64 フレームごとに向かう先を決め直す
// 人型の敵メカ：自機と同じ物理（脚で立ち、歩き、跳ぶ）。考える処理が「左右とジャンプ」の入力を作る（原作と同じ作り）
// ヴァルケンの敵の銃（武器 $84:9FD5・9FD8 とその仲間。解析 21・40・41・55、検証 12・16・17・98・157.3・438・439）
// レイノス2 のねらう向き（角度。$060045C8：|縦 × 256 ÷ 横| を表 $06004744＝256·tan(4k/1024 周) と比べ、初めて大きくなる k の 1 つ前）：256 方向に、象限の中で横の軸の側へ切り捨てる（検証 195）。dx・dy は同じ座標の差
const aimDir = (dx, dy) => { const st = 2 * Math.PI / 256;
  const q = Math.floor(Math.atan2(Math.abs(dy), Math.abs(dx)) / st + 1e-9) * st; return Math.atan2(Math.sign(dy) * Math.sin(q), (dx < 0 ? -1 : 1) * Math.cos(q)); };
// 間合いの表の数え方（$84:A163・$84:A173。検証 98 章）：表 L ＝ { t: 待つ f の並び, loop: 終わりのあと戻る番号 }。1 f に 1 回呼び、値を順に待つたびに true（撃つ）
const tlist = (e, L) => { if (e.tlI === undefined) { e.tlI = 0; e.tlC = L.t[0]; } if (--e.tlC > 0) return false; e.tlI = e.tlI + 1 < L.t.length ? e.tlI + 1 : L.loop; e.tlC = L.t[e.tlI]; return true; };
// 間合いの表（バンク 83 の番地。検証 438.1）
const VBEAT = { '9293': { t: [5, 112, 12, 12], loop: 1 }, BC0F: { t: [5, 160, 12], loop: 1 }, C38D: { t: [16, 120, 12], loop: 1 }, A931: { t: [5, 112, 12], loop: 1 }, C78A: { t: [80, 12, 12, 12, 12, 32], loop: 0 } };
// 銃の表：1 行が原作の「組」1 つ（バンク 83 の番地。組の ＋26〜＋30。検証 439.2・439.3。プ＋実）
//  beat：間合いの表（無い行は、撃つ f を操縦の側が決める）。at：銃口［前, 上］（原作の物の位置から px。機体の位置は足もとの 24 px 上：検証 352）。atR：右を向いた時だけ違う「前」。dmg：弾の傷
//  keep：撃つ前に向きを直さない（向いている側に自機がいる時だけ撃つ。$84:9FD8 は $84:9FD5 の「向きを直す」を飛ばした入口）。se：撃つ音（既定は 0b）
//  art：弾の絵（原作の組の欄 ＋2E の語。表は romtools/valken_shots.py）。無い行は、どの場面にもある弾（語 $216C）
const VARM = {
  '93D1': { beat: VBEAT['9293'], at: [8, 10], dmg: 10, keep: 1 },   // 種類 10
  A093: { beat: VBEAT['9293'], at: [12, 3], foot: 16, dmg: 6 },   // 種類 36
  A0C5: { beat: VBEAT['9293'], at: [12, 3], foot: 16, dmg: 8 },   // 種類 12
  C342: { beat: VBEAT.C38D, at: [12, 3], foot: 16, dmg: 18, art: 'v12' },   // 種類 66
  C3B2: { beat: VBEAT['9293'], at: [12, 3], dmg: 18, art: 'v12' },   // 種類 68
  C1E9: { beat: VBEAT['9293'], at: [8, 16], dmg: 18, art: 'v12' },   // 種類 6C
  C288: { beat: VBEAT.C38D, at: [32, 10], dmg: 18, art: 'v12' },   // 種類 64
  BBB9: { beat: VBEAT.BC0F, at: [28, 0], dmg: 8, art: 'v5' },   // 場面 5 の 3 機・場面 6 の一騎打ち
  A8FF: { beat: VBEAT.A931, at: [28, 0], dmg: 8, keep: 1 },   // 種類 3E（ステージ3 の敵機）
  ABEF: { at: [8, 0], dmg: 2, art: 'v3' }, AC1F: { at: [8, 0], dmg: 2, art: 'v3' }, C300: { at: [8, 0], dmg: 18, art: 'v12s' },   // 歩兵：4A の副番号 0・2、62
  AC9A: { at: [0, 8], foot: 16, dmg: 8, art: 'v3' },   // 種類 52（$84:B87B。検証 442.3）。撃つ f は操縦者の段が決める
  F4C6: { beat: { t: [63, 64], loop: 1 }, at: [16, -8], dmg: 6, art: 'v16', se: '37', lit: 'v16muz' },   // 種類 78。銃口の光は、この種類だけの絵（コマの表 $83:F49E・F4A6）
  // ねらわずに撃つ物（撃てる向きも見ない）。ここから引くのは銃口と間合いだけで、弾は種類ごと
  A2AD: { at: [12, 8] }, A21B: { at: [24, 20], atR: 0 }, C736: { beat: VBEAT.C78A, at: [48, 13], art: 'v14' },   // 種類 32・38、場面 14 の相手
};
//  撃てる向き（$84:A190 → $82:E8AA）：横・縦の差が r px 未満で、角度が横から 9 段のうち 0〜4 段（表 $83:9610）＝ |dy|×256÷|dx|（切り捨て）が k（50.5°）未満
const VAIM = { r: 256, k: 0x137 };
function vAim(dx, dy) { const ax = Math.abs(dx) / PXM, ay = Math.abs(dy) / PXM; return ax < VAIM.r && ay < VAIM.r && ay * 256 < VAIM.k * ax; }   // dx・dy：自機 − 自分（m）。切り捨てた商が k 未満 ⇔ ay×256 ＜ k×ax（横の差 0 は撃たない）
//  ねらう相手（markOf）への差（m）：機体は胴の中心から、ほかの物はその位置から、自機の胴の中心へ
const vTo = (w, e) => { const q = markOf(w, e), b = e.w ? e.w.m : e; return [q.x - b.x, q.y - b.y]; };
//  銃口の所（m）
const vFoot = R => R.foot || 24;   // 物の中心の、足もとからの高さ（px。物の ＋10。実）
const vMuz = (e, R, side) => [e.x + side * (side > 0 && R.atR !== undefined ? R.atR : R.at[0]) * PXM, e.y + (R.at[1] + (e.w && !e.cen ? vFoot(R) : 0)) * PXM];
//  撃てるか：撃てる向きに自機がいれば [横の差, 縦の差, 側]、いなければ null
const vSight = (w, e, R) => { const [dx, dy] = vTo(w, e), side = dx > 0 ? 1 : -1; return vAim(dx, dy) && !(R.keep && side !== (e.vFace || e.face || -1)) ? [dx, dy, side] : null; };
//  (x, y) から、差 (dx, dy) の向き（32 方向）へ v px／f の弾を 1 発
const vShot = (w, x, y, dx, dy, v, dmg, o) => { const a = a256(dir32(dx, dy)); return foeShot(w, x, y, Math.cos(a) * v, Math.sin(a) * v, dmg, { se: '0b', ...o }); };
//  撃つ係：撃てる向きなら、銃口から 2.5 px／f の弾を 1 発。向きは位置どうしの差で決め、弾は銃口からその向きに平行に出る（$84:A120。検証 157.3）
//  行の欄 lit：銃口の光の絵（作品のふだんの光でない物だけ。右向きに描き、左へ撃つ時は返す）
const vFire = (w, e, R) => { const q = vSight(w, e, R); return q && vShot(w, ...vMuz(e, R, q[2]), q[0], q[1], 2.5, R.dmg, { by: e, art: R.art, ...(R.se && { se: R.se }), ...(R.lit && { lit: R.lit, mir: [q[0] < 0, 0] }) }); };
//  間合いを 1 f 進め、撃つ f なら撃つ。ok が偽の間は、数えるだけで撃たない
const vArm = (w, e, R, ok = true) => tlist(e, R.beat) && ok ? vFire(w, e, R) : null;
// 種類の表の既定の操縦者
const VLAND = { drop: 2 * PXM, hold: 32 };   // ヴァルケンの敵の機体（$82:9EFE。速さのしきい値は無い）。2 px は、歩きで両足が一瞬浮くのを着地と数えないため【案】
// 数え：着地してからの f（着地で 0 に戻り、宙でも進む。出た時は 0 から。原作の機体の ＋12、着地の処理 $82:A326。検証 366.1・367。プ＋実）。跳ぶ・向きを選ぶ・突進の拍子は、どの機体もこの 1 つを見る
// 地上で、進む向き d（±1）の壁か、上がれない段に止められているか。レイノスの機体はこれで跳ぶ（検証 368。原作 $CF98）
const walled = (m, d) => !!d && m.wallN === -Math.sign(d) && !inAir(m);
const landF = en => Math.floor(en.tLand * 60 + 1e-6);
const VJUMP = { every: 256, press: 15, turn: 64 };   // 跳ぶ拍子と、跳ぶを押す長さ（原作は 1 f。試作の脚は踏みこんで蹴るので、足が床に着いている f に届くよう 1/4 秒押す【案】）、向きを選び直す拍子（f）
const jumpBeat = en => { const n = landF(en); return n >= VJUMP.every && n % VJUMP.every < VJUMP.press; };
// 歩いて来る機体（$82:A3D8。種類 10・32・52・耐久の減った 12。検証 367.1）：向いている側へ歩きつづける。数えが 256 の倍数なら跳ぶ。ほかの 64 の倍数で、向きを「自機の横 ＋ 物ごとのずれ off（px。vOff）」の側へ選び直す。en.wd：歩く向き
//  同じ処理を使う所はみなこれを呼ぶ
//  turnTo：向きを選ぶ決まり（$82:A3F1）。x は選ぶ物の横
const turnTo = (w, en, x) => markOf(w, en).x + (en.off || 0) * PXM < x ? -1 : 1;
function suitPilot(w, en, em) { const jump = jumpBeat(en), k = Math.floor(landF(en) / VJUMP.turn);
  if (!en.wd || (!jump && k !== en.wk)) en.wd = turnTo(w, en, haltX(em)); en.wk = k;
  return { mx: en.wd, jump }; }
//  chasePilot：同じ処理でも、銃の処理が毎 f 自機の方へ向き直す組（$84:A104 を呼ぶ $84:9FD5・A022。種類 32・12）は、いつも自機の方へ歩く。自機に重なると左右が 1 f ごとに入れかわり、その場に立つ
function chasePilot(w, en, em) { return { mx: Math.sign(markOf(w, en).x - haltX(em)), jump: jumpBeat(en) }; }
chasePilot.sleeps = true; chasePilot.land = VLAND;
suitPilot.sleeps = true; suitPilot.land = VLAND;
//  ずれ off：＋28 は配置表の番号 × 2（実：種類 10 の 0x9E ＝ 79 番、52 の 0x10 ＝ 8 番、1A の 0xA2 ＝ 81 番）。命令の列 ((＋28 × 16) & 63) − 33 から、偶数番は −33、奇数番は −1（試作 389）
const vOff = i => i % 2 ? -1 : -33;
// 盾持ち（種類 1A。$82:A420）：自機から離れる向きへ歩き、数えが 256 の倍数なら跳ぶ。盾はいつも自機の側。着地の段は種類 10 と同じ（組 $83:94F2 の 2 つ目が $9EFE。プ）
function walkerPilot(w, en, em) { return { mx: markOf(w, en).x - em.x > 0 ? -1 : 1, jump: jumpBeat(en) }; }
walkerPilot.sleeps = true; walkerPilot.land = VLAND;
function stepItemBox(w, en) { if (!en.init) { en.init = 1; const g0 = groundAt(en.x, en.y + 1); if (g0 > -1e8) en.y = g0; } }   // アイテムの箱：地面に置かれて動かない
// ヴァルケンの砲（砲台 0A と円盤 18 が共に使う。原作 $84:9F35）：角は原作の数え方（0＝上、時計回り、256 で 1 周）。
//  a256：試作の角（0＝右、反時計回り、rad）へ。arcIn：角を、時計回りに l から r までの範囲へ収める（外なら近い方の端）
const a256 = a => Math.PI / 2 - a * Math.PI / 128;
//  dir32（$82:E8AA）：差 (dx, dy)（y は上が正）の向きを 32 方向で返す。ヴァルケンのねらう向きはどれもこれ。|縦| × 256 ÷ |横| を区切り CUT32 と比べて、横の軸から数えた段を決める。
//   区切りは段と段のまん中の角だが、7 つ目だけ 79 度（まん中なら 73 度）で、横から 73〜79 度の差は 1 段横寄りになる（原作の値のまま。検証 590.1。プ＋実）
const CUT32 = [0x19, 0x4D, 0x88, 0xD2, 0x137, 0x1DE, 0x52A, 0xA27];
const dir32 = (dx, dy) => { const k = CUT32.filter(c => Math.abs(dy) * 256 >= c * Math.abs(dx)).length * 8, q = dx < 0 ? 192 : 64; return (q + (dx < 0 === dy < 0 ? -k : k) + 256) % 256; };
//  turn8（$82:E8AA）：向き a（256 で 1 周）を目標 want へ、近い側へ 1 フレームに st（既定 2/256 周）ずつ回す
const turn8 = (a, want, st = 2) => { const d = ((want - a + 128) % 256 + 256) % 256 - 128; return ((a + Math.max(-st, Math.min(st, d))) % 256 + 256) % 256; };
//  aim8（$82:E8AA → $82:E965）：向き a を、差 (dx, dy)（px。y は上が正）の向き（32 方向 ＋ add）へ 1 フレームに st ずつ回す。差が横か縦に SEE8 px を越えると回らない（$82:E8C8・$82:E8EC：1 バイトに収まらなければ向きを返さない。プ）。
//   自機をねらって回る砲と追うミサイルはどれもこの 1 つを通る（検証 429.2）
const SEE8 = 255;
const sees8 = (dx, dy) => Math.abs(dx) <= SEE8 && Math.abs(dy) <= SEE8;
const aim8 = (a, dx, dy, st = 2, add = 0) => sees8(dx, dy) ? turn8(a, (dir32(dx, dy) + add) % 256, st) : a;
//  sway8（$82:E955）：aim8 の目標を、時計 f の 0x60 のビットが 0 の間（128 f のうち 32 f）だけ反対の向きにする。使うのは円盤と場面 14 の部品の砲（検証 592.1）
const sway8 = (a, dx, dy, f) => aim8(a, dx, dy, 2, f & 0x60 ? 0 : 128);
const arcIn = (a, [l, r]) => { const w = r - l & 255, d = a - l & 255; return d <= w ? a : d - w <= 256 - d ? r : l; };
//  e7d3（$82:E7D3。検証 442.2）：向き a へ、渡した数 X の半分の長さの、画面の差 [横, 縦] px（縦は下が正）。砲身の長さも弾の速さもこの道具を通るので、表の行には原作の数 X をそのまま書く（X＝5 は 2.5 px）
//  vGunAt：点 (x, y) から向き a へ長さ len の先（砲身の先）から、向き a へ速さ v の弾を 1 発（len・v とも X）。間の壁は見ない（弾が壁に当たるのに任せる）。向きへ撃つ砲はどれもこれを使う
const e7d3 = (a, X) => { const q = a * Math.PI / 128; return [X / 2 * Math.sin(q), -X / 2 * Math.cos(q)]; };
const vGunAt = (w, x, y, a, len, v, dmg, o) => { const [px, py] = e7d3(a, len), [vx, vy] = e7d3(a, v); return foeShot(w, x + px * PXM, y - py * PXM, vx, -vy, dmg, o); };
//  砲台 0A と円盤 18 は、砲身の先に火花も出す
function vGunOut(w, en, a, len, K, art) { const q = vGunAt(w, en.x, en.y, a, len, K.shot, K.dmg, { se: '4e', ...(art && { art }) }); }
// 固定砲台（種類 0A）の行（表 $83:9332 を副番号で引く。検証 369.1）：gap 撃つ間（f）、a 始めの角、arc 回れる範囲（端には着けない。無ければ一周）、len 砲身の伸び（出る所は中心へ e7d3 の X＝伸び＋16）。4〜10 はステージ1、12〜18 はステージ3 の外
const GUN0A = { 4: { gap: 208, a: 0xC0, len: 56 }, 6: { gap: 208, a: 0x00, arc: [0xB0, 0x50], len: 56 }, 8: { gap: 208, a: 0xA0, arc: [0x80, 0xC0], len: 56 }, 10: { gap: 208, a: 0x60, arc: [0x40, 0x80], len: 56 },
  12: { gap: 64, a: 0xC1, arc: [0xC0, 0x10], len: 64 }, 14: { gap: 96, a: 0x3F, arc: [0xF0, 0x40], len: 64 }, 16: { gap: 72, a: 0xBF, arc: [0x70, 0xC0], len: 64 }, 18: { gap: 96, a: 0x41, arc: [0x40, 0x90], len: 64 } };
// 固定砲台：自機が縦横 255 px 以内にいる間、近い回りの側へ 1 f に 1 ずつ回り（範囲の端で止まり、逆へは回らない）、gap ごとに砲身の向きへ撃つ。壁も、砲身が自機に向いたかも見ない。
const GUN_SEE = 255;   // 原作は、撃つ数えは画面の近くに出ている間ずっと進む。試作は面の始めから置いてあるので、同じ範囲にいる間だけ進める【案】
function stepTurret(w, en, dt) { const m = w.m, K = kindOf(en), R = GUN0A[en.sub] || GUN0A[4];
  const dx = m.x - en.x, dy = m.y - en.y;
  if (en.a8 === undefined) { en.a8 = R.a; en.gn = 0; en.out = 0; en.ang = a256(en.a8); }
  if (Math.max(Math.abs(dx), Math.abs(dy)) > GUN_SEE * PXM) return;
  perFrame(en, dt, 60, () => { const want = dir32(dx, dy);
    if (want !== en.a8) { const a = en.a8 + ((want - en.a8 & 128) ? -1 : 1) & 255; if (!R.arc || arcIn(a, [R.arc[0] + 1, R.arc[1] - 1]) === a) en.a8 = a; en.ang = a256(en.a8); }
    if (en.gn >= R.gap) { en.gn = 0; vGunOut(w, en, en.a8, en.out + 16, K, 'shotShell'); }
    en.gn++; if (en.out < R.len) en.out++; }, 'gacc'); }
// 物を (x, y) へ置き直す。原作が画面の外で物を置き直す決まり（レイノス2 のひも $06032A2C）の道 1 つ：画面の外の置き直しで、力ではない。
//  計画 en.plan を持つ物（段階 4）は計画も同じ所へ。物理の体は地形の中へ置けないので、体は捨てて、次に動かす時にその所で出し直す（stepSuit の出る時と同じ）
function placeEn(en, x, y) { en.x = x; en.y = y; if (en.plan) { en.plan.x = x; en.plan.y = y; } en.w = null; }
// 親に付く機体（en.hang ＝ { to: 親, at: [後ろへ, 下へ] m }。レイノス2 の艇が下げる機体。検証 182.2・216）：親が生きている間は親の位置からずれ at の所に吊られ、親の動きと向きを写す
//  （脚も操縦者も使わない。吊る力は親が出す拘束で、機体の体は親と一緒に運ばれるだけ）。親が倒れたら外れて、その時の速さのまま自分の物理で動く。親が消えたら一緒に消える。返す値：吊られていれば true
//  速さは親の欄 vel［横, 縦］m/s（親を動かす係が、動かした f に書く。動く床の r[7] と同じ形。無ければ止まっている）を写す
function hangOn(en, em, EP) { const H = en.hang, p = H.to;
  if (p.gone) { en.hp = 0; en.gone = 1; return true; }
  if (p.hp <= 0) { en.hang = null; if (H.off) H.off(en); return false; }
  const f = p.face || 1, x = p.x - f * H.at[0], fy = p.y - H.at[1], nx = x - EP.hip[0], ny = fy + EP.hStand - EP.hip[1];
  [em.vx, em.vy] = p.vel || [0, 0];
  em.x = nx; em.y = ny; em.th = 0; em.om = 0; em.facing = em.lf = f; em.feet.forEach(q => { q.x = x; q.y = fy; q.st = 'AIR'; });
  en.x = x; en.y = fy; en.face = f; return true; }
// 着地で止まる決まり（3 作品で 1 つの形。検証 356.2・357.1・359.1。試作 384）：操縦者の欄 land か、物の欄 land ＝ { drop：これより高い所から落ちた速さで着いた時（m）, hold：止まる f, ground：操縦と武器は地上の段でだけ動く }。
//  止まる間は、操縦者を呼ばずに「何も押さない」を渡す（脚の物理はそのまま。力は足さない）。drop は速さを高さに直した値（宙にいた間のいちばん速い落ちる速さ²÷2g（倒れて胴から着いても、落ちた分を数える） に、立った高さまでまだ残っている高さ up を足す：宙では脚が伸びて垂れるので、足は立った高さより早く着く）：決定 A（高さを原作に合わせる）で、重さが違っても同じ値で比べられる
//  自機には無い【案】（ユーザーの決定「着地後は脚をゆっくり伸ばす」は、動けない時間を減らすため）。レイノス2 の人型の着地は、原作の決まりを計画で動かす行の欄 land（l2scene の HUM）
//  se：着いた音の番号（場面 7 の中ボスだけ）
//  着いた f に、機体の数え en.tLand（秒。landF が f で返す）を 0 に戻す
const IDLE = { mx: 0, jump: false };   // 倒れている間と、面の時計が 1 になる前（原作で物が最初に考える時の時計は 1。検証 448.1）は、操縦者を呼ばずにこれを渡す（stepSuit。検証 435.4）
function landHold(w, en, em, L, dt) { if (G === 0) return false; if (inAir(em)) { en.vDown = Math.max(en.vDown || 0, -em.vy); return !!L.ground; }
  if (en.vDown != null) { const P = em.P, up = Math.max(0, em.y - (Math.min(em.feet[0].y, em.feet[1].y) + P.hStand - P.hip[1])); if (en.vDown > 0 && en.vDown ** 2 / 2 / G + up > L.drop) { en.hold = L.hold / 60; en.tLand = 0; seOut(w.m, L.se); } en.vDown = null; }
  if (en.hold <= 0 || en.hold == null) return false;
  en.hold -= dt;
  en.held = null;
  // 蹴る前に足場が途切れた場合、空中に持ち越した跳躍の準備も着地時に取り消す。
  em.jump = false;
  return true;
}
// 足が着いた直後、landHold が落下速度を判定するまでの間も空中と同じ扱い。
const landStop = en => { const L = en.land; return !!L && !!L.ground && !!en.w && G > 0 && (inAir(en.w.m) || en.vDown != null || en.hold > 0); };   // 地上の段でだけ武器を撃つ機体が、宙か、着いて止まっている
// 物の欄 noTerr：原作の処理が地形の当たりを呼ばない種類（地形の手前か奥を飛ぶ）。体も操縦も、地形を無いものとして見る（設計の見直し 93・96。検証 385.3・389.2）
//  inTerr：その物から見える地形の中で fn をする（その間だけ地形の一覧を入れかえる。noTerr の物なら空）。機体の 1 歩と、計画を追う操縦（道さがし・計画の置き直し）が使う
//   種類 3 の足場（奥にある物の上）は、自機と、いまその上に乗っている物（欄 aboard）だけに見える。ほかの物は手前の地形だけを見る（検証 473.1。設計の見直し 117）
function inTerr(en, fn) { const V = en.noTerr ? BARE : en.aboard ? null : FORE; if (!V) return fn(); const S = SOLIDS, M = MAP, C = COLS; [SOLIDS, MAP, COLS] = V; try { return fn(); } finally { SOLIDS = S; MAP = M; COLS = C; } }
// 機体の足まわりの音（作品の表 GAME_U の欄 gait。人は体の欄 tread。無ければ鳴らさない）：床を離れて上がる jump、着く land、上限の速さで着く hard、滑り出す dash（機体ごとに違えば物の欄 seDash）。
//  レイノス2 の敵と味方の人型はどれも、絵の台本の中の命令（14 07 ff 00 00 04 66 00 00 番号）でこの音を頼む（試作 459。プ：romtools/scratch/verify/l2scriptsnd.py、4 人目の試合で実）。
//  ここは物理の体が実際にした事だけを見る（操縦の決まりによらない）。cap：原作の落ちる速さの上限 px／f（世界の速さへは airK で直す）
function gaitSe(w, en, em, dash, dt) { const Q = em.tread || GAME_U[w.game].gait; if (!Q) return; const air = inAir(em), S = en.gait || (en.gait = { air, dash, t: 0, vy: 0 }), px = GAME_U[w.game].px;
  if (air && !S.air) { S.t = 0; S.up = false; } if (air) { S.t += dt; S.vy = em.vy; if (!S.up && em.vy > Q.up) { S.up = true; seOut(w.m, Q.jump); } }
  if (!air && S.air && S.t > Q.min) seOut(w.m, -S.vy >= (Q.cap - origG()) * airK() * px * 60 ? Q.hard : Q.land);
  if (dash && !S.dash && !air) seOut(w.m, en.seDash || Q.dash); S.air = air; S.dash = dash; }
function stepSuit(w, en, pilot, dt) { inTerr(en, () => suitStep(w, en, pilot, dt)); }
// 世界 w の物の体 m だけが居る世界（自機でない機体は、これを 1 つずつ持つ）。作品の単位（足もとと噴射の煙・傷の倍率）は w と同じ
function suitWorld(w, m) { const sw = newWorld(m.P); setGame(sw, w.game); sw.m = m; sw.fly = m.P.flies ? 1 : 0; sw.enemies = []; sw.items = []; return sw; }
// 体を、足の裏が (x, y) に来るように、止めてまっすぐ立たせる
function placeBody(m, x, y) { const P = m.P; Object.assign(m, { x: x - P.hip[0], y: y + P.hStand - P.hip[1], vx: 0, vy: 0, th: 0, om: 0, jump: false, boost: false, getup: 0, downT: 0 }); for (const f of m.feet) Object.assign(f, { x: x + m.facing * P.standX, y, st: 'ST', t: 0 }); }
function suitStep(w, en, pilot, dt) {   // 敵の機体は自分の値の組 em.P を持つ
  const pm = w.m, P = pm.P, PS = PSETS[en.pset || en.type];
  if (!en.w) {
    const sw = suitWorld(w, newWorld(PS).m), EP = sw.m.P; if (en.flies) sw.fly = EP.flies = 1; sw.m.pack = en.pack || null; EP.fuelT = Infinity;   // 噴射は尽きない（燃料は自機だけの決まり）
    // 出し方の決まり 1 つ：出す側は位置と速さ（vx0・vy0 m/s、上が＋）だけを渡す。足もとが地面より上にあれば宙に、地面に着いているか埋まっていれば地面に立って出る（検証 352.6）。床へ引く力が無い所では、step の決まりで足がすぐ宙になる。
    //  cen の物の en.y は胴の中心、ほかは足もと
    const up = EP.hStand - EP.hip[1], f0 = en.cen ? en.y - up : en.y, em = sw.m, fx = en.x + em.facing * EP.standX, g = groundAt(fx, topOut(fx, f0 + up)), on = g >= f0 - 1e-6, fy = on ? g : f0;   // f0：足元の高さ。g：足を置く所 fx の、胴の中心の高さから見下ろした地面（中心が地形の中なら、上へ抜けた面。検証 431.3）
    em.x = en.x - EP.hip[0]; em.y = fy + up; em.feet.forEach(f => { f.x = fx; f.y = fy; f.st = on ? landOn(EP, en.vx0 || 0) : 'AIR'; if (!on) { f.phi = 0; f.om = 0; } });
    // 出す所が地形の中なら、縦に一番近い、体の入るすき間へ移す（設計の見直し 88）：めりこんだ体を当たりのばねが押し出すと、入れていない勢いがつく（ステージ2 の種類 28 が 18000 px 上まで飛んだ）
    //  立って出る物は、床の段や坂に足がかかるのは普通なので、胴の中心か頭が地形の中の時だけ
    const [lo, hi] = wayTo(em, em.x), stuck = on ? solidAt(em.x, em.y) || solidAt(em.x, em.y + EP.head) : em.y < lo || em.y > hi;
    if (stuck) { const [a, b] = wayTo(em, em.x, fieldY(w.st)), d = clamp(em.y, a, b) - em.y; em.y += d; for (const f of em.feet) { f.y += d; if (d) f.st = 'AIR'; } }
    em.vx = en.vx0 || 0; em.vy = en.vy0 || 0;
    en.w = sw; en.tLand = 0; en.dir = 0;
  }
  en.w.sea = w.sea;   // 水は面の物。どの機体の体にも、自機と同じ浮力と抵抗が掛かる
  const em = en.w.m, EP = em.P, mark = markOf(w, en), dx = mark.x - em.x;
  if (en.hang && hangOn(en, em, EP)) return;
  if (pilot.sleeps && (Math.abs(dx) > NEAR.x || Math.abs(pm.y - em.y) > NEAR.y * 1.5)) return;   // sleeps：自機から離れているあいだ止まる操縦者（種類の表の既定の操縦者）
  en.tLand += dt;   // 物の数え t は面の係だけが足す（出てからのフレーム）
  let kf, kax, kay; const L = en.land || pilot.land, o = L && landHold(w, en, em, L, dt) || em.fallen || en.jolt > 0 || w.st && w.st.f === 0 || waiting(w) ? IDLE : pilot(w, en, em, dt), wantJump = !!o.jump, leg = wantJump && o.throttle == null; en.dir = o.mx; en.my = o.my || 0; kf = !!o.fire; kax = o.ax; kay = o.ay; if (en.jolt > 0) { kax = em.x + Math.cos(em.aim); kay = em.y + Math.sin(em.aim); }   // 電流で止まっている間は、腕も動かない。fire・ax・ay：撃つ指と、ねらう所（en.arms を持つ機体。試作 185。en.fire は レイノス 1 面目の操縦が別の意味で使う）。操縦は外から渡す形（レイノスの「仮のパッド」と同じ考え方）。左右と跳ぶを返す
  if (en.vgun) { const R = VARM[en.vgun]; if (w.enArms && !en.arms) en.arms = valkenArms(); if (en.dir) en.vFace = en.dir;   // ヴァルケンの敵メカ（種類 10）の銃（上の VARM）。一式の武器を持つ時は、同じ f に引き金を引く
    perFrame(en, dt, 60, () => { if (!en.arms) vArm(w, en, R); else if (tlist(en, R.beat) && vSight(w, en, R)) { kf = true; kax = pm.x; kay = pm.y; } }, 'gAcc'); }
  // 一式の武器を持つ機体は、撃たないあいだも腕を自機へ向けておく（試作 191。腕の回る速さには限りがあるので、撃つフレームにだけ向けると向ききる前に撃っていた）
  if (en.arms && !em.wv) em.wv = en.arms;   // 敵の武器を自機と同じ一式から（計画 C の残り。試作 185）
  step(en.w, { mx: en.dir, my: en.my || 0, flight: o.flight, noBrake: o.noBrake, dash: !!o.dash, crouch: o.crouch, readyJump: o.readyJump, jump: wantJump, throttle: leg ? 0 : o.throttle, lean: o.lean, jumpPressed: leg && !em.jump, rise: o.rise, aimX: kax != null ? kax : mark.x, aimY: kay != null ? kay : en.arms ? mark.y : em.y, fire: !!(em.wv && kf) && (en.ally || shotRoom(w, false)), cannon: false }, dt);   // leg：脚で跳ぶ指図。しぼり throttle の付いた跳ぶは噴射だけで、脚の跳ぶを押したことにしない（設計の見直し 52）。脚で跳ぶ指図が続く間は、跳んでいなければ毎拍押す（原作も毎 f の入力を見る）
  if (em.wv) { const eJ = kitJ(em); en.spent = (en.spent || 0) + en.w.shots.length;   // spent：出してから撃った弾の数
    for (const s of en.w.shots) { s.own = en.ally ? 1 : 0; s.eJ = eJ; s.bank = null; s.out = 1; w.shots.push(s); } en.w.shots.length = 0; w.loose.push(...en.w.loose.splice(0)); for (const q of em.ev) if (q[0] === 'se') w.m.ev.push(q); }   // 撃った弾は本の世界へ移して敵の弾にする。eJ：威力 1 あたりのエネルギー（J）。レイノス2 の表の値は 25 でバルカン 1 発（18）   // my：無重力での上下（自機と同じ噴射口で動く）   // bank：機体の撃った弾は、自機の弾の置き場を使わない（原作は 128〜159 番）
  gaitSe(w, en, em, !!o.dash, dt);
  en.x = em.x + EP.hip[0]; en.y = en.cen ? em.y : em.dbg.sup ? footAt(em) : em.y + EP.hip[1] - EP.hStand; en.face = em.facing;   // cen：絵と当たりの中心を胴の位置にする物（無重力の機体）
  if (em.y < -400 || !isFinite(em.x)) en.hp = 0;
}
// 円盤（種類 18）：自機の up px 上をめざし、向き a8（始めは上）を sway8 で回しながら 1.5 px/フレームで飛ぶので、周りを回り、128 f に 1 度外へふくらむ（$82:A92B。検証 592.1。プ＋実）。140 フレームごとに自機へ撃つ
function stepSaucer(w, en, dt) {
  const m = w.m, K = kindOf(en);
  if (en.a8 === undefined) { en.a8 = 0; en.gn = 0; }
  if (Math.abs(m.x - en.x) > NEAR.x * 1.3 || Math.abs(m.y - en.y) > NEAR.y * 1.6) return;
  const a = a256(en.a8); en.x += Math.cos(a) * K.v * dt; en.y += Math.sin(a) * K.v * dt;
  // 140 f ごとに必ず撃つ。ねらう角は、水平より 22.5° 上までに収める（検証 369.2。プ＋実）
  perFrame(en, dt, 60, () => { en.a8 = sway8(en.a8, (m.x - en.x) / PXM, (m.y - en.y) / PXM + K.up, clockOf(w)); if (en.gn >= K.gap) { en.gn = 0; vGunOut(w, en, arcIn(dir32(m.x - en.x, m.y - en.y), K.arc), K.len, K); } en.gn++; }, 'gacc');
}
// 突き抜けて、per フレームごとに当たりを見る弾（レイノスの BURST と走る光：全体の時計の下 2 ビットが 0 のフレームに $4D1C。当たっても消えない）。全体の時計が per の倍数の f に 1 回だけ見る（due は stepShots が決める）。age は弾が出てからのフレーム数
// 弾の当たり：ふつうは点 1 つ。fan（[出てからの f まで, 半分の長さ px] の並び）を持つ弾は、進む向きと直角の線（4 px ごとの点。レイノス2 の G-SONIC。プ：$060220E0。試作 446）。wide（[出てからの f まで, 半分の幅 px] の並び）を持つ弾は、中心と四角の角 4 つ（レイノス2 の NPM。検証 298.4）
//  thick（縦横の半分 m）を持つ弾は、その四角と相手の形の重なり：自機の弾はヴァルケンの PUNCH（$82:84FC。検証 545）、敵の弾はステージ2 の射出機の弾と場面 11 の落とす物（$82:84F4。検証 546）。光の線 beamCast も同じ hitThick
const hitThick = (en, x, y, r) => r ? boxOver(en, spotOf(x, y, r)) : hitEn(en, x, y);
const spanOf = (s, T) => T.find(q => (s.age || 0) <= q[0])[1];
const hitShot = (en, s) => { if (hitThick(en, s.x, s.y, thickOf(s))) return true;
  if (s.fan) { const v = Math.hypot(s.vx, s.vy) || 1, nx = -s.vy / v * L2_PX, ny = s.vx / v * L2_PX; for (let d = spanOf(s, s.fan); d > 0; d -= 4) if (hitEn(en, s.x + nx * d, s.y + ny * d) || hitEn(en, s.x - nx * d, s.y - ny * d)) return true; }
  if (!s.wide) return false; const r = spanOf(s, s.wide) * L2_PX; return [[-r, -r], [r, -r], [-r, r], [r, r]].some(q => hitEn(en, s.x + q[0], s.y + q[1])); };
// 弾が地形の四角 r の面で跳ねる（ric：残りの回数）。入る前の所から見て、上の面・下の面（どちらも坂なら坂の向き）・横の面のどれから入ったかを決め、その面で向きを返す（面に直角な速さは、弾の欄 rest 倍になる。無ければ変わらない）。面が決まらなければ偽
function faceAt(r, x, y) { const w = r[1] - r[0];
  return y >= topOf(r, x) ? (r[5] === undefined ? [0, 1] : [r[5] - r[6], w]) : y <= botOf(r, x) ? (r[8] === undefined ? [0, -1] : [r[9] - r[8], -w]) : x <= r[0] ? [-1, 0] : x >= r[1] ? [1, 0] : null; }
function ricochet(s, r, dt) { const x = s.x - s.vx * dt, y = s.y - s.vy * dt, n = faceAt(r, x, y);
  if (!n) return false; const d = (s.vx * n[0] + s.vy * n[1]) / (n[0] * n[0] + n[1] * n[1]); if (d >= 0) return false;
  const k = 1 + (s.rest ?? 1); s.vx -= k * d * n[0]; s.vy -= k * d * n[1]; s.x = x; s.y = y; s.ric--; return true; }
// 弾が地形の四角 r の面に沿って流れる（flow：撃った向き）。気体なので、面にぶつかると、面に沿う速さのある側へ速さを保って曲がる。面へほぼまっすぐ（±22.5°）当たった時は、床と天井では撃った向き、壁では上。その側がふさがっていれば反対へ。面が決まらないか両側がふさがっていれば偽
function flowOn(s, r, dt) { const x = s.x - s.vx * dt, y = s.y - s.vy * dt, n = faceAt(r, x, y), v = Math.hypot(s.vx, s.vy);
  if (!n || !v) return false; const q = Math.hypot(n[0], n[1]), t = [n[1] / q, -n[0] / q], along = (s.vx * t[0] + s.vy * t[1]) / v, to = Math.abs(along) > Math.sin(Math.PI / 8) ? along : Math.abs(t[0]) > Math.SQRT1_2 ? t[0] * s.flow : t[1];
  const d = [Math.sign(to), -Math.sign(to)].find(d => !solidAt(x + d * t[0] * v * dt, y + d * t[1] * v * dt)); if (!d) return false;
  s.vx = d * t[0] * v; s.vy = d * t[1] * v; s.x = x; s.y = y; return true; }
// 弾 s が当たった所の火花の絵（レイノス2。弾の欄 fx：[体に当たった時, 地形に当たった時] の絵の名前。無い弾は、作品の火花の絵）。v：絵の右を向ける向き。体なら弾の向き、地形なら当たった面の中へ（火の粉は面から離れる側へ散る）。r：当たった地形の四角
//  fx の 3 つ目は、体に当たった時に飛ぶかけらの数（$0603617C。煙は引かない。検証 222.2。プ。試作 544）
const fxOf = (w, s, r, dt) => { if (!s.fx) return null; if (!r) for (let i = 0; i < (s.fx[2] || 0); i++) chipOf(w, s.x, s.y, 0, 0); const n = r && faceAt(r, s.x - s.vx * dt, s.y - s.vy * dt); return { art: s.fx[r ? 1 : 0], own: s.own, v: n ? [-n[0], -n[1]] : [s.vx, s.vy] }; };
// ── 敵の攻撃が、だれに当たるか（検証 414。プ＋実。試作 452）。弾・誘導弾・爆発・爆弾・地面の火・落石の全部がここを通る ──
//  at：当たりを見る点 [x, y] か箱 [左, 下, 右, 上] の並び。q：攻撃。弾そのものか、威力の記録（pw 威力・pt 種類＝レイノス2、dmg＝ほか）。速さ vx・vy を持つ攻撃（弾）だけが、当たった体を押す
//  味方 → 盾 → 自機の誘導弾 → 自機 の順（レイノス2 $060208E0）に見て、最初の 1 つに傷を入れて返す（無ければ null）。その作品に無い相手の段は空になるだけ。レイノスは自機 → 味方の順（$4D7E）だが、重なっている時だけの差なので 1 つにそろえた【案】
//  弾に当たらない味方（道案内など）は欄 thru。撃ち落とせる自機の誘導弾は欄 box0（撃たれる箱の半分の幅 m）
const foeE = (w, q, row) => q.pw || q.E != null || q.eJ ? impactE(w, q, row) : (q.dmg || 0) * w.dmgJ;
// 一射で同じ相手に最初に当たった粒か。衝撃は各粒で、損傷は相手の被弾反応に従う。
function firstHit(s, target) {
  if (!s.grp) return true;
  const hits = s.grp.hitSet ??= new Set();
  if (hits.has(target)) return false;
  hits.add(target);
  return true;
}
function struck(w, at, q, from) { const m = w.m, [x, y] = at[0].length > 2 ? [(at[0][0] + at[0][2]) / 2, (at[0][1] + at[0][3]) / 2] : at[0], ev = m.ev, L = q.vx == null ? 0 : Math.hypot(q.vx, q.vy);
  const push = (body, point, panel, how) => {
    if (isBullet(q)) {
      const leg = panel ? null : legLoad(body, ...point);
      const k = panel && q.glance ? 1 + q.glance.e : 1;   // 盾で跳ね返る弾は、返る勢いの分も押す
      how(...stopBullet(q, body, point, leg).map(j => k * j));
    } else if (L) {
      const scale = shotP(w, q, L) / L;
      how(scale * q.vx, scale * q.vy);
    }
  };
  const ally = w.enemies.find(e => e.ally && e.hp > 0 && at.some(b => b.length > 2 ? boxOver(e, b) : hitEn(e, b[0], b[1])));
  if (ally) {
    if (ally.w) push(ally.w.m, [x, y], false, (jx, jy) => strike(ally.w.m, x, y, jx, jy));
    else if (ally.pointKg && isBullet(q)) {
      // 質点の速度は画面座標（px/f、下が正）。衝突は世界座標（m/s、上が正）で解く。
      const [vx, vy] = velOf(w, ally), v = gameUnits(w.game).vpf;
      const [jx, jy] = stopPointBullet(q, ally.pointKg, vx, vy);
      ally.vx = (vx + jx / ally.pointKg) / v;
      ally.vy = -(vy + jy / ally.pointKg) / v;
    }
    const E = foeE(w, q, armOf(w, ally));
    firstHit(q, ally);
    if (w.game !== 'l2' || acceptDamage(w, ally, clockOf(w), E)) harmAlly(w, ally, E / w.dmgJ);
    ev.push(['spark', x, y, '', fxOf(w, q)]);
    return ally;
  }
  const plate = plateContact(m, at, from);
  if (plate) {
    const h = m.wv.sh, E = foeE(w, q, armOf(w, h));
    push(m, plate, true, (jx, jy) => pushMe(w, plate[0], plate[1], jx, jy));
    firstHit(q, h);
    const unit = kitJ(m);
    if (!w.ghost && acceptDamage(w, h, clockOf(w), E, unit)) h.hp = Math.max(0, h.hp - E / unit);
    if (!h.hp) { m.shield = false; m.shT = 0; }
    ev.push(h.hp ? ['spark', ...plate, '', fxOf(w, q)] : ['boom', ...plate, 0, 0, null, armSe(m, L2SHIELD.se)]);
    return h;
  }
  const own = w.shots.find(o => o.own && o.box0 && o.life > 0 && at.some(b => b.length > 2 ? boxMeet(b, [o.x - o.box0, o.y - o.box0, o.x + o.box0, o.y + o.box0]) : Math.abs(b[0] - o.x) < o.box0 && Math.abs(b[1] - o.y) < o.box0));
  if (own) { own.life = 0; ev.push(['boom', own.x, own.y]); return own; }   // 撃ち落とされた誘導弾は、傷の無い爆発になる（$060368D0）
  const guard = q.vx != null && frontContact(m, x, at, from);
  const k = guard ? GUARD[q.guard || 'stop'] : 1;
  const point = k < 1 && m.P.guardBox ? guard :
    at.length === 1 && at[0].length === 2 ? crossTrunk(m, from, x, y) : null;
  if (!point && !at.some(b => b.length > 2 ? touchMe(w, b) : bodyHit(m, m.P, b[0], b[1]))) return null;
  const row = armOf(w, m), E = foeE(w, q, row);
  const [hx, hy] = point || [x, y];
  push(m, [hx, hy], k < 1, (jx, jy) => pushMe(w, hx, hy, jx, jy, k < 1 ? impulse : strike));
  firstHit(q, m);
  if (k === 0) { q.kept = 1; ev.push(['spark', hx, hy, '', fxOf(w, q)]); } else { ev.push(['hit', x, y, '', fxOf(w, q)]); if (loseJ(w, E * k) && m.hp <= 0) ev.push(['dead', m.x, m.y]); }
  return m; }
const perDue = s => !(s.per >= 1) || !!s.due;   // per が 1 より小さい弾（1 f に何度も進む弾）は、進むたびに見る
// 弾の刻み（検証 627.1。試作 649）：物理の 1 拍に進む距離が hop px より長い弾は、その長さごとに分けて進め、そのたびに地形と相手を見る（原作の速い弾と同じ。間にいる物を飛びこさない）。3 作品のどの弾にも同じ
const SHOT_HOP = 16, shotHops = (w, s, dt) => Math.max(1, Math.ceil(Math.hypot(s.vx, s.vy) * dt / (SHOT_HOP * GAME_U[w.game].px) - 1e-6));
const isBullet = s => s.kg > 0 && s.E != null && !s.pm && !s.pierce && !s.light;
// 貫通しない実弾。衝突直後に弾と接触点の速度が一致する力積を解く。
function stopPointBullet(s, M, vx, vy) {
  const reduced = 1 / (1 / s.kg + 1 / M);
  return [reduced * (s.vx - vx), reduced * (s.vy - vy)];
}
// 各自由度に単位力積を与えたときの応答を足す。並進には質量、回転には慣性モーメントを使う。
function stopBullet(s, m, [x, y], leg, car) {
  if (!m) return stopPointBullet(s, car.car.M, car.vx, car.vy);
  let vx = s.vx, vy = s.vy, xx = 1 / s.kg, xy = 0, yy = xx;
  function axis(a, b, speed, inertia) {
    vx -= a * speed; vy -= b * speed;
    xx += a * a / inertia; xy += a * b / inertia; yy += b * b / inertia;
  }
  const M = trunkM(m);
  const { foot, h, a, b, c, d } = leg || { h: [x, y], a: 1, b: 0, c: 0, d: 1 };
  const rx = h[0] - m.x, ry = h[1] - m.y;
  axis(a, b, m.vx, M);
  axis(c, d, m.vy, M);
  axis(rx * c - ry * a, rx * d - ry * b, m.om, m.P.I);
  if (foot?.mass) {
    axis(1 - a, -b, foot.pvx, m.P.mFoot);
    axis(-c, 1 - d, foot.pvy, m.P.mFoot);
  }
  const det = xx * yy - xy * xy;
  return [(vx * yy - vy * xy) / det, (vy * xx - vx * xy) / det];
}
// 弾が渡す力積は命中前に決める。盾は取り付け先の胴体で受ける。
function pushTarget(w, s, { en, point, guard }) {
  if (!en.w && !en.car) return;
  if (isBullet(s)) {
    const leg = en.w && !guard ? legLoad(en.w.m, ...point) : null;
    const [jx, jy] = stopBullet(s, en.w?.m, point, leg, en);
    if (en.w) strike(en.w.m, ...point, jx, jy, leg);
    else shove(en, ...point, jx, jy);
    return;
  }
  const speed = Math.hypot(s.vx, s.vy);
  if (!speed) return;
  const J = s.punch ? VWPN.puImp : shotP(w, s, speed);
  const jx = J * s.vx / speed, jy = J * s.vy / speed;
  if (guard && en.w) impulse(en.w.m, point[0], point[1], jx, jy);
  else shove(en, point[0], point[1], jx, jy);
  if (s.per) s.p = 0;
}
// 弾の進路上で最初に当たる相手と位置。登録順には依存させない。
function firstShotContact(w, s, from, start, end) {
  const [x, y] = from, dx = s.x - x, dy = s.y - y, r = thickOf(s) || 0;
  const due = perDue(s);
  let first = null, best = Infinity, priority = -1;
  const length = Math.hypot(dx, dy);
  const take = (en, point, guard = false, time, center) => {
    if (!point) return;
    const d = time ?? (length ? Math.hypot(point[0] - x, point[1] - y) / length : 0);
    // 接触位置が丸め誤差の範囲で重なる場合だけ、盾、機体、誘導弾の順にする。
    const rank = guard ? 2 : en.h === 'msl' ? 0 : 1;
    if (d < best - 1e-9 || (Math.abs(d - best) <= 1e-9 && rank > priority)) {
      first = { en, point, guard, center };
      best = d;
      priority = rank;
    }
  };
  for (const en of w.enemies) {
    if (en.hp <= 0 || en.ally || isThru(en)) continue;
    const body = en.w?.m;
    take(en, onPanel(en, s.x, s.y, r, from), true);
    // 貫通弾自身が通過した物だけを除く。別の粒が先に当たっていても、その物で止まる。
    if (!due || s.hitSet?.has(en)) continue;
    if (body?.P) {
      if (!r) take(en, crossTrunk(body, from, s.x, s.y));
      if (hitShot(en, s)) take(en, [s.x, s.y]);
    } else {
      // 面が 1/60 秒ごとに動かす物も、弾と同じ時刻の位置を引いて相対運動で判定する。
      const moving = en.flightAt && !waiting(w) && en.bornF <= w.st.f;
      const a = moving ? en.flightAt(en, start) : en;
      const z = moving ? en.flightAt(en, end) : en;
      const ox = x - a.x, oy = y - a.y, ex = s.x - z.x, ey = s.y - z.y;
      for (const b of enBoxes(en)) {
        if (Math.max(ox, ex) <= b[0] - r || Math.min(ox, ex) >= b[2] + r ||
            Math.max(oy, ey) <= b[1] - r || Math.min(oy, ey) >= b[3] + r) continue;
        const times = boxTimes(ox, oy, ex, ey, b, r);
        if (!times) continue;
        const t = times[0];
        take(en, [x + dx * t, y + dy * t], !!b[4], t,
          moving ? [a.x + (z.x - a.x) * t, a.y + (z.y - a.y) * t] : null);
      }
      if (s.fan || s.wide) {
        const target = moving ? { ...en, x: z.x, y: z.y } : en;
        if (hitShot(target, s)) take(en, [s.x, s.y], false, 1, moving ? [z.x, z.y] : null);
      }
    }
  }
  return first;
}
// 弾 s を 1 刻み進め、消えたら真を返す。k：この拍の何刻み目か
function hopShot(w, s, dt, k) { const m = w.m;
  const end = (w.st?.acc || 0) + (k + 1) * dt * 60;
  if (s.launchWait > 0) {
    const wait = Math.min(dt, s.launchWait);
    s.launchWait -= wait; dt -= wait;
    if (dt < 1e-12) return false;
  }
  if (s.grav && !s.ball) s.vy -= G * dt;   // 重力で落ちる弾。本物の放物線。g0：原作で、場面とは別の自分の重さ（px／f²）で落ちる物だけが持つ
  if (s.axAt && (s.age || 0) >= s.axAt[0]) { s.ax = s.axAt[1]; s.axAt = null; }   // axAt [f, 加速]：出てから f 目に横の加速を替える
  if (s.ax) s.vx += s.ax * dt;
  // レイノス2 の誘導弾は点火まで自由落下。点火後の推力は重力を補うが、得た落下速度は残る。
  const coast = (s.pm & 1) && (s.age || 0) + 1e-6 < s.accAt;
  if (coast) { s.base[1] -= G * dt; s.vy -= G * dt; }
  else if (s.pm) flyShot(w, s, dt);
  const clk = clockOf(w), tick = clk !== s.clk, first = s.clk == null; s.clk = clk; if (!k) s.due = tick && !(clk % s.per);   // due：per を持つ弾が当たりを見る f（刻みに分けた弾は、その拍の間ずっと）
  const ended = tick && !first && s.path && LYPATH[s.path](s, clk, 60 * LY_PX);
  // $06021BCC はその弾が 1 フレーム分進む直前に画面外を調べる。
  const age = s.age || 0;
  if (s.rim != null) {
    const f = Math.floor(age + 1e-9);
    if (s.life <= 1e-9 || (f !== s.rimF && shotGone(w, s))) return true;
    s.rimF = f;
  }
  s.life -= dt;
  s.age = age + dt * 60;
  if (s.releaseF > age) {
    if (s.releaseF >= s.age) return false;
    dt = (s.age - s.releaseF) / 60;
  }
  if (s.limb) {   // limb：撃った体の腕の先に付いて動く弾（体から見た場所を 1 f ごとに持つ）。次の 1 f と同じ速さで出てきた所から始まり、体が向きを変えるか倒れると終わる
    if (s.face !== m.facing || m.hp <= 0) return true;
    const c = Math.cos(m.th), n = Math.sin(m.th), put = p => [m.x + c * p[0] * m.facing - n * p[1], m.y + n * p[0] * m.facing + c * p[1]], k = Math.min(s.limb.length - 1, Math.floor(age + 1e-6)), [x, y] = put(s.limb[k]);
    if (!s.grip) { s.grip = 1; const [u, v] = put(s.limb[k + 1]); s.x = 2 * x - u; s.y = 2 * y - v; } s.vx = (x - s.x) / dt; s.vy = (y - s.y) / dt; }
  const from = [s.x, s.y];
  if (s.run) { const n = nearTerr(s.x, s.y, s.ball.r * 1.1); if (n) { if (n[2] < Math.SQRT1_2) { shotBurst(w, s); return true; } if (!s.landed) { s.landed = 1; seOut(m, s.landSe); } s.vx = n[2] * s.run; s.vy = -n[1] * s.run; } }   // run：面に着いている間、面に沿ってこの速さで走る弾（車輪。正が右）。初めて着いた時に、欄 landSe の音。45°より急な面に着くと爆発する
  if (s.ball) { if (ballStep(s, dt, { ...s.ball, shelf: GAME_U[w.game].shelf })) seOut(m, s.ricSe); }   // 跳ねて転がる弾。落ちるのも、面から受ける力もここで進める。跳ねると、欄 ricSe の音
  else { s.x += s.vx * dt; s.y += (coast ? s.vy + G * dt / 2 : s.vy) * dt; }   // 等加速度区間は平均速度で進む
  if (s.bnc && solidAt(s.x, s.y) && !solidAt(s.x, s.y - s.vy * dt)) { s.y -= s.vy * dt; s.vy = -s.vy; }   // 床と天井で縦だけ跳ね返る弾（レイノスの破片。原作 $6992）
  if (s.fuse && tick && --s.fuse.wait <= 0) { if (s.fuse.bl) blastAdd(w, s.fuse.bl, s.x, s.y, s); return true; }   // 導火の付いた弾：fuse の wait f がたつと、その場で bl の形に爆発する
  let dead = ended || (s.rim == null ? s.life <= 0 || shotGone(w, s) : s.life < -1e-9);   // 弾は、自機の弾も画面から離れると消える（GAME_U の keep。検証 348.3）
  // solidFrom：地形を見始めるフレーム（出てからの数）。無ければ初めから、Infinity は見ない。例：天井から落ちるかけら。ヴァルケン 44 は 6 フレーム目から。解析 84 の 4 章）
  // skid：地形に当たったら消えずに、横の速さをこの倍にし、縦を 0 にして、重力で落ちる（そのあとは地形を見ない。原作 $82:BF19 → $82:E661）
  const sunk = w.sea && !w.sea.lift && s.age >= (s.solidFrom || 0) && inSea(w, s.x, s.y); if (sunk) { splash(w, s.x, s.bl); dead = true; }   // 水に入った弾は、水しぶきを上げて止まる（爆発しない）
  let wall = !sunk && s.age >= (s.solidFrom || 0) && stopAt(w, s.x, s.ball ? s.y : from[1], s.y, -(s.lay && s.lay.r || 0));
  if (s.skim) { const r = solidAt(s.x, s.y); if (!!r !== !!s.dug) m.ev.push(['spark', s.x, s.y, 'wall', fxOf(w, s, r || s.dug, dt)]); s.dug = r; }   // skim：地形をすり抜け、入る時と出る時に火花を出す弾（レイノス2 の門の弾。$060A452C。検証 627.2。プ＋実）
  if (wall && s.skid) { s.vx *= s.skid; s.vy = 0; s.grav = 1; s.solidFrom = Infinity; s.skid = 0; wall = false; }
  if (wall) { const en = s.own && w.enemies.find(en => en.hp > 0 && en.inWall && !en.ally && hitEn(en, s.x, s.y)); if (!s.flow && (en || !s.lay)) m.ev.push(['spark', s.x, s.y, 'wall', fxOf(w, s, wall, dt)]);   // 壁そのものが敵（壊せる区画・扉・隔壁・足場）：当たりの中に入った弾も効く
    if (en) harmEn(w, en, enDmg(w, s, en));
    if (s.path === 'dd') { s.x -= s.vx * dt; s.y -= s.vy * dt; s.vx = s.vy = 0; }   // D-D の本体は壁の手前で止まる【案：原作は地形を見ずに通る（プ：$72C8）】
    else if (s.lay && !en) { s.x -= s.vx * dt; s.y -= s.vy * dt; s.vx = s.vy = s.grav = 0; s.life = Infinity; s.fuse = { wait: s.lay.f, bl: s.jolt ? '' : s.bl }; s.art = s.lay.art; s.lay = null; }   // lay { f, art, r }：着いた面（中心から r 下で見る）で止まって絵が替わり、f たつと爆発する弾（止める弾 jolt は、消えるだけ）
    else if (!en && s.flow && flowOn(s, wall, dt)) wall = null;
    else if (en || !(s.ric > 0) || !ricochet(s, wall, dt)) dead = true; else seOut(m, s.ricSe); }
  if (!dead && s.own && !s.nohit) {
    const target = firstShotContact(w, s, from, end - dt * 60, end);
    if (target) {
      const { en, point, guard } = target;
      dead = guard || (!s.per && !s.pierce) || !!s.pass && (s.hitSet?.size || 0) + 1 >= s.pass;   // pass：貫く弾が、この数の体に当たると消える
      if (dead) [s.x, s.y] = point;
      pushTarget(w, s, target);
      s.hit = 1; if (guard) s.kept = 1; if (s.lull) lull(w, ...s.lull);
      m.ev.push(['spark', ...point, '', fxOf(w, s)]);
      if (!guard) {
        if (s.pierce && !s.per) (s.hitSet ??= new Set()).add(en);
        // 少量の損傷は粒ごとに加算する。連続被弾を止めるのは相手の被弾反応。
        harmEn(w, en, enDmg(w, s, en), target.center); if (s.jolt) joltOn(en, s);
        if (firstHit(s, en.pass || en)) {
          if (s.seH == null) m.ev.push('body'); else seOut(m, s.seH);
        }
      }
    }
  }
  if (!dead && !s.own && perDue(s) && !s.grp?.hitMe) {
    const previousHits = s.grp?.hitSet?.size;
    const body = struck(w, [spotOf(s.x, s.y, thickOf(s))], s, from);
    if (body && s.glance && (s.kept || body === m.wv?.sh)) glanceOff(m, s);
    else if (body) {
      if (previousHits == null || previousHits !== s.grp.hitSet.size) m.ev.push('body');
      if (s.per) s.p = 0;
      // 斬撃の複数の判定点は一つの物体。散弾の各粒は独立して止まる。
      if (s.grp && !isBullet(s)) s.grp.hitMe = 1;
      if (!s.per) dead = true;
      s.hit = 1;
    }
  }
  if (dead && s.path === 'dd') { const V = 60 * LY_PX, X = LY_PX;   // D-D：4 つの子（出る所のずれ px と速さ px／f。威力 2、dcPer f に 1 回、敵では消えず地形で消える。原作 $7B6E → $E7C4 → $7364。検証 321.3）
    for (const [x, y, vy, side] of [[2, 0, 1, 1], [6, 4, 1.375, -1], [-2, 0, 1, -1], [-6, 4, 1.375, 1]]) w.shots.push({ path: 'dc', art: 'ldc', x: s.x + x * X, y: s.y - y * X, vx: Math.sign(x) * 2 * V, vy: -vy * V, side: -side, life: 10, big: 0, own: s.own, wd: 2, seH: s.seH, eJ: s.eJ, pierce: 1, per: LWPN.dcPer });
    m.ev.push(['boom', s.x, s.y, 0, 0, null, '']); }   // 分かれる時に音は無い（検証 401.1。実）
  if (dead && s.punch && s.own && (s.hit || wall)) { const L = Math.hypot(s.vx, s.vy) || 1, J = VWPN.puImp; impulse(m, s.x, s.y, -J * s.vx / L, -J * s.vy / L); if (s.kept || !s.hit) seOut(m, s.seG); }   // 拳が何かに当たって止まると、殴った側も同じだけ押し返される（ユーザーの決定 2026-12-16。体・砲台・壁の区別は無い。原作の壁は $82:98C8。検証 547。プ＋実）
  if (dead && wall && !s.hit) w.st?.chip?.(from, [s.x, s.y]);   // 弾で欠ける升のある面（field.js の chip）
  if (dead && (s.hit || wall)) shotBurst(w, s);   // 命が尽きた弾と画面の外で消えた弾は爆発しない
  return dead; }
// 構えた盾で跳ね返る弾（弾の欄 glance。e 返る速さの割合、se 音）：来た向きへ返り、落ちていく。返った弾は、だれにも当たらない
function glanceOff(m, s) { const { e, se } = s.glance; s.vx *= -e; s.vy *= -e; s.own = s.nohit = s.grav = 1; s.glance = null; seOut(m, se); }
function stepShots(w, fr, dt) {
  const m = w.m;
  // 物を 1 歩動かす：操縦者のいる物は機体の物理（自機と同じ step）、ほかは種類の表の step。ext（面の係が動かす物）は動かさない
  for (const en of w.enemies) {
    if (en.hp <= 0) continue;
    if (en.jolt > 0 && (en.jolt -= dt * 60) <= 0) en.cling = null;
    const k = kindOf(en), pilot = en.pilot || k.pilot;
    if (pilot) stepSuit(w, en, pilot, dt);   // 脚のある機体は自機と同じ物理（en.pilot：操縦を外から渡された機体。レイノスの敵の機体・脚で歩く敵・味方など）
    else if (!en.ext) k.step(w, en, dt);
  }
  formationContacts(w, dt);
  for (const own of [false, true]) { const at = inSlot(own); const n = shotSlots(w, own); let k = 0; w.shots = w.shots.filter(q => !at(q) || k < n && (k += shotLoad([q]), true)); }   // 枠が埋まっている間に出した弾（並びの後ろ）は出ない
  for (let i = w.shots.length - 1; i >= 0; i--) {
    const s = w.shots[i], n = shotHops(w, s, dt); let dead = false;
    for (let k = 0; k < n && !dead; k++) dead = hopShot(w, s, dt / n, k);
    if (dead) w.shots.splice(i, 1);
  }
  stepBlasts(w); stepLoose(w, dt); trails(w); ruin(w);
  // アイテム：320 フレームで消える。機体が触れると取る。中身は armsPick（ヴァルケンの武器を持たない機体は、前のとおり P を 4 個でレベルの数だけ上げる）
  const footY = Math.min(m.feet[0].y, m.feet[1].y);
  for (let i = w.items.length - 1; i >= 0; i--) { const it = w.items[i]; stepItem(it, dt, G);
    if (itemOn(it) && !(it.vy > 0) && Math.abs(m.x - it.x) < 2.4 && it.y > footY - 1.5 && it.y < m.y + 2) { armsPick(w, it.kind); m.ev.push(['pickup', it.x, it.y]); w.items.splice(i, 1); }
    else if (it.t > ITEM.life / 60) w.items.splice(i, 1); }
}
// ほかのファイルに渡す物の一覧はここだけ。Node でもブラウザでも、どのファイルも同じこの SIM を使う
const SIM = {   // 1 行 8 つ。足す時は終わりの行に（同時に直しても重ならないように分けてある）
  onBody, inSea, splash, wetStep, isThru, clashMe, meetMe, reboundMe, footAt, e7d3, packPush, packHelp,
  PACK, packAt, onFeet, waiting, bothWait, vGunAt, spotOf, aimDir, a256, dir32, offFloor, ballStep, BOUNCE, shotOut, splitPush, turn8, aim8, sees8, sway8, tlist,
  VARM, vTo, vMuz, vShot, vFire, vArm, L2_JUMP, flyPad,
  SHED, chaseTau, humsOf, rolls, jetsOn, lull, lullAt, quake, quaking, swayAt, needHp, hpOf, mkOf, hpText, aimedAt,
  note, awayMe, SCOBRA, cobraNew, cobraStep, sideFaces, sideGap, seOut,
  wreckOf, velOf, chipOf, fleck, trail, shotAng, TRAIL, scatter, flyLand,
  itemOn, nextArm, armList, walled, blockedAhead, landF, jumpBeat, VJUMP, turnTo, upRate, suitPilot, chasePilot,
  vOff, looseStep, vKind, foeShot, l2RoundEnergy, VLAND, landStop, harmEn, contactMe, suitContact,
  pxBoxes, enBoxes, boxAt, touchEn, touchPt, bodyHit, legHit, strike,
  felled, crashed, blastAdd, dropCount, shotBurst, BLAST, mapRect, perDue, legPose, viewOf, spill,
  shotGone, awayGone, L2SHIELD, L2DEVK, mapRects, regen, hurting, L2PLATES, L2DEVS, L2AT, L2MOBILE, l2Start, l2Original, l2Fit, tuneTo, bodyAt, wayTo,
  harmAlly, chaseWay, brakeAcc, haltX, carHaltX, leapReady, pathHits, inTerr, fieldY, pullPlan, clockOf, BURST, pxBox, armDmg,
  VCAR, carStep, shove, vFoot, armOf, shotDmg, gameUnits, inAir, LY_JUMP, VK_JUMP, L2K, L2BODY,
  B, G0, PXM, LY_PX, L2_PX, PSETS, setSuitHipX: v => { SUIT_HIPX = v; }, setWorld,
  setGravity, aside, shiftV, topple, setSolids, setEnemies, impulse, pushMe, bumpMe,
  knockMe, struck, touchMe, guardMul, shieldMeets, VBL, placeEn, airK, origG, atOrig, VWPN, LWPN,
  L2WPN, L2MSL_KG, launcher, lwRecoil, l2Arms, leynosArms, valkenArms, armsNext, armsPick,
  KITS, kitOf, armSe, kitJ, boxKind, zgAlloc, zgThrusters, wrap, thinAt,
  groundAt, groundRect, shelfAt, slopeOf, topOf, botOf, solidAt, getG: () => G, roofAt, newWorld, step, frame, clamp, rnd, dice, onLeg, planted,
  perFrame, heldPerFrame, chasePad, pacePad, paceTau, paceB, closeV, closeD, newCarry, hitEn, vAim, enBox, bodyBox,
  setGame, fullHp, hurt, loseJ, hpN, GAME_U, KINDS, MG,
  CANNON, DMGJ, setLoad, bareM, LARMOR, leynosFit, PDEF, VK_WALK,
  suitWorld, placeBody, LY_WALK, L2HEAT, GHBODY, ghSwing, ghRise, GHWPN, GHSHIELD, GHPLATE, GHVERN, ghWpn, ghArms, ghGear, ghEquip, ghHp, lureOf, markOf, eyeOf, firm, callFrom, callShot, casing, hurl, footPuff, clearField, dieStep, trunkM, subSlots, subTurns, subNext, origY,
};
if (typeof module !== 'undefined') module.exports = SIM;
