# レイノス2：地形の絵の全体（bg/leynos2/map_m*.png）を、その時の画面の地形の面（VDP2 の RBG0。VRAM と色の表から描いた物）と点ごとに比べる（検証 409 章）
#  画面に見えている 281×191 px ほどの範囲を、絵の中の 512 px の倍数ずらした所と比べ、形（透明か）と明るさの並びがいちばん合う所を選び、色の同じ割合を出す
# 使い方：python3 romtools/scratch/verify/l2layerpic.py 絵の番号 状態[,状態…] [置き場]
import sys, gzip, collections, struct; sys.path[:0] = ['romtools']
import numpy as np
from PIL import Image
from saturn_emu import Sat
from leynos2_vdp2 import regs, layer
from leynos2_vdp1 import parse
Image.MAX_IMAGE_PIXELS = None; mp, sts = sys.argv[1:3]; OUT = sys.argv[3] if len(sys.argv) > 3 else None
A = np.array(Image.open('assets/original/bg/leynos2/map_%s.png' % mp).convert('RGBA')); H, W = A.shape[:2]; e = Sat(); e.run(2)
for st in sts.split(','):
    e.load(gzip.open('assets/original/romdata/states/leynos2/%s.st.gz' % st, 'rb').read()); e.run(8); b = bytes(e.save()); r = regs(b); by = parse(b)[1].byteswap().tobytes()
    a = ((int(r[0xBC // 2]) & 7) << 16 | int(r[0xBE // 2]) & 0xFFFE) * 2; mx, my, kx, ky = [struct.unpack_from('>i', by, (a + o) & 0x7FFFF)[0] / 65536 for o in (0x44, 0x48, 0x4C, 0x50)]
    R = np.array(layer(b, 'rbg0')[0]); w, h = int(352 * kx), int(240 * ky); Y, X = np.arange(int(my), int(my) + h), np.arange(int(mx), int(mx) + w); V = R[Y % R.shape[0]][:, X % R.shape[1]].astype(int); vo = V[..., 3] > 0; res = []
    if vo.mean() < 0.02: print(mp, st, '画面に地形の面が無い'); continue
    for j in range(H // 512):
        for i in range(W // 512):
            q = A[(Y + 512 * j) % H][:, (X + 512 * i) % W].astype(int); o = q[..., 3] > 0; both = o & vo
            if both.sum() < 500: continue
            g, k = V[both][:, :3].sum(1), q[both][:, :3].sum(1); c = np.corrcoef(g, k)[0, 1] if g.std() and k.std() else 0; res.append((round(float((o == vo).mean()) * float(c), 3), round(float((o == vo).mean()), 3), round(float(c), 3), round(float((V[both] == q[both]).all(1).mean()), 3), (X[0] + 512 * i) % W, (Y[0] + 512 * j) % H, i, j))
    res.sort(reverse=True); print(mp, st, '面の送り', round(mx), round(my), '倍率 %.3f' % kx, '点', int(vo.sum()), '［形×明るさ, 形の一致, 明るさの相関, 色の同じ割合, 絵の左上］', res[0][:6] if res else None, '次', res[1][:4] if len(res) > 1 else None, flush=True)
    if res:
        i, j = res[0][6:]; q = A[(Y + 512 * j) % H][:, (X + 512 * i) % W]; both = (q[..., 3] > 0) & vo; d = both & (q[..., :3].astype(int) != V[..., :3]).any(2)
        if d.sum() > 50: print('   ちがう色（絵→面）', collections.Counter((tuple(int(v) for v in q[y, x, :3]), tuple(int(v) for v in V[y, x, :3])) for y, x in zip(*np.nonzero(d))).most_common(4))
        if OUT: Image.fromarray(np.hstack([V[..., :3].astype(np.uint8), q[..., :3]])).save('%s/lay_%s_%s.png' % (OUT, mp, st))
