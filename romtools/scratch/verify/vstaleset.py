# ヴァルケン：組（＋2A）ごとに、その組を持つ枠の処理（＋0）を数える（検証 389 章）。枠を使い回した別の物に前の組が残っていると、1 つの組に関係のない処理が混じって見える。
#  組は、機体の表 $83 番の帯の番地らしい値だけ（$9000 以上）。画面の中の f を数える。使い方：python3 … f 数 押すキー 状態…
import sys, struct, collections, os; sys.path[:0] = ['romtools']
from emu import Emu
N, K, e = int(sys.argv[1]), [k for k in sys.argv[2].split('+') if k != '-'], Emu('v'); C = collections.Counter()
for st in sys.argv[3:]:
    try: e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read())
    except Exception as x: print(st, x); continue
    for f in range(N):
        e.data.memory.assign(0x7E0000 + 0x14D5, '|u1', 1); e.step(K + (['B'] if f % 90 < 45 else [])); m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]
        for s in range(0x0600, 0x1A00, 2):
            b = W(s + 2)
            if b not in (0x8283, 0x8483) or s == 0x14CA or W(s) < 0x8000 or W(s + 0x2A) < 0x9000 or W(s + 0x22) >= 256 or W(s + 0x26) >= 224: continue
            C['%04X' % W(s + 0x2A), ('82' if b == 0x8283 else '84') + ':%04X' % W(s), W(0x19D0)] += 1
for (g, h, sc), n in sorted(C.items()): print(g, h, '場面', sc, n)
