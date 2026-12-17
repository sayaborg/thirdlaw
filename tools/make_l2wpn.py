#!/usr/bin/env python3
"""レイノス2 の自機の武器の表 L2WPN（src/sim.js）の行を、原作の武器の表の行と撃って測った結果から作る（段階 4-1 の後半）。
  python3 tools/make_l2wpn.py            -> 行を標準出力に（sim.js の「L2WPN の行」の所へ貼る）
  python3 tools/make_l2wpn.py --check    -> sim.js の今の行と同じかを確かめる（違えば 1 を返す）
もと：assets/original/romdata/leynos2/weapon_rows.json（表の行。解析 07）、weapon_fire.json（撃って測った。解析 49）。
決まり（どれも解析 43・49。プ＝表の値の式、実＝撃って測った）：
  cd    間（f）＝ 行の 22 バイト目 ＋ 1（プ。70 行で実と合う）
  rel   込め直し（f。最後の 1 発から次の 1 発まで）＝ 間 ＋ 21 バイト目 ＋ 1（プ）
  mag   弾倉 ＝ 語 4、res 予備の弾倉 ＝ 語 9（プ。1 回撃つと 1 減る。弾が何個出ても 1：実）
  v     弾の速さ（px/f）＝ 語 12 ÷ 16（プ）。ミサイルは測った出たときの速さ v と、毎フレームの速さの増え acc（測った最後の 10 フレームの傾き）
  life  命（f）＝ 32 バイト目（プ。実の命と合う）
  pw    威力 近・中・遠 ＝ 語 19〜21（符号つき。プ）。傷は当たった時に的の装甲で数える：四捨五入((威力 × 係数 − 引く値) ÷ 10000)、0 より下は 0（プ：$06033088。sim.js の armDmg。検証 162 章）。
        ミサイルは当たったときいつも近（実：MSL.45-A で 348）。〔試作 297〕前は装甲の行 4（700・20000）で数えた傷を持っていた
  pt    弾の種類（装甲の表の列）＝ 4 バイト目の下 2 ビット（プ：解析 43、romtools/leynos2_damage.py）
  bd    近・中の境（弾が出てからのフレーム数）＝ 44・45 バイト目（プ）
  kr    運動エネルギーの比 ＝ 語 19（近の威力）÷ MG-100 の 1000
  hold  押し続けて撃てるか（実。表のどの値かは読んでいない）
  n     1 回に出る弾の数（実）
  sp    弾のばらつき：['p', 幅] は向きと直角の速さ ±幅 px/f（向きの速さが変わらない武器）、['r', 幅] は向きを ±幅 度（実。測った最大。原作は乱数、試作は等しい間隔）
  grp   1 回の弾は同じ相手に 1 回だけ（散弾。実：SG-V20 の傷は 1 発で 1 回。解析 51）。同じ形の散弾（SG-V*）にも同じ決まりを使う【推定】
  back  粒の出る所が向きに沿ってばらける幅（px。実：SG-V20、解析 45）。同じ形の散弾にも同じ値【推定】
入れない行：番号 2〜10・62・63・70〜73（武器の選ぶ一覧の外の行。解析 07 の 1 章の注。拳・盾・スクリーンと、名前が（?）の 3 つ。8〜10 は間が表の式と合わない）、51〜54（レーザー。光の線は別の作り）、59 MSL.100-S（斉射の決まりが表の値と合わない。解析 49 の 2 章）。
"""
import os, sys, json, struct, math, re
from collections import Counter
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, 'assets', 'original', 'romdata', 'leynos2')
R = json.load(open(os.path.join(D, 'weapon_rows.json'))); F = json.load(open(os.path.join(D, 'weapon_fire.json')))
SKIP = {2, 3, 4, 5, 6, 7, 8, 9, 10, 62, 63, 70, 71, 72, 73, 51, 52, 53, 54, 59}
MISSILE = {41, 42, 43, 44, 45, 46, 60}   # 止まった所から速くなる弾（実：出たときの速さが 1 px/f 未満）
def mode(xs): return Counter(xs).most_common(1)[0][0] if xs else None
def sgn(p): return p - 65536 if p >= 32768 else p
def fmt(x): return ("'%s'" % x) if isinstance(x, str) else ('%.4f' % x).rstrip('0').rstrip('.') if isinstance(x, float) else str(x)
def row(k):
    w = R[str(k)]; b = b''.join(struct.pack('>H', v) for v in w); m = F[str(k)]['modes']
    hold = m['hold']['shots'] >= 3; src = m['hold'] if hold else m['(4, 2)']
    n = mode([p for p in src['per_shot'] if p]) or 1
    cd = b[22] + 1; mag = w[4]; res = w[9]; rel = cd + b[21] + 1 if res else 0
    pw = [sgn(w[19]), sgn(w[20]), sgn(w[21])]; o = {'hold': int(hold), 'cd': cd, 'n': n, 'mag': mag, 'res': res, 'rel': rel}
    fs = [x for mm in m.values() for x in mm['first_shot'] if 'v0' in x]
    if k in MISSILE:
        sh = [x for x in fs if 'vs' in x][0]; sp = [math.hypot(*v) for v in sh['vs']]; t = sp[-10:]
        acc = sum((t[i + 1] - t[i]) for i in range(len(t) - 1)) / (len(t) - 1)
        o.update({'k': 'ms', 'v': round(sp[0], 4), 'acc': round(acc, 4), 'life': b[32], 'pw': [pw[0]] * 3})
        if F[str(k)]['name'] == 'RL-V4': o['vmax'] = round(max(x['speed_max'] for x in fs), 4)   # 実：31 で止まる
    else:
        v = w[12] / 16; o.update({'k': 'gun', 'v': v, 'life': b[32], 'pw': pw, 'bd': [b[44], b[45]]})
        if n > 1 and fs:
            vy = max(abs(x['v0'][1]) for x in fs); vx = [x['v0'][0] for x in fs]
            if vy > 1:   # 1 px/f より小さい上下は、照準（AUTO）が近くの敵へ向けたぶん（解析 49 の 2-1）。ばらつきではない
                if max(vx) - min(vx) < 0.01: o['sp'] = ['p', vy]
                else: o['sp'] = ['r', round(max(abs(x['deg0']) for x in fs), 1)]
        if F[str(k)]['name'].startswith('SG-'): o.update({'grp': 1, 'back': 15})
    o['pt'] = b[4] & 3; o['kr'] = round(sgn(w[19]) / 1000, 4)
    keys = ['k', 'hold', 'cd', 'n', 'mag', 'res', 'rel', 'v', 'acc', 'vmax', 'life', 'pw', 'pt', 'bd', 'kr', 'sp', 'grp', 'back']
    body = ', '.join('%s: %s' % (q, json.dumps(o[q]).replace('"', "'") if isinstance(o[q], list) else fmt(o[q])) for q in keys if q in o)
    return "  '%s': { %s }," % (F[str(k)]['name'], body)
def lines(): return [row(k) for k in sorted(map(int, F)) if k not in SKIP]
if __name__ == '__main__':
    L = lines()
    if '--check' in sys.argv:
        s = open(os.path.join(ROOT, 'src', 'sim.js'), encoding='utf-8').read()
        a = s.index('// L2WPN の行（tools/make_l2wpn.py が作る）'); b = s.index('// L2WPN の行ここまで')
        cur = [ln for ln in s[a:b].split('\n')[1:] if ln.strip()]
        ok = cur == L; print('同じ' if ok else '違う'); sys.exit(0 if ok else 1)
    print('\n'.join(L))
