"""レイノス2：遠くの景色（背景の面 NBG0）の全体の絵と、送りの割合を取り出す。
絵：主記憶の地図（1 枚目）を背景の絵の記憶で描く（leynos2_vdp2.fullmap）。同じ絵のくり返しは 1 周りに切りつめる（描く側が上下左右にくり返す）。
送り：$06030EC8 が、軸（画面の横 160・縦 160 px の点）の座標に割合をかけて面の位置にする（$06031070）。割合は主記憶 $0602F980 の 4 バイト
 [横のかける数, 横の割る数, 縦のかける数, 縦の割る数]（かける数が 0 なら割る。両方 0 なら 1 倍）。任務のデータ $002A003C から写る。
手前か：任務のデータ $002A0024（面の優先度の設定 PRINA の上のバイト。4＝物より手前、2＝地形より奥）。
使い方: python3 romtools/leynos2_far.py 状態のフォルダ（l2_begin_m1〜m7.st。リポジトリの状態ファイルを展開した物） → assets/original/bg/leynos2/far_m<N>.png（同じ絵は 1 枚）・assets/original/romdata/leynos2/far.json"""
import json, os, struct, sys
import numpy as np
from PIL import Image
from leynos2_vdp2 import fullmap

def ram(b, name):
    i = b.find(bytes([len(name)]) + name); n = struct.unpack('<I', b[i + 1 + len(name):i + 5 + len(name)])[0]
    return np.frombuffer(b[i + 5 + len(name):i + 5 + len(name) + n], '<u2').byteswap().tobytes()

def period(a, axis):
    """絵 a が axis の向きに同じ絵をくり返す、いちばん短い長さ（16 px 刻み。くり返さなければ全体）"""
    a = np.moveaxis(a, axis, 0); n = len(a)
    return next((p for p in range(16, n, 16) if n % p == 0 and (a[p:] == a[:-p]).all()), n)

def main(folder):
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original'); out = {}
    pics = {}   # 絵の中身 → 名前（任務 5〜7 は同じ絵なので 1 枚だけ持つ）
    for m in range(1, 8):
        b = open(os.path.join(folder, 'l2_begin_m%d.st' % m), 'rb').read(); hi, lo = ram(b, b'WorkRAMH'), ram(b, b'WorkRAML')
        a = np.array(fullmap(b, 0, 0x30)); a = a[:period(a, 0), :period(a, 1)]; key = (a.shape, a.tobytes())
        if key not in pics: pics[key] = 'm%d' % m; Image.fromarray(a).save(os.path.join(root, 'bg', 'leynos2', 'far_m%d.png' % m), optimize=True)
        r = hi[0x2F980:0x2F984]; rate = lambda q: q[0] or (1 / q[1] if q[1] else 1)
        out[m] = {'pic': pics[key], 'rate': [rate(r[0:2]), rate(r[2:4])], 'front': lo[0xA0024] > 2}; print(m, a.shape, out[m])
    json.dump(out, open(os.path.join(root, 'romdata', 'leynos2', 'far.json'), 'w'), indent=1)
if __name__ == '__main__': main(sys.argv[1])
