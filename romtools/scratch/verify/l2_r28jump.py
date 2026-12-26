"""任務 1 の R28 の自然な跳躍、または踏み切り処理を指定した 4 組の軌道を測る。"""
import argparse
import json

from l2allyfire import write16, write32
from l2r25fly import W, e, address, ptr, signed
from l2sortie import location

WINDUP, LAND, STAND = 0x060AAB78, 0x060AAC08, 0x060AA988


def load(state):
    W.load(state.removesuffix('.st') + '.st')
    e.run(1)


def observe(state, frames):
    load(state)
    prev = {}
    for f in range(frames):
        write16(0x060189A8, 9000)
        e.step([])
        for n in range(12, 19):
            a = address(n)
            if ptr(a) == WINDUP and prev.get(n) != WINDUP:
                print(f, '物', n, '向きの印', e.peek8(a + 14) & 1,
                      'vx', signed(a + 16), 'vy', signed(a + 18))
            prev[n] = ptr(a)


def target(a):
    b = address(81)
    side = -1 if e.peek8(a + 14) & 1 else 1
    write16(b + 32, signed(a + 32) + side * 80 * 16)
    write16(b + 34, signed(a + 34))
    write16(b + 28, 200)


def trace(delay, shoot=False):
    # 平地で待機する物 18。乱数は変更せず、待ち時間で 4 通りを選ぶ。
    load('l2_run_m1_1500')
    e.run(delay)
    a = address(18)
    assert ptr(a + 4) == 0x060AA8F8
    if shoot:
        # l2r28gun.py と同じく、前方 80 px に R1 を固定する。
        b = address(81) - 36
        write32(b + 32, 0)
        write32(b + 76, 0)
        write16(b + 16, 0)
        target(a)
        write32(b + 40, 0x060A1D50)
        e.run(3)
    write32(a, 0x060AAB30)
    x0, y0 = location(18)
    path, shots, prev = [], [], set()
    contact = None
    for f in range(1, 181):
        if shoot:
            target(a)
        e.step([])
        x, y = location(18)
        path.append([x - x0, y - y0])
        if f == 1:
            assert ptr(a) == WINDUP
            leap = [signed(a + 16) / 16, signed(a + 18) / 16]
        if shoot:
            now = {b for b in map(address, range(33, 81))
                   if ptr(b + 4) in (0x0603523C, 0x06035374, 0x06035380) and e.peek8(b - 34) == 1}
            for b in sorted(now - prev):
                dx, dy = [(signed(b + i) - signed(a + i)) / 16 for i in (32, 34)]
                shots.append([f, dx, dy, signed(b + 16) / 16, signed(b + 18) / 16])
            prev = now
        if ptr(a) == LAND and contact is None:
            contact = f
        if ptr(a) == STAND and contact is not None:
            return dict(leap=leap, path=path[:contact], land=f - contact, shots=shots)
    raise RuntimeError('着地を確認できない')


def drop(height):
    # 平地の基準位置から指定量だけ持ち上げ、落下処理を開始する。
    load('l2_run_m1_1500')
    a = address(18)
    assert ptr(a + 4) == 0x060AA8F8 and not signed(a + 18)
    write16(a + 34, signed(a + 34) - round(16 * height))
    write32(a, 0x060AABC4)
    contact = None
    for f in range(1, 240):
        e.step([])
        if ptr(a) == LAND and contact is None:
            contact = f
        if ptr(a) == STAND and contact is not None:
            return [height, f - contact]
    raise RuntimeError('着地を確認できない')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('state', nargs='?', default='l2_run_m1_1500')
    parser.add_argument('frames', nargs='?', type=int, default=800)
    parser.add_argument('--motion', action='store_true')
    args = parser.parse_args()
    if args.motion:
        print(json.dumps(dict(jumps=[trace(n) for n in (8, 2, 4, 0)], firing=trace(0, True),
                              drops=[drop(h) for h in (20, 86.25, 86.3125, 400)])))
    else:
        observe(args.state, args.frames)
