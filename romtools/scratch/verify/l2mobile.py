"""レイノス2 任務 1 で AS-7ES の MOBILE だけをボタンで変え、出撃時の値を読む。
  python3 romtools/scratch/verify/l2mobile.py                 全 13 段
  python3 romtools/scratch/verify/l2mobile.py --bodies       8 機の出撃時の表（配分はメモリで指定）
  python3 romtools/scratch/verify/l2mobile.py --expanded     装置で MOBILE の上限を 30 にした場合の追加分
  python3 romtools/scratch/verify/l2mobile.py --play 10 22    着地後の動きも比較
  python3 romtools/scratch/verify/l2mobile.py --phantoma --play 29 30  機体選択を解放して PHANTOMA で比較
"""
import argparse
import sys

from l2dashaccel import SATURN_SAVE, Sat, speed
from l2prepkeys import pick_body


def press(key, wait):
    e.run(6, [key])
    e.run(wait)


def launch(points):
    e.load(start)
    current = e.peek8(0x0605DE0B)
    press('B', 60)
    for _ in range(abs(current - points)):
        press('LEFT' if current > points else 'RIGHT', 10)
    press('B', 90)
    if e.peek8(0x0605DE0B) != points:
        raise ValueError(f'MOBILE {points} を選べません')
    to_start()
    return confirm(points, 200)


def to_start():
    for _ in range(5):
        press('DOWN', 12)


def confirm(points, wait):
    press('B', wait)
    if e.peek8(0x0606E7E5) != points:
        raise ValueError('出撃時の設定が一致しません')
    # 出撃時の表は速さの絶対値。任務の表では上向きが負。
    return [e.peek16(a) for a in (0x0606EA12, 0x0606EA0E, 0x0606EA18, 0x0606EA1A)]


def bodies():
    print('機体 MOBILE ダッシュ上限 加速 ダッシュ跳躍初速 直立跳躍初速（1/256 単位）')
    for body in range(8):
        e.load(start)
        base = 0x0605E0E0 + 34 * body
        low, high = e.peek16(base + 22), e.peek16(base + 24)
        if args.expanded:
            # MOBILE EX +8・+5 と POWER GX +20。武器は PUNCH のみ、WEAPON と REPAIR は最低値。
            e.poke8(0x0605DE08, body)
            for i, device in enumerate([10, 9, 4, 39 if body == 7 else 0]):
                e.poke8(0x0606EA5A + i, device)
            for i in range(7):
                e.poke8(0x0606EA4A + i, 2 if i == 0 else 1)
            e.poke8(0x0605DE0C, e.peek16(base + 26))
            e.poke8(0x0605DE0D, e.peek16(base + 30))
            low, high = high, 30
        else:
            pick_body(e, body)
            # 初期武器を使える WEAPON の下限。GARWIN は装置 1 で配分できる点を 5 増やす。
            if body in (5, 7):
                e.poke8(0x0605DE0C, 12 if body == 5 else 26)
            if body == 7:
                e.poke8(0x0606EA5B, 1)
            if e.peek8(0x0606EA5B) == 8:
                high += 2
        to_start()
        ready = e.save()
        for n in range(low, high + 1):
            e.load(ready)
            e.poke8(0x0605DE0B, n)
            values = confirm(n, 62)
            if e.peek8(0x0606E7E4) != high or e.peek8(0x0606E7E8) != e.peek8(0x0605DE0C):
                raise ValueError(f'機体 {body} の装備が確定しません')
            print(body, n, *values, flush=True)


def play(params):
    hp, walk = (900, 320) if args.phantoma else (700, 448)
    for _ in range(52):
        press('B', 100)
        if e.peek16(0x060189A8) == hp and e.peek16(0x0602536A) == walk:
            break
    else:
        raise RuntimeError('任務 1 に入れません')
    e.run(180)
    if e.peek8(0x06018976) or speed(e):
        raise ValueError('着地後に静止していません')
    values = [e.peek16(a) for a in (0x0602537A, 0x0602537C, 0x06025326, 0x06025328)]
    if values[:2] + [65536 - v for v in values[2:]] != params:
        raise ValueError('出撃時の値と任務中の値が一致しません')
    ready = e.save()
    peaks = []
    for keys in (['RIGHT'], ['RIGHT', 'R2'], ['A']):
        e.load(ready)
        y = e.peek16(0x06018A02)
        samples = []
        for _ in range(90):
            e.step(keys)
            samples.append((y - e.peek16(0x06018A02)) / 16 if keys == ['A'] else speed(e))
        peaks.append(max(samples))
    return '  実測 歩き %.3f ダッシュ %.3f px/f 跳躍高 %.1f px' % tuple(peaks)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--play', action='store_true')
    mode.add_argument('--bodies', action='store_true')
    mode.add_argument('--expanded', action='store_true')
    parser.add_argument('--phantoma', action='store_true')
    parser.add_argument('points', type=int, nargs='*')
    args = parser.parse_args()
    if (args.bodies or args.expanded) and (args.points or args.phantoma):
        parser.error('--bodies と --expanded は全機体を比較します')
    low, high = (12, 30) if args.phantoma else (10, 22)
    if any(n < low or n > high for n in args.points):
        parser.error(f'MOBILE は {low}〜{high}')
    e = Sat()
    e.run(2)
    e.load((SATURN_SAVE / 'l2_setup2.st').read_bytes())
    e.run(2)
    if args.phantoma:
        pick_body(e, 6)
    start = e.save()
    if args.bodies or args.expanded:
        bodies()
        sys.exit(0)
    print('MOBILE  ダッシュ上限  加速  ダッシュ跳躍初速  直立跳躍初速（速度 1/256 px/f、加速 1/256 px/f²）')
    for points in args.points or range(low, high + 1):
        params = launch(points)
        result = ' '.join(map(str, [points, *params]))
        print(result + (play(params) if args.play else ''), flush=True)
