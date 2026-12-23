# レイノス2：地形の絵の全体（bg/leynos2/map_m*.png）を、実機の画面と画素で比べる（検証 409 章）
#  地形の面は拡大して描かれる（VDP2 の回転の表の 1 点あたりの送り。ふだん 0.797、0.797 でない所もある）ので、地図の絵を同じ大きさに直してから、
#  全部のずれで重ね、地図の絵がある点のうち色が合う（3 色とも差 24 以内）割合がいちばん高い所を出す。割合の低い時は合わない色の組も出す
# 使い方：python3 romtools/scratch/verify/l2picmatch.py 絵の番号（m1・m2_z1 など） 状態[,状態…] [押すボタン] [置き場] [重なる地図の点の下限（少ない所で偶然合うのを防ぐ）]
import sys, gzip, collections, struct; sys.path[:0] = ['romtools']
import numpy as np
from PIL import Image
from saturn_emu import Sat
from leynos2_vdp2 import regs
from leynos2_vdp1 import parse
Image.MAX_IMAGE_PIXELS = None; mp, sts = sys.argv[1:3]; K = [k for k in (sys.argv[3] if len(sys.argv) > 3 else '').split('+') if k and k != '-']; OUT = sys.argv[4] if len(sys.argv) > 4 else None
MIN = int(sys.argv[5]) if len(sys.argv) > 5 else 6000; A = np.array(Image.open('assets/original/bg/leynos2/map_%s.png' % mp).convert('RGBA')); H, W = A.shape[:2]; e = Sat(); e.run(2); L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2)
def zoom():   # 画面の 1 点が地図の何 px か（横, 縦）。画面の撮った絵の 1 点は VDP2 の 1 点（352 点の左右を切った 330 点）
    b = bytes(e.save()); r = regs(b); by = parse(b)[1].byteswap().tobytes(); a = ((int(r[0xBC // 2]) & 7) << 16 | int(r[0xBE // 2]) & 0xFFFE) * 2; k = [struct.unpack_from('>i', by, (a + o) & 0x7FFFF)[0] / 65536 for o in (0x4C, 0x50, 0x44, 0x48)]
    return k[0], k[1], k[2], k[3]
def find(s, z):   # 地図を縦 2048・横 4096 ずつに分け、全部のずれで重ねる（色の差の 2 乗の平均がいちばん小さい所を、点で数え直す）
    best = None; hs, ws = s.shape[:2]; one = np.ones((hs, ws), np.float32); ss = (s ** 2).sum(2)
    for y0 in range(0, H, 1024):
        for x0 in range(0, W, 2048):
            B = A[y0:y0 + 1400, x0:x0 + 2560]
            if (B[..., 3] > 0).mean() < 0.01: continue
            q = B[(np.arange(int(B.shape[0] / z[1])) * z[1]).astype(int)][:, (np.arange(int(B.shape[1] / z[0])) * z[0]).astype(int)].astype(np.float32); h, w = n = q.shape[:2]; m = (q[..., 3] > 0).astype(np.float32)
            if h < hs or w < ws: continue
            G = lambda b: np.conj(np.fft.rfft2(b, n)); cr = lambda a, g: np.fft.irfft2(np.fft.rfft2(a) * g, n)[:h - hs + 1, :w - ws + 1]; g1 = G(one)
            cnt = cr(m, g1); r = cr((q[..., :3] ** 2).sum(2) * m, g1) - 2 * sum(cr(q[..., c] * m, G(s[..., c])) for c in range(3)) + cr(m, G(ss)); r = np.where(cnt > MIN, r / np.maximum(cnt, 1), 1e9)
            y, x = np.unravel_index(int(r.argmin()), r.shape); v = float(r[y, x])
            if best is None or v < best[0]: a = q[y:y + hs, x:x + ws]; o = a[..., 3] > 0; best = (v, x0 + x * z[0], y0 + y * z[1], int(o.sum()), a, o)
    if best is None: return None
    v, x, y, n, a, o = best; ok = np.abs(a[..., :3] - s).max(2) <= 24; return float(ok[o].mean()), round(x - 8 * z[0]), round(y - 24 * z[1]), n, a, o & ~ok, round((v / 3) ** .5, 1)
for st in sts.split(','):
    e.load(gzip.open('assets/original/romdata/states/leynos2/%s.st.gz' % st, 'rb').read()); e.run(1); top = None
    for f in range(240):
        e.step(K + (['A'] if f % 30 < 3 else []))
        if f not in (119, 239): continue
        s = np.array(e.img().convert('RGB')); s = s[24:200, 8:-8].astype(np.float32); wx, wy = L(0x0602F998), L(0x0602F99C); wx = wx - (1 << 32) if wx >> 31 else wx; wy = wy - (1 << 32) if wy >> 31 else wy
        z = zoom(); b = find(s, z)
        if b and (top is None or b[0] > top[0][0]): top = (b, f, wx, wy, z); im = s
    if not top: print(mp, st, '画面に地図の絵が無い'); continue
    b, f, wx, wy, z = top; print(mp, st, '合う割合 %.3f' % b[0], '地図の左上', b[1], b[2], '色の差の平均', b[6], '面の送り', round(z[2]), round(z[3]), '倍率 %.3f' % z[1], '点', b[3], 'f', f, '窓', wx, wy, flush=True)
    if b[0] < 0.9: c = collections.Counter((tuple(int(v) for v in b[4][y, x, :3]), tuple(int(v) for v in im[y, x])) for y, x in zip(*np.nonzero(b[5]))); print('   合わない色の組（絵→画面）', c.most_common(4))
    if OUT: Image.fromarray(np.hstack([im.astype(np.uint8), b[4][:, :, :3].astype(np.uint8)])).save('%s/l2_%s_%s.png' % (OUT, mp, st))
