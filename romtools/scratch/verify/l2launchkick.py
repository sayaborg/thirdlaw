"""同一の状態から X を押した場合と押さない場合の自機の座標差を測る。
--trace で最初の弾のワールド座標と発射時の自機からの距離も表示する。右・下が正、単位 px。
"""
import argparse
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
import leynos2_weapon_fire as W

e = W.e
weapons = (41, 42, 43, 44, 45, 46, 59, 60)


def camera(a):
    return (W.s16(e.peek16(a)) * 65536 + e.peek16(a + 2)) / 16


def sample(state, weapon, fire, frames):
    W.load(state + '.st')
    e.run(2)
    W.setslot(1, weapon)
    e.run(10)
    prev = W.objs()
    shots, body, trace = {}, [], []
    for frame in range(1, frames + 1):
        e.step(['X'] if fire and frame <= 2 else [])
        objects = W.objs()
        cx, cy = camera(0x060189FC), camera(0x06018A00)
        x, y = objects[3][2:]
        body.append((cx + x, cy + y))
        for n, (proc, life, sx, sy) in objects.items():
            if not (20 <= n <= 80 and proc == 0x06021AF0):
                continue
            if n not in prev or prev[n][0] != proc or prev[n][1] < life:
                shots[n] = frame
            if shots and n == next(iter(shots)):
                trace.append((frame, cx + sx, cy + sy))
        prev = objects
    return shots, body, trace


def measure(args, weapon):
    control, base, _ = sample(args.state, weapon, False, args.frames)
    shots, body, trace = sample(args.state, weapon, True, args.frames)
    if control or not shots:
        raise RuntimeError(f'発射の条件を確認してください {control=} {shots=}')
    dx, dy = (max(abs(a[i] - b[i]) for a, b in zip(base, body)) for i in (0, 1))
    print(args.state, W.N[str(weapon)], len(shots), '発', trace[0][0], 'f',
          '自機の最大座標差', dx, dy, 'px')
    if args.trace:
        x0, y0 = body[trace[0][0] - 1]
        for f, x, y in trace:
            print(f, x, y, x - x0, y - y0, sep='\t')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('state', nargs='?', default='l2_m1_play')
    parser.add_argument('--weapon', type=int, choices=weapons)
    parser.add_argument('--frames', type=int, default=20)
    parser.add_argument('--trace', action='store_true')
    args = parser.parse_args()
    for weapon in (args.weapon,) if args.weapon else weapons:
        measure(args, weapon)
