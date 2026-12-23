# ヴァルケン：左・右を押し続けて、自機が止まる画面の横（＋22）を出す（検証 526 章）。使い方： python3 vedgex.py 状態,状態… [f 700]
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); N = int(sys.argv[2]) if len(sys.argv) > 2 else 700
for st in sys.argv[1].split(','):
    for k in ('LEFT', 'RIGHT'):
        e.load(open('assets/original/romdata/states/st_%s.bin' % st, 'rb').read()); X = []
        for f in range(N):
            m = bytes(e.ram()[0x7E0000]); S = lambda a: struct.unpack_from('<h', m, a)[0]; X.append((S(0x14EC), S(0x1BC), S(0x14F0))); e.data.memory.assign(0x7E14D4, '<u2', 200); e.step([k])
        print(st, '場面', S(0x19D0), k, '画面の横 最小', min(x[0] for x in X), '最大', max(x[0] for x in X), '終わり', X[-1])
