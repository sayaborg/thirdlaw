# レイノス：持っている武器・持っていない武器の弾の残りが、撃たずに待つ間に戻るか。耐久の戻りも見る（検証 422 章）
#  使い方：python3 romtools/scratch/verify/lyammoback.py 状態
import sys; sys.path.insert(0, 'romtools')
from leynos_watch import emu, mem, w16, D
e = emu(); st = open(D + sys.argv[1] + '.bin', 'rb').read(); put = lambda a, v: e.data.memory.assign(0xFF0000 + a, '>u2', v)
def run(held, other, ho, oo, n=400):   # 枠 0（持つ）と枠 1 に武器を入れ、残りを ho・oo にして待つ
    e.load(st); put(0x8096, 0); put(0xD056, held); put(0xD058, other); put(0xD09A, ho); put(0xD09C, oo); put(0xB746, 0); L = []; p = None
    for f in range(n):
        e.data.memory.assign(0xFFB044, '|u1', 16); e.step([]); m = mem(e); c = ('%X' % (w16(m, 0xD09A) & 0xFFFF), '%X' % (w16(m, 0xD09C) & 0xFFFF))
        if c != p: L.append((f,) + c); p = c
    return L
for k in range(1, 15): print(sys.argv[1], '持つ', k, '残り 0：', run(k, 3 if k != 3 else 5, 0, 5), ' 残り 5・もう一方は撃つ銃で 0：', run(k, 1 if k != 1 else 2, 5, 0), flush=True)
e.load(st); e.data.memory.assign(0xFFB044, '|u1', 4); L = []; p = 4
for f in range(900):
    e.step([]); h = int(mem(e)[0xB044])
    if h != p: L.append((f, h)); p = h
print('耐久 4 から', L)
