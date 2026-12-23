"""レイノス2：武器を選んで積んだ形で任務 1 を始めた状態（l2_pack_a.st から）を、SAVE に作る。武器の絵は、積んだ物だけが任務の始めに VDP1 へ読みこまれる（実）。
  python3 romtools/leynos2_pack.py [名前 ...]   # 1 つ 40 秒。省くと全部"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from saturn_emu import Sat
SAVE = '/home/claude/rom/saturn_save/'
# 積む武器の番号（枠 0・1・2・3・5 の順。枠 4 は JP/BST のまま）
PACKS = {'a': [14, 20, 9, 38, 40], 'b': [47, 49, 50, 10, 21], 'c': [25, 27, 55, 64, 8], 'd': [61, 65, 69, 3, 35], 'e': [51, 53, 43, 45, 52], 'f': [59, 47, 4, 5, 6], 'g': [40, 52, 21, 35, 28]}; SLOTS = [0, 1, 2, 3, 5]
def begin(name):
    """任務 1 を、武器 PACKS[name] を積んで始める（送り方は leynos2_begin.py と同じ）。"""
    e = Sat(); e.run(2); e.load(open(SAVE + 'l2_main_loaded.st', 'rb').read()); e.run(1); A = 0x0606EA4A; got = [0]
    def run(n, keys=()):
        for _ in range(n):
            if not got[0]:
                e.poke8(0x0605DE10, 0); e.poke8(0x0605DB5D, 1)
                if (e.peek8(A + 6), e.peek8(A + 8), e.peek8(A + 9)) == (0, 1, 9): [e.poke8(A + s, k) for s, k in zip(SLOTS, PACKS[name])]
            e.step(keys)
            if 0x00200000 <= (e.peek16(0x0602F95C) << 16 | e.peek16(0x0602F95E)) < 0x00300000: got[0] = 1
    run(300)
    for _ in range(13): run(6, ['B']); run(110)
    for _ in range(4): run(6, ['B']); run(150)
    for _ in range(5): run(4, ['DOWN']); run(14)
    run(6, ['B']); run(300)
    for _ in range(10):
        if got[0]: break
        run(6, ['B']); run(100)
    run(400); assert all(e.peek8(0x060FB600 + 64 * s) == k for s, k in zip(SLOTS, PACKS[name])); open(SAVE + 'l2_pack_%s.st' % name, 'wb').write(e.save())
if __name__ == '__main__': [begin(n) for n in sys.argv[1:] or PACKS]
