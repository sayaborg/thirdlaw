#!/usr/bin/env python3
"""レイノス2 の自機の武器の表 L2WPN（src/sim.js）の行を、原作の武器の表の行と撃って測った結果から作る（段階 4-1 の後半）。
  python3 tools/make_l2wpn.py            -> 行を標準出力に（sim.js の「L2WPN の行」の所へ貼る）
  python3 tools/make_l2wpn.py --check    -> sim.js の今の行と同じかを確かめる（違えば 1 を返す）
もと：assets/original/romdata/leynos2/weapon_rows.json（表の行。解析 07）、weapon_fire.json（撃って測った。解析 49）。
決まり（どれも解析 43・49。プ＝表の値の式、実＝撃って測った）：
  cd    間（f）＝ 行の 22 バイト目 ＋ 1（プ。70 行で実と合う）
  rel   込め直し（f。最後の 1 発から次の 1 発まで）＝ 間 ＋ 21 バイト目 ＋ 1（プ）
  mag   弾倉 ＝ 語 4、res 予備の弾倉 ＝ 語 9（プ。1 回撃つと 1 減る。弾が何個出ても 1：実）
  z     画面の倍率の値 ＝ 37 バイト目 × 16（プ＋実。検証 296.1）。255 は「変えない」なので欄を持たない
  v     弾の速さ（px/f）＝ 語 12 ÷ 16（プ）
  sub：手に持たない武器（誘導弾と S-COBRA。検証 625.1。実：武器 27 種類を同じ枠に入れて確かめた）。手の武器を撃ちながら、別の入力で撃つ（sim.js の subSlots）
  誘導弾（k: 'ms'。プ＋実：検証 296.2・296.3、道具 l2pmsl.py）：押すたびに 1 回（hold 0）。角の単位は 1024 分の 1 周
    n 1 回の弾の数 ＝ 20 バイト目 ÷ 4（弾もこの数だけ減る）、cd ＝ 22 バイト目（符号つきの 1 バイト。負なら待ちなし）
    ang [1 発目, 次の弾ごとに足す角] ＝ 34・35 バイト目（符号つき）× 4。機体の向きの水平から、負が上。gap 弾ごとに下へずらす px ＝ 31 バイト目
    v 出たときの速さ・acc 1 f の増え ＝ 語 12 ÷ 16 ×（41 バイト目 × 16、44 バイト目）÷ 256。accAt 加速が始まる f ＝ 256 − 40 バイト目
    homeAt 追い始める f ＝ 256 − 36 バイト目（0 なら追わない）、turn 1 f に回る量 ＝ 45 バイト目
    種類 35（MSL.100-S）だけ：turn は弾ごとに 1〜64 の乱数、その量で回るのは 4 f に 1 f の割合（turnP）
    bank 弾の置き場：種類 3・24・25・26・28・29 は 'g'（物 20〜32 番）、ほかは欄なし（33〜80 番）。同時に出ていられる数は sim.js の L2BANK（プ。検証 295・298.1）〔訂正 試作 386〕前は MSL.100-S の行だけが数の限り cap を持っていた
    vmax 速さの上限（RL-V4 だけ。実：31 で止まる）
    〔訂正 試作 344〕前は「選んでいる枠」に行を書いて測った値（解析 49。原作の遊びでは通らない道）で、照準の向きへまっすぐ飛び、押し続けて撃てた
  run   1 回押すと続けて出る長さ（f）＝ 36 バイト目（間 cd より長い時だけ。プ＋実。検証 298.2）
  pow   1 回撃つごとに使う機体の力 ＝ 語 13（0 でない武器だけ。プ＋実。検証 298.5）
  stay  当たっても地形に入っても消えず、重なっている間は毎 f 傷を入れる（種類 21・34。プ＋実。検証 298.4）。wide：当たりの四角の半分の幅 [出てからの f まで, px] の並び（種類 21。プ）
  レーザー（k: 'la'。プ＋実：検証 296.4）：mag 力の満タン ＝ 語 4、use 線が出ている 1 f に減る量 ＝ 22 バイト目、fill 離している 1 f に戻る量 ＝ 16（プ＋実。表の値ではない）、
    pow 戻る 1 f に使う機体の力（計器の量）＝ 語 13 ÷ 256、chg 押してから線が出るまでの f（LASER）、pw 近の威力 1 つ
  bl    敵か地形に当たった後の爆発（sim.js の BLAST）。種類（1 バイト目）24・25・28・35 は 's'、3・26・29 は 'b'（検証 297.3。プ。長さの実測は 24〜26・35 だけ）。続く間は毎 f 遠の威力
  life  命（f）＝ 32 バイト目（プ。実の命と合う）
  pw    威力 近・中・遠 ＝ 語 19〜21（符号つき。プ）。傷は当たった時に的の装甲で数える：四捨五入((威力 × 係数 − 引く値) ÷ 10000)、0 より下は 0（プ：$06033088。sim.js の armDmg。検証 162 章）。
        誘導弾は境 bd を持たないので、じかに当たった時はいつも近（実：MSL.45-A で 348）。〔試作 297〕前は装甲の行 4（700・20000）で数えた傷を持っていた
  pt    弾の種類（装甲の表の列）＝ 4 バイト目の下 2 ビット（プ：解析 43、romtools/leynos2_damage.py）
  bd    近・中の境（弾が出てからのフレーム数）＝ 44・45 バイト目（プ）
  grpA  照準の速さの組 0〜31 ＝ 6 バイト目の下 5 ビット（0 の武器は欄を持たない）。組の速さは表 L2TURN（検証 310.2・632.2）。銃の回しにくさは sim.js の KITS.l2.iA が、組 0 との速さの比から出す
  kr    運動エネルギーの比 ＝ 語 19（近の威力）÷ MG-100 の 1000
  hold  押し続けて撃てるか（実。表のどの値かは読んでいない）
  n     1 回に出る弾の数（実）
  sp    弾のばらつき：['p', 幅] は向きと直角の速さ ±幅 px/f（向きの速さが変わらない武器）、['r', 幅] は向きを ±幅 度（実。測った最大。原作は乱数、試作は等しい間隔）
  shell 1 回撃つごとに、薬莢と見る小さい物を 1 つ出す（表 $06021438。検証 450.4。プ）
  grp   1 回の弾は同じ相手に 1 回だけ（散弾。実：SG-V20 の傷は 1 発で 1 回。解析 51）。同じ形の散弾（SG-V*）にも同じ決まりを使う【推定】
  back  粒の出る所が向きに沿ってばらける幅（px。実：SG-V20、解析 45）。同じ形の散弾にも同じ値【推定】
  PUNCH（k: 'pu'。プ＋実：検証 299.3・道具 l2punch2.py）：1 回押すと 1 回殴る。mag 回数の満タン ＝ 語 4、cd 腕を振る f、v 拳の進む速さ・life 拳の当たりの f・wide 当たりの広がり、fill 振っていない 1 f に戻る回数 ＝ 語 9 ÷ 2816（実：64 で 44 f に 1 回）、
    pow 戻る 1 f に使う機体の力 ＝ 語 13 × fill（1 回戻るのに語 13）、flat 水平にだけ出る
  seAt 音は押してから何 f 目か（実：番号 2 は 0、ほかは 4。romtools/scratch/verify/l2weaponsnd.py）。始めから持つ PUNCH（番号 2。種類 4。プ＋実：romtools/scratch/verify/l2vshield.py と同じ状態で測った。試作 447）：40 回きりで戻らない。押して lead f 目に拳が出て life f 続く。at 肩から前へ px、wide 当たりの半分の幅。番号 3 は PUNCH_1（前の名前は PUNCH）
  S-COBRA（k: 'op'。番号 7、種類 27。検証 299.4）：押すたびに出し入れする、機体の上に浮く 2 門の砲（sim.js の cobraArm）。use 出している 1 f に減る量、fill しまっている 1 f に戻る量 ＝ 語 9、rest 使い切ったあと待つ f、seek 的を選び直す f、seShot 砲の撃つ音
  SCREEN（k: 'sc'。プ＋実：検証 299.2）：押している間だけ装甲を上げる。mag 満タン ＝ 語 4、use 1 f に減る量、fill 使っていない 1 f に戻る量 ＝ 語 9、pow その f に使う機体の力 ＝ 語 13、arm 上げる装甲の番号 ＝ 語 19、rest 使い切ったあと選べない f（$0602E78C）
  lead  押してから弾が出るまでの f、その cd は次に押せるまでの f（G-SONIC。腕を振って衝撃波を飛ばす。実：18・35。表の式ではなく、腕を振る動きの長さ）
  thru・fan：敵を突き抜け、地形で消える弾と、その当たりの広がり（進む向きと直角の線の半分の長さ [出てからの f まで, px]）（G-SONIC。プ：$06021EB2・$060220E0。実：l2gguns.py）
入れない行：番号 4・5・62・73（5・62・73 は盾で、sim.js の L2SHIELD。4 は V-SHIELD：押している間、力のある限り傷を一切受けない。物理で説明できないので入れない【案】）。〔訂正 試作 447〕前は 2（PUNCH）と 7（S-COBRA）も外していた。〔訂正 試作 446〕前は 8〜10 も「名前が（?）の物」として外していた。名前は原作の装備の画面で確かめた（威力の数が行と合う。解析 07 の訂正）。〔訂正 試作 410〕PUNCH（3・70〜72）と SCREEN（6・63）も入れた。PUNCH の 4 行は名前が同じなので、70〜72 に番号を付けた（PUNCH_2〜4。回数と同じ数）【案】。〔訂正 試作 344〕59 MSL.100-S は「斉射の決まりが表の値と合わない」として入れていなかったが、検証 296.3 で合うと分かったので入れた。〔訂正 試作 345〕51〜54 のレーザーも入れた。
"""
import os, sys, json, struct, math, re
from collections import Counter
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, 'assets', 'original', 'romdata', 'leynos2')
R = json.load(open(os.path.join(D, 'weapon_rows.json'))); F = json.load(open(os.path.join(D, 'weapon_fire.json')))
SKIP = {4, 5, 62, 73}
LEAD = {8: (18, 35)}   # 番号 → 押してから弾が出るまで・次に押せるまで（実）
THRU = {31: [[2, 8], [8, 20], [999, 32]]}   # 種類 → 当たりの線の半分の長さ
KG = json.load(open(os.path.join(ROOT, 'assets/original/romdata/leynos2/weapon_kg.json')))   # 重さ（romtools/leynos2_weapon_kg.py。プ＋実）
POINTS = json.load(open(os.path.join(ROOT, 'assets/original/romdata/leynos2/weapon_power.json')))   # 出撃に必要な WEAPON
NAME = {2: 'PUNCH', 3: 'PUNCH_1', 7: 'S-COBRA', 8: 'G-SONIC', 9: 'G-SHOT', 10: 'G-CANNON', 70: 'PUNCH_2', 71: 'PUNCH_3', 72: 'PUNCH_4'}
MISSILE = {24, 25, 26, 35}   # 誘導弾の種類（行の 1 バイト目。撃つ処理 $0602E790 が選びかえずに出す種類。検証 296.2）
SHELL = {2, 6, 7, 8, 9, 16, 17, 18, 19, 20, 32}   # 撃つと薬莢と見る小さい物を出す種類（表 $06021438。プ。sim.js の L2CASE）
STAY = {21: [[6, 10], [12, 12], [999, 16]], 34: None}   # 消えない弾：種類 → 当たりの広がり（検証 298.4）
LASER = {51: 22, 52: 27, 53: 27, 54: 27}   # レーザー：番号 → 押してから線が出るまでの f（実。検証 296.4。表のどの値かは読んでいない）
BEAM = {51: 10, 52: 20, 53: 90, 54: 90}   # 光の線の絵（romtools/leynos2_laser.py --pics。試作 425）
BLAST = {24: 's', 25: 's', 28: 's', 35: 's', 3: 'b', 26: 'b', 29: 'b'}   # 当たった後の爆発の大きさ（検証 297.3）
BANK = {3, 24, 25, 26, 28, 29}   # 弾の置き場が 20〜32 番の種類（検証 295・298.1）
# 弾の絵（romtools/leynos2_shot_art.py）：種類 → 絵の番号。台本の同じ所へ移る種類は 1 つの絵（28・29 は 3、35 は 24）。拳は弾の絵を持たない。レーザー（22・23・30）は下の BEAM
ART = {**{k: k for k in (2, 3, 6, 7, 8, 9, 13, 14, 15, 16, 17, 18, 19, 20, 21, 24, 25, 26, 31, 32, 33, 34)}, 28: 3, 29: 3, 35: 24}
# 弾が当たった火花 [体, 地形]（$06023426・$060235F0。romtools/leynos2_shot_art.py の l2h…。試作 539）。無い種類は、当たっても火花が出ない（爆発する弾は爆発だけ）
FX = {**{k: ['l2hs', 'l2ha'] for k in (2, 6, 9, 18)}, **{k: ['l2hs', 'l2hm'] for k in (7, 16, 19)}, **{k: ['l2hb', 'l2hc'] for k in (8, 17, 20, 32)}, **{k: ['l2hz', 'l2hz'] for k in (13, 14, 15, 33)}, 31: ['l2hq', 'l2hq']}
def s8(v): return v - 256 if v >= 128 else v
def mode(xs): return Counter(xs).most_common(1)[0][0] if xs else None
def sgn(p): return p - 65536 if p >= 32768 else p
def fmt(x): return ("'%s'" % x) if isinstance(x, str) else ('%.5f' % x).rstrip('0').rstrip('.') if isinstance(x, float) else str(x)
# 撃つ音の番号（武器の名前の頭ごと。撃って、音の頼みを見た。検証 401.1・試作 439。実）。誘導弾（MSL・RL）は X・Y の口で撃った時の音（B の口では鳴らないが、ふつうの遊びでは持たない口。検証 519.2）。レーザーは線が出ている間、鳴り続ける
SE = {'PUNCH_': 'a4', 'PUNCH': '83', 'S-COBRA': '16', 'G-SONIC': '75', 'G-SHOT': '90', 'G-CANNON': '8d', 'SCREEN': '82', 'MG': '90', 'GG': '89', 'SG': '8f', 'ASR': '8e', 'PR': '8d', 'L-': '74', 'NPM': '8c', 'G-VIPER': '8c', 'A1': '8b', 'C1': '8b', 'C2': '8b', 'D4': '8b', 'GL': '8b', 'MSL': '8a', 'RL': '8a'}
SEGAP = {'NPM': 12, 'G-VIPER': 12, 'GG-9044': 5, 'GG-9144F': 5, 'GG-XR1': 5}   # 連射の間、弾とは別の拍子で鳴る音の間 f（検証 415.3。実。ほかは 1 発ごと）
# 敵に当てた音の番号（当たった処理 $06021DE0 が種類ごとに選ぶ。検証 401.3 の続き、試作 458。プ、爆発の物は実も）：無ければ体に当たるふつうの音（sim.js の 'body'）、'' は鳴らない。
#  $94・$95・$92・$97 は、敵の爆発 $05・$07 と、$92、体に当たる $04 と同じ音（表 $06005344 の音の番号が同じで、優先の順だけ違う。録って同じと確かめた）。爆発する種類は、音も爆発の行（sim.js の BLAST）が持つ
SEH = {4: '92', 5: '92', 21: '', 31: '', 34: '', **{k: '' for k in BLAST}}
def line(k, o):
    nm = NAME.get(k) or F[str(k)]['name']; se = next((v for q, v in SE.items() if nm.startswith(q)), None)
    if se: o['se'] = se
    g = next((v for q, v in SEGAP.items() if nm.startswith(q)), None)
    if g: o['seGap'] = g
    t = R[str(k)][0] & 255
    if os.path.exists(os.path.join(ROOT, 'assets/original/sprites/leynos2/body/gun_%02x.png' % t)): o['gun'] = '%02x' % t   # 手に持つ絵のある種類（romtools/leynos2_body_art.py）
    if t in SEH: o['seH'] = SEH[t]
    if t in FX: o['fx'] = FX[t]
    if os.path.exists(os.path.join(ROOT, 'assets/original/sprites/shots/l2m%02X_rot.png' % ART.get(t, 0))): o['lit'] = 'l2m%02X' % ART[t]   # 銃口の光の絵のある種類（romtools/leynos2_shot_art.py --muz。試作 538）
    o['kg'] = KG[str(k)]
    o['points'] = POINTS[str(k)]
    keys = ['k', 'kg', 'points', 'sub', 'se', 'seAt', 'seGap', 'seShot', 'seH', 'z', 'grpA', 'hold', 'lead', 'cd', 'run', 'n', 'chg', 'mag', 'use', 'fill', 'pow', 'arm', 'rest', 'seek', 'res', 'rel', 'ang', 'gap', 'at', 'v', 'acc', 'accAt', 'vmax', 'homeAt', 'turn', 'turnP', 'bank', 'life', 'flat', 'art', 'pw', 'pt', 'bl', 'stay', 'wide', 'thru', 'fan', 'bd', 'kr', 'sp', 'grp', 'back', 'shell', 'gun', 'lit', 'litGap', 'fx']
    body = ', '.join('%s: %s' % (q, json.dumps(o[q]).replace('"', "'") if isinstance(o[q], list) else fmt(o[q])) for q in keys if q in o)
    return "  '%s': { %s }," % (nm, body)
