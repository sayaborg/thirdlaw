"""レイノス2 任務 1。水平射撃時の散布を測る。表の幅と変位の単位は 1/16 px。
--no-spread は散布なしの対照。発射位置の乱数はどちらも 0 に固定する。
"""
import argparse
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
import leynos2_weapon_fire as W

e = W.e
weapons = [*range(9, 41), *range(47, 51), *range(55, 59), 64]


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
    previous = {}
    for _ in range(10):
        e.step(['B'])
        cx, cy = camera(0x060189FC), camera(0x06018A00)
        shots = {n: (life, int(x * 16) + cx, int(y * 16) + cy)
                 for n, (proc, life, x, y) in W.objs().items()
                 if 20 <= n <= 80 and proc == 0x06021AF0}
        if not previous:
            previous = shots
            continue
        # $060218CA。GG は広い散布と狭い散布を混ぜる。G-CANNON は固定角で扇状に発射する。
        widths = [word(0x060219DC + e.peek8(0x060213D4 + i) * 4 + 2) for i in (9, 10)]
        if k == 10:
            widths = [0, 0]
        for index, (n, (life, x, y)) in enumerate(previous.items()):
            if n not in shots or shots[n][0] != life - 1:
                raise RuntimeError(f'1 フレーム分を取得できない {k=} {n=}')
            b = W.OT + 120 * n
            vx, vy, angle, dx, dy = (word(b + i) for i in (16, 18, 20, 22, 24))
            yield index, *widths, vx, vy, angle, dx, dy, shots[n][1] - x, shots[n][2] - y
        return
    raise RuntimeError(f'弾を追跡できない {k=}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--no-spread', action='store_true')
    args = parser.parse_args()
    print('武器 順 幅1 幅2 横速度 下速度 角度 横散布 下散布 横移動 下移動')
    for k in weapons:
        for row in measure(k, args.no_spread):
            print(W.N[str(k)], *row)
