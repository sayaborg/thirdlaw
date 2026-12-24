# レイノスの実機：出てくる物の点（枠 ＋$18、10 進）と耐久（＋$14）を処理ごとに集め、倒した時に得点の合計 $808E が同じだけ増えるかを見る（検証 645 章）。使い方：python3 lypoints.py 状態[,…] [f 数 1500]
import sys, os, collections; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, D
e = emu(); N = int(sys.argv[2]) if len(sys.argv) > 2 else 1500; put = lambda a, v: e.data.memory.assign(0xFF0000 + a, '>u2', v & 0xFFFF)
def total(): m = mem(e); return int('%04X%04X' % (w16(m, 0x808E) & 0xFFFF, w16(m, 0x8090) & 0xFFFF))
for st in sys.argv[1].split(','):
    p = D + st + '.bin'; p = p if os.path.exists(p) else 'assets/original/romdata/states/leynos/' + st + '.bin'; e.load(open(p, 'rb').read()); e.step([]); got = {}; kill = {}
    for f in range(N):
        put(0xB044, 0x1000); put(0xF0BC, 0x0300); e.step([]); m = mem(e)
        for s in range(0xB05C, 0xB6E0, 0x2C):
            h, v = w16(m, s) & 0xFFFF, w16(m, s + 0x18) & 0xFFFF
            if not h or not 0x1000 < h < 0x11000 or not v: continue
            q = got.setdefault((h, v), [0, (w16(m, s + 0x14) >> 8), s]); q[0] += 1
        if f % 150 == 149:
            S = e.save(); a = total()
            for (h, v), q in list(got.items()):
                if (h, v) in kill or w16(mem(e), q[2]) & 0xFFFF != h: continue
                e.data.memory.assign(0xFF0000 + q[2] + 0x14, "|u1", 255)
                for k in range(3): e.step([])
                kill[(h, v)] = total() - a; e.load(S); e.step([])
    print(st, '面 $8072', w16(mem(e), 0x8072), ' '.join('%X:%X点 耐久%d %df%s' % (h, v, q[1], q[0], ' 倒すと＋%d' % kill[(h, v)] if (h, v) in kill else '') + ' |' for (h, v), q in sorted(got.items())), flush=True)
