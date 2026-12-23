# レイノス2：地形の面のうち、点ごとの優先で物より手前に出る点（色の番号の下 4 ビットが SFCODE の組に入る点）を、地図の全体（主記憶の地図）で数える（検証 411 章）
#  SFCODE の下 8 ビット（組 A）の n 番目が 1 なら、下 4 ビットが 2n・2n+1 の色が手前（優先 2 → 3。物は 2）。使い方：python3 romtools/scratch/verify/l2frontmap.py 状態[,…] [絵を置く所]
import sys, gzip, struct; sys.path[:0] = ['romtools']
import numpy as np
from PIL import Image
from leynos2_vdp1 import parse
from leynos2_vdp2 import regs
from leynos2_col import layer as maplayer
from leynos2_far import ram
def front(b, code):
    v1, v2, cram = parse(b); r = regs(b); by = v2.byteswap().tobytes(); W, H, d = maplayer(ram(b, b'WorkRAML') + ram(b, b'WorkRAMH'), 1); scn = int(r[0x38 // 2]) & 0x1F; big = bool(int(r[0x38 // 2]) & 0x4000); ws = np.frombuffer(d, '>u2').reshape(H, W); out = np.zeros((H * 16, W * 16), np.uint8); C = {}
    for cy, cx in zip(*np.nonzero(ws)):
        w = int(ws[cy, cx])
        if w not in C:
            cn = ((w & 0xFFF) << 2) | (scn & 3) | ((scn & 0x10) << 10) if big else ((w & 0x3FF) << 2) | (scn & 3) | ((scn & 0x1C) << 10); t = np.zeros((16, 16), np.uint8)
            for i in range(4): a = (cn * 0x20 + i * 64) & 0x7FFFF; t[i // 2 * 8:i // 2 * 8 + 8, i % 2 * 8:i % 2 * 8 + 8] = np.frombuffer(by[a:a + 64], np.uint8).reshape(8, 8)
            if not big and w & 0x400: t = t[:, ::-1]
            if not big and w & 0x800: t = t[::-1]
            C[w] = np.where(t == 0, 0, 1 + (code >> ((t & 15) >> 1) & 1))
        out[cy * 16:cy * 16 + 16, cx * 16:cx * 16 + 16] = C[w]
    return out
if __name__ == '__main__':
    for st in sys.argv[1].split(','):
        b = gzip.open('assets/original/romdata/states/leynos2/%s.st.gz' % st, 'rb').read(); code = int(regs(b)[0x26 // 2]) & 0xFF; o = front(b, code); n = (o == 2).sum(); ys, xs = np.nonzero(o == 2)
        print(st, 'SFCODE %02X' % code, '地図', o.shape[::-1], '絵のある点', int((o > 0).sum()), '手前の点', int(n), '割合 %.3f' % (n / max(1, (o > 0).sum())), *(['横', int(xs.min()), int(xs.max()), '縦', int(ys.min()), int(ys.max())] if n else []))
        if len(sys.argv) > 2 and n: h, x = np.histogram(xs, bins=range(0, o.shape[1] + 512, 512)); i = int(h.argmax()) * 512; sel = (xs >= i) & (xs < i + 512); y = max(0, int(np.median(ys[sel])) - 256); q = o[y:y + 512, i:i + 512]; Image.fromarray(np.array([[0, 0, 0], [70, 80, 100], [255, 210, 80]], np.uint8)[q]).save('%s/f_%s.png' % (sys.argv[2], st)); print('   見本の左上', i, y)
