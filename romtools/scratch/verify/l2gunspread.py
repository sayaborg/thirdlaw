"""レイノス2 任務 1。水平射撃時の散布を測る。表の幅と変位の単位は 1/16 px。
--no-spread は散布なしの対照。発射位置の乱数はどちらも 0 に固定する。
"""
import argparse
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
import leynos2_weapon_fire as W

e = W.e
weapons = [*range(11, 21), *range(35, 41), *range(47, 51), *range(55, 59)]


def word(a):
    return W.s16(e.peek16(a))


def camera(a):
    return word(a) * 65536 + e.peek16(a + 2)


def measure(k, no_spread):
    W.load('l2_m1_play.st')
    e.run(2)
    W.setslot(2, k)
    e.run(4)
    W.fix_launch_offset()
    if no_spread:
        W.fix_launch_spread()
    shot = None
    for _ in range(10):
        e.step(['B'])
        for n, (proc, life, x, y) in W.objs().items():
            if n < 20 or n > 80 or proc != 0x06021AF0:
                continue
            wx = int(x * 16) + camera(0x060189FC)
            wy = int(y * 16) + camera(0x06018A00)
            if shot is None:
                # $060218CA が 2 つの幅を使い分ける。ここで扱う銃では 2 つが等しい。
                i = e.peek8(0x060213D4 + 9)
                if i != e.peek8(0x060213D4 + 10):
                    raise RuntimeError('幅が 2 種類ある')
                width = word(0x060219DC + i * 4 + 2)
                shot = n, life, wx, wy
                break
            slot, left, x0, y0 = shot
            if n != slot:
                continue
            b = W.OT + 120 * n
            if word(b + 18) or life != left - 1 or word(b + 22):
                raise RuntimeError('水平射撃の 1 フレーム分を取得できない')
            return width, word(b + 16), word(b + 24), wx - x0, wy - y0
    raise RuntimeError(f'弾を追跡できない {k=}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--no-spread', action='store_true')
    args = parser.parse_args()
    print('武器 幅 横速度 散布 横移動 下移動')
    for k in weapons:
        print(W.N[str(k)], *measure(k, args.no_spread))
