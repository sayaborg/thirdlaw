"""同一の状態から発射の有無による自機の座標差を測る。誘導弾は X、手持ち銃は B。
--right で発射の 30 フレーム前から右を押し続ける。
--fixed は銃の発射位置と散布の乱数を 0 に固定する。
--trace はフレーム、最初の弾の座標、自機の座標の順。右・下が正、単位 px。
"""
import argparse
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
import leynos2_weapon_fire as W

e = W.e
missiles = (41, 42, 43, 44, 45, 46, 59, 60)
guns = (*range(11, 41), *range(47, 51), *range(55, 59))


def camera(a):
    return (W.s16(e.peek16(a)) * 65536 + e.peek16(a + 2)) / 16


def sample(args, weapon, fire):
    W.load(args.state + '.st')
    e.run(2)
    slot, trigger = (2, 'B') if weapon in guns else (1, 'X')
    W.setslot(slot, weapon)
    keys = ['RIGHT'] if args.right else []
    for _ in range(30 if args.right else 10):
        e.step(keys)
    if args.fixed and weapon in guns:
        W.fix_launch_offset()
        W.fix_launch_spread()
    prev = W.objs()
    shots, body, trace = {}, [], []
    for frame in range(1, args.frames + 1):
        e.step(keys + [trigger] if fire and frame <= 2 else keys)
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
    control, base, _ = sample(args, weapon, False)
    shots, body, trace = sample(args, weapon, True)
    if control or not shots:
        raise RuntimeError(f'発射の条件を確認してください {control=} {shots=}')
    dx, dy = (max(abs(a[i] - b[i]) for a, b in zip(base, body)) for i in (0, 1))
    print(args.state, W.N[str(weapon)], len(shots), '発', trace[0][0], 'f',
          '自機の最大座標差', dx, dy, 'px')
    if args.trace:
        for f, x, y in trace:
            print(f, x, y, *body[f - 1], sep='\t')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('state', nargs='?', default='l2_m1_play')
    parser.add_argument('--weapon', type=int, choices=missiles + guns)
    parser.add_argument('--fixed', action='store_true')
    parser.add_argument('--frames', type=int, default=20)
    parser.add_argument('--right', action='store_true')
    parser.add_argument('--trace', action='store_true')
    args = parser.parse_args()
    for weapon in (args.weapon,) if args.weapon else missiles:
        measure(args, weapon)
