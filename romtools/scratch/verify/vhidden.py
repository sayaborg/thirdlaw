# ヴァルケン：画面の物（OBJ）が、印つきの地形（BG1）に隠れる点を数え、どの物の処理かに分ける（検証 411 章）
#  物の番号 3 は地形より前、2 以下は印つきの地形の後ろ。隠れる点では、画面の色が地形の色になっているかも確かめる（「画面で確か」の割合）
# 使い方：python3 -W ignore romtools/scratch/verify/vhidden.py 状態[,状態…] [フレーム数 600] [間 12] [画面を置く所]
import sys, struct, collections; sys.path[:0] = ['romtools']
import numpy as np
from PIL import Image
from emu import Emu
from snesgfx import parse2, obj_list, tile4
from bg import bgmap
e = Emu('v'); N, K = [int(a) for a in (sys.argv[2:4] + ['600', '12'][len(sys.argv[2:4]):])]; OUT = sys.argv[4] if len(sys.argv) > 4 else None
def dots(P, o, cache):
    """1 つの OBJ の、画面に出る色のある点（縦の列, 横の列）"""
    n = o['size'] // 8; Y, X = [], []; y0 = (o['y'] + 1) & 255; y0 -= 256 * (y0 >= 240)
    for ty in range(n):
        for tx in range(n):
            sx, sy = n - 1 - tx if o['hf'] else tx, n - 1 - ty if o['vf'] else ty; nm = o['name']; tn = (nm & 0x100) | ((nm + (sy << 4)) & 0xF0) | ((nm + sx) & 15); a = ((0x4000 + ((tn & 255) << 4) + (0x1000 if tn & 0x100 else 0)) & 0x7FFF) * 2
            if a not in cache: cache[a] = tile4(P['vram'], a) > 0
            t = cache[a]; t = t[:, ::-1] if o['hf'] else t; t = t[::-1] if o['vf'] else t; q, p = np.nonzero(t); Y.append(q + y0 + ty * 8); X.append(p + o['x'] + tx * 8)
    Y, X = np.concatenate(Y), np.concatenate(X); k = (Y >= 24) & (Y < 224) & (X >= 0) & (X < 256); return Y[k], X[k]
for st in sys.argv[1].split(','):
    e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); R = {}; shot = 0
    for f in range(N):
        e.data.memory.assign(0x7E14D4, '<u2', 232)
        if f % K == 0:
            s = e.save(); P = parse2(s); img, pri, r = bgmap(s, 0)[:3]; scr = np.array(e.em.get_screen())[:224, :256].astype(int); yy = (np.arange(224) + r['v'] + 1) % img.shape[0]; xx = (np.arange(256) + r['h']) % img.shape[1]; top = pri[yy][:, xx] == 2; col = img[yy][:, xx, :3].astype(int)
            m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]; S = lambda a: struct.unpack_from('<h', m, a)[0]; O = [(S(q + 0x22), S(q + 0x26), '自機' if q == 0x14CA else '%04X' % W(q)) for q in range(0x600, 0x1A00, 2) if q == 0x14CA or (W(q + 2) in (0x8283, 0x8483) and W(q) > 0x7FFF)]; cache = {}
            for o in obj_list(P, 3):
                if not -64 < o['x'] < 256 or 224 <= o['y'] < 240 - 32: continue
                y, x = dots(P, o, cache)
                if not len(y): continue
                cx, cy = o['x'] + o['size'] // 2, (o['y'] if o['y'] < 240 else o['y'] - 256) + o['size'] // 2; d = min(((abs(a - cx) + abs(b - cy), k) for a, b, k in O), default=(999, '?')); k = d[1] if d[0] < 48 else '不明'
                h = top[y, x]; q = R.setdefault((k, o['pri']), [0, 0, 0, 0]); q[0] += len(y); q[1] += int(h.sum()); q[3] += 1; q[2] += int((abs(scr[y[h], x[h]] - col[y[h], x[h]]).max(1) < 12).sum()) if h.any() else 0
        e.step((['RIGHT'] if f % 300 < 220 else ['LEFT']) + (['B'] if f % 90 < 45 else []) + ['Y'])
        if OUT and f in (N // 4, N // 2, N - 1): Image.fromarray(np.array(e.em.get_screen())).save('%s/h_%s_%d.png' % (OUT, st, f))
    print(st, '場面', m[0x19D0]); [print('   %s 優先 %d 点 %d 隠れた割合 %.2f 画面で確か %.2f' % (*k, q[0], q[1] / q[0], q[2] / max(1, q[1]))) for k, q in sorted(R.items(), key=lambda q: -q[1][1]) if q[0] > 150 and (q[1] > 40 or k[1] == 3)][:0]
