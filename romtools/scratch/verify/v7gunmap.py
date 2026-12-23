# ヴァルケン場面 7：斜めの砲（種類 2E、処理 $82:B7C3〜B7CD）を実機で壊し、書きかわる区画と当たりを、試作の行（vscenes の brk）と比べる（検証 410 章）
# 使い方：python3 -W ignore romtools/scratch/verify/v7gunmap.py [置き場]
import sys, json, re; sys.path[:0] = ['romtools']
import numpy as np
from PIL import Image
from emu import Emu
OUT = sys.argv[1] if len(sys.argv) > 1 else None; e = Emu('v'); D = 'assets/original/romdata/states/'
R = lambda: np.frombuffer(bytes(e.ram()[0x7E0000]), np.uint8); u = lambda r, a: int(r[a]) | int(r[a + 1]) << 8
def ids(r):
    W = u(r, 0x1A40) * 16; H = min(64, 0x3000 // max(1, W)); lo = r[0x12B92:0x12B92 + W * H].astype(int); hi = np.unpackbits(r[0x11312:0x11312 + W * H // 8]).astype(int); q = (lo + 256 * hi).reshape(H, W); return q, r[0x11112 + q]
for st in ('st_sc07_23', 'st_sc07_preboss', 'st_sc07_boss', 'st_s7_x', 'st_sc07_silo'):
    e.load(open(D + st + '.bin', 'rb').read()); e.run(1); seen = set(); hist = set(); top = last = 0
    for f in range(5000):
        e.data.memory.assign(0x7E14D4, '<u2', 232); r = R()
        if u(r, 0x19D0) & 255 != 7: break
        for a in range(0x1504, 0x1C00 - 0x3A, 0x3A):
            h = u(r, a)
            if 0xB7B7 <= h <= 0xB7CD and u(r, a + 2) == 0x8283 and a not in seen:
                x, y, cx, cy = u(r, a + 0x22), u(r, a + 0x26), u(r, 0x1C0), u(r, 0x1C2); x, y = [(v + 32768) % 65536 - 32768 for v in (x, y)]; sx = x
                if not -80 < sx < 330: continue
                seen.add(a); q0, t0 = ids(r); s0 = np.array(e.em.get_screen())
                e.data.memory.assign(0x7E0000 + a + 0xA, '<u2', 0xFFFF)
                for k in range(60): e.data.memory.assign(0x7E14D4, '<u2', 232); e.step([])
                r1 = R(); q1, t1 = ids(r1); ch = np.argwhere(q0 != q1); at = np.argwhere(t0 != t1)
                print(st, f, '処理 %04X' % h, '画面の横', x, '縦', y, '配置表の横', x + u(r, 0x19CC), 'カメラ', cx, cy, '通し', u(r, 0x19CC), '地図の幅', q0.shape[1] * 16, '書きかわったます（地図の px）', [(int(c) * 16, int(w) * 16) for w, c in ch][:8], '当たりの変わったます', len(at), flush=True)
                if OUT: Image.fromarray(np.hstack([s0, np.array(e.em.get_screen())])).save('%s/v7_%s_%d.png' % (OUT, st, x))
        x = u(r, 0x19CC); top, last = (x, f) if x > top else (top, last); st_ = f - last; e.step((['LEFT'] if st_ > 300 and st_ % 400 < 80 else ['RIGHT']) + (['B'] if f % 90 < 60 else []) + (['Y'] if f % 8 < 4 else []))
    print(st, 'f', f, '通し', u(R(), 0x19CC), 'カメラ', u(R(), 0x1C0), u(R(), 0x1C2), '砲', len(seen))