def row(k):
    w = R[str(k)]; b = b''.join(struct.pack('>H', v) for v in w)
    if k == 2: return line(k, {'k': 'pu', 'seAt': 0, 'lead': 13, 'cd': 36, 'mag': w[4], 'res': 0, 'rel': 0, 'at': 20, 'v': 1, 'life': 12, 'flat': 1, 'pw': [w[19], w[20], w[21]], 'pt': b[4] & 3, 'wide': [[999, 20]]})
    if b[1] == 27: return line(k, {'k': 'op', 'sub': 1, 'seShot': '21', 'mag': w[4], 'use': 4, 'fill': w[9], 'rest': 90, 'seek': 32, 'res': 0, 'rel': 0, 'v': 10.0, 'life': 45, 'art': 'l2e5own', 'pw': [5033, 3366, 983], 'pt': 1, 'bd': [3, 41], 'kr': 5.033})   # 弾は敵の弾の記録 19（$06039268）
    if b[1] == 5: return line(k, {'k': 'pu', 'seAt': 4, 'cd': 36, 'mag': w[4], 'fill': w[9] / 2816, 'pow': w[13] * w[9] / 2816, 'res': 0, 'rel': 0, 'v': 3.2, 'life': 18, 'flat': 1, 'pw': [w[19], w[20], w[21]], 'pt': b[4] & 3, 'wide': [[999, 8]]})
    if b[1] == 12: return line(k, {'k': 'sc', 'mag': w[4], 'use': 1, 'fill': w[9], 'pow': w[13], 'arm': w[19], 'rest': 40, 'res': 0, 'rel': 0})
    m = F[str(k)]['modes']
    hold = m['hold']['shots'] >= 3; src = m['hold'] if hold else m['(4, 2)']
    n = mode([p for p in src['per_shot'] if p]) or 1
    cd = b[22] + 1; mag = w[4]; res = w[9]; rel = cd + b[21] + 1 if res else 0
    pw = [sgn(w[19]), sgn(w[20]), sgn(w[21])]; o = {'hold': int(hold), 'cd': cd, 'n': n, 'mag': mag, 'res': res, 'rel': rel}
    fs = [x for mm in m.values() for x in mm['first_shot'] if 'v0' in x]
    if k in LASER:
        o = {'k': 'la', 'mag': mag, 'use': b[22], 'fill': 16, 'pow': w[13] / 256, 'chg': LASER[k], 'pw': [pw[0]] * 3}
    elif b[1] in MISSILE:
        n = b[20] // 4; S = w[12] / 16; salvo = b[1] == 35
        o.update({'k': 'ms', 'sub': 1, 'hold': 0, 'cd': max(0, s8(b[22])), 'n': n, 'ang': [s8(b[34]) * 4, s8(b[35]) * 4], 'v': S * b[41] * 16 / 256, 'acc': S * b[44] / 256, 'accAt': 256 - b[40], 'life': b[32], 'pw': pw})
        if b[31]: o['gap'] = b[31]
        if b[36]: o.update({'homeAt': 256 - b[36], 'turn': 64 if salvo else b[45]})
        if salvo: o['turnP'] = 0.25
        if F[str(k)]['name'] == 'RL-V4': o['vmax'] = round(max(x['speed_max'] for x in fs), 4)   # 実：31 で止まる
    else:
        if b[36] > cd: o['run'] = b[36]
        if w[13]: o['pow'] = w[13]
        if b[1] in SHELL: o['shell'] = 1
        if b[1] in STAY:
            o['stay'] = 1
            if STAY[b[1]]: o['wide'] = STAY[b[1]]
        if k in LEAD: o['lead'], o['cd'] = LEAD[k]
        if b[1] in THRU: o.update({'thru': 1, 'fan': THRU[b[1]]})
        v = w[12] / 16; o.update({'k': 'gun', 'v': v, 'life': b[32], 'pw': pw, 'bd': [b[44], b[45]]})
        if n > 1 and fs:
            vy = max(abs(x['v0'][1]) for x in fs); vx = [x['v0'][0] for x in fs]
            if vy > 1:   # 1 px/f より小さい上下は、照準（AUTO）が近くの敵へ向けたぶん（解析 49 の 2-1）。ばらつきではない
                if max(vx) - min(vx) < 0.01: o['sp'] = ['p', vy]
                else: o['sp'] = ['r', round(max(abs(x['deg0']) for x in fs), 1)]
        if F[str(k)]['name'].startswith('SG-'): o.update({'grp': 1, 'back': 15})
        if k == 10: o['grp'] = 1   # 実：同じ f に 6 粒が当たっても、傷は 1 粒分（l2gguns.py）
    if b[1] in BLAST: o['bl'] = BLAST[b[1]]
    if b[1] in ART: o['art'] = 'l2w%02X' % ART[b[1]]
    if k in BEAM: o['art'] = 'l2la%02d' % BEAM[k]
    if b[1] in BANK: o['bank'] = 'g'
    if b[5] > cd: o['litGap'] = b[5]   # 銃口の光を出し直すまでの f（撃つ間より長い武器だけ。検証 628.3。プ）
    if b[37] != 255: o['z'] = b[37] * 16
    if b[6] & 31: o['grpA'] = b[6] & 31
    o['pt'] = b[4] & 3
    if o['k'] != 'la': o['kr'] = round(sgn(w[19]) / 1000, 4)
    return line(k, o)
def lines(): return [row(k) for k in sorted({2, *map(int, F)}) if k not in SKIP]
if __name__ == '__main__':
    L = lines()
    if '--check' in sys.argv:
        s = open(os.path.join(ROOT, 'src', 'sim.js'), encoding='utf-8').read()
        a = s.index('// L2WPN の行（tools/make_l2wpn.py が作る）'); b = s.index('// L2WPN の行ここまで')
        cur = [ln for ln in s[a:b].split('\n')[1:] if ln.strip()]
        ok = cur == L; print('同じ' if ok else '違う'); sys.exit(0 if ok else 1)
    print('\n'.join(L))
