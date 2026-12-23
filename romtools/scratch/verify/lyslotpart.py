# レイノス：1 回に 3 つ出る武器（3・4）で、枠（10 個 $ACC0〜）の空きが 1・2 個の時に何個出るか、弾の残りが減るかを見る（検証 427 章）
#  使い方：python3 romtools/scratch/verify/lyslotpart.py 状態 f の数
import sys, collections; sys.path.insert(0, 'romtools')
from leynos_watch import emu, mem, w16, D
RTS = 0x206C   # ROM の rts 1 つだけの所
e = emu(); b = open(D + sys.argv[1] + '.bin', 'rb').read(); put = lambda a, v: e.data.memory.assign(0xFF0000 + a, '>u2', v); own = lambda m: [w16(m, 0xACC0 + 0x2C * i) & 0xFFFF for i in range(10)]
for k in (3, 4) if len(sys.argv) < 4 else range(1, 15):   # 3 つ目の引数を付けると、全部の武器を空き 0 で
    for room in (0, 1, 2, 3, 10) if len(sys.argv) < 4 else (0, 10):
        e.load(b); put(0x8096, 0); put(0xD056, k); put(0xB746, 0); C = collections.Counter(); p = None; full = own(mem(e))
        for f in range(int(sys.argv[2])):
            put(0xD09A, 0x50); put(0xB746, 0) if f % 30 == 0 else None; e.data.memory.assign(0xFFB044, '|u1', 16)
            for i in range(10):   # 空きが room 個になるまで枠を埋める：何もしない処理（rts）の番地を書く
                put(0xACC0 + 0x2C * i, RTS if i >= room else 0) if f % 30 == 0 else None
            o = own(mem(e)); e.step(['A']); m = mem(e); n = own(m); born = sum(1 for x, y in zip(o, n) if x == 0 and y); a = w16(m, 0xD09A) & 0xFFFF
            if born or a != 0x50: C[(born, '残り %X' % a)] += 1
        print(sys.argv[1], '武器', k, '空き', room, '（出た数, 弾の残り）：回', dict(C), flush=True)
