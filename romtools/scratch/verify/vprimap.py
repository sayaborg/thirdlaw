# ヴァルケン：地図のますのうち「物の手前に出る印」（面の絵の優先の印）の付いた物を数え、当たりの種類ごとに分ける。画面の物（OAM）の優先の番号も数える（検証 411 章）
#  画面の部品の決まり（方式 1）：奥から BG2 → BG1 → 物 2 → BG2 の印つき → BG1 の印つき → 物 3。だから、物の番号が 2 以下なら、印つきのますの後ろに隠れる
# 使い方：python3 -W ignore romtools/scratch/verify/vprimap.py 状態[,状態…]
import sys, struct, collections; sys.path[:0] = ['romtools']
import numpy as np
from emu import Emu
from snesgfx import blocks
from blk import blocktable
from bg import regs, tile4
from snesgfx import OAM_OFF
e = Emu('v'); u = lambda r, a: int(r[a]) | int(r[a + 1]) << 8
for st in sys.argv[1].split(','):
    e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); e.run(3); s = e.save(); b = blocks(s); P = b['PPU']; V = b['VRA']; R, mode = regs(P); r = np.frombuffer(bytes(e.ram()[0x7E0000]), np.uint8)
    W = u(r, 0x1A40); W *= 16; blank = {}
    def empty(t):
        if t not in blank: a = ((R[0]['nb'] + t * 16) & 0x7FFF) * 2; blank[t] = not any(V[a:a + 32])
        return blank[t]
    O = P[OAM_OFF:OAM_OFF + 544]; ob = collections.Counter((O[i * 4 + 3] >> 4) & 3 for i in range(128) if O[i * 4 + 1] < 224)
    scr = collections.Counter()
    for k in (0, 1):
        q = R[k]
        for i in range(0x400 * (4 if q['scs'] == 3 else 2 if q['scs'] else 1)):
            a = ((q['sc'] + i) & 0x7FFF) * 2; w = V[a] | V[a + 1] << 8; t = w & 0x3FF; c = ((q['nb'] + t * 16) & 0x7FFF) * 2
            if w & 0x2000: scr['BG%d 印つき' % (k + 1), '絵あり' if any(V[c:c + 32]) else '空'] += 1
            else: scr['BG%d 印なし' % (k + 1), '絵あり' if any(V[c:c + 32]) else '空'] += 1
    H = max(1, min(0x3000 // max(1, W), 64)); lo = r[0x12B92:0x12B92 + W * H].astype(int) if len(r) > 0x12000 else None
    m = np.frombuffer(b['RAM'], np.uint8); m = m if len(m) >= 0x20000 else np.frombuffer(bytes(e.ram()[0x7E0000]), np.uint8); lo = m[0x12B92:0x12B92 + W * H].astype(int); hi = np.unpackbits(m[0x11312:0x11312 + W * H // 8]).astype(int); n = min(len(lo), len(hi)); q = lo[:n] + 256 * hi[:n]
    T = blocktable(bytes(m)); front = np.array([any(w & 0x2000 and not empty(w & 0x3FF) for w in t) for t in T]); at = m[0x11112:0x11312]; hit = front[q]; k = np.flatnonzero(hit)
    print('   地図 幅', W, '手前に出るます', int(hit.sum()), '／絵のあるます', int(np.array([any(not empty(w & 0x3FF) for w in t) for t in T])[q].sum()), '当たりの種類ごと', dict(collections.Counter('%02X' % at[i] for i in q[k]).most_common(5)), '横の px の範囲', sorted({int(i % W) * 16 // 256 * 256 for i in k})[:14], '縦', sorted({int(i // W) * 16 // 64 * 64 for i in k})[:10])
    print(st, '場面', int(r[0x19D0]), '方式', mode & 15, 'BG3 前', mode >> 3 & 1, '物の優先', dict(ob), {' '.join(k): v for k, v in sorted(scr.items())})
