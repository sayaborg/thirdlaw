"""任務1の敵弾を通常の盾・味方 R28・自機に同時に当てる。連続被弾では同じ弾を毎フレーム補う。
エミュレーターの作業メモリーで弾の位置と威力を変更する。連続被弾時は他の通常弾を除く。
画面外にいる R28 は自機の右 70 px に移し、全条件で生き残るよう耐久を上げる。
"""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
import leynos2_weapon_fire as W

e = W.e
H = e.peek16


def addr(n):
    return W.OT + 120 * n


def longword(a):
    return H(a) << 16 | H(a + 2)


def write(a, v):
    e.poke8(a, v >> 8 & 255)
    e.poke8(a + 1, v & 255)


def aim(b, t):
    box = longword(t + 76)
    x = H(t + 32) + W.s16(H(box)) * (-1 if e.peek8(t + 14) & 1 else 1)
    y = H(t + 34) + W.s16(H(box + 4))
    write(b + 32, x - H(b + 16))
    write(b + 34, y - H(b + 18))


def check(target):
    t = addr(target)
    keys = ['R'] if target == 19 else []
    W.load('l2_run_m1_12000.st')
    e.run(2)
    for _ in range(19):
        write(addr(3) + 28, 700)
        e.step(keys)
    row = 0x06039114
    shots = [addr(n) for n in range(128, 142)
             if longword(addr(n)) == row and longword(addr(n) + 4) == 0x06035380]
    assert len(shots) >= 4
    if target == 16:
        assert longword(t + 4) == 0x060AA8F8
        write(t + 28, 30000)
        write(t + 32, H(addr(3) + 32) + 70 * 16)
        write(t + 34, H(addr(3) + 34))
    state = e.save()
    for power in ((400, 750, 3500) if target == 3 else (400, 615, 620, 750, 2440, 2450, 3500)):
        def start():
            e.load(state)
            for off in (4, 6, 8):
                write(row + off, power)
        totals = []
        for n in (0, 1, 2, 4):
            start()
            before = H(t + 28)
            for b in shots[:n]:
                aim(b, t)
            e.step(keys)
            assert all(not longword(b + 4) for b in shots[:n])
            totals.append(before - H(t + 28))
        start()
        b = shots[0]
        copy = [e.peek8(b + i) for i in range(-36, 84)]
        losses = []
        for _ in range(23):
            for n in range(128, 160):
                ptr = addr(n) + 4
                if longword(ptr) in (0x06035374, 0x06035380):
                    write(ptr, 0)
                    write(ptr + 2, 0)
            for i, v in enumerate(copy, -36):
                e.poke8(b + i, v)
            aim(b, t)
            before = H(t + 28)
            e.step(keys)
            assert not longword(b + 4)
            losses.append(before - H(t + 28))
        print({19: '盾', 16: '味方', 3: '自機'}[target], power, '同時 0・1・2・4 発', totals,
              '連続 23 発の損傷', losses)


for target in (19, 16, 3):
    check(target)
