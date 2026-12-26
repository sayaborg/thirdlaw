"""味方 R25・R26・R28・R32 と艦の砲台 R33 の射出位置。砲台の測定だけ、的を自機の左右に固定する。"""
import json
from math import hypot

from l2energy import W, e
from l2r25fly import ptr, signed
from l2sortie import address


def write16(a, v):
    e.poke8(a, v >> 8 & 255)
    e.poke8(a + 1, v & 255)


def write32(a, v):
    write16(a, v >> 16)
    write16(a + 2, v)


def add_target(side):
    # l2shipgun.py と同じ位置に R14 を 1 機だけ出す。
    r = address(81) - 36
    write32(r + 32, 0)
    write32(r + 76, 0)
    write16(r + 68, 0x4000 + side * 1600)
    write16(r + 70, 0x4000 - 1600)
    write16(r + 16, 0)
    write32(r + 40, 0x060A013C)
    e.run(4)


def hold_target(side):
    for a in map(address, range(81, 113)):
        if 0x060A013C <= ptr(a + 4) < 0x060A0600:
            write16(a + 32, signed(address(3) + 32) + side * 1600)
            write16(a + 34, signed(address(3) + 34) - 1600)
            write16(a + 28, 200)


def sample(state, kind, slots, bullet, side=0):
    W.load('l2_' + state + '.st')
    e.run(1)
    if side:
        add_target(side)

    def height(a):
        if kind == 'r33':
            return 0
        if kind == 'r28':
            return -19 * 16
        return signed(a + 22)

    live, prev = set(), {}
    length = 81 if side else 361 if kind == 'r25' else 240
    for f in range(length):
        shots = {o for o in map(address, range(33, 81))
                 if ptr(o + 4) in (0x0603523C, 0x06035374, 0x06035380) and e.peek8(o - 34) == bullet}
        if prev:
            # R25 は射撃の待ちが 0 → 29 になる機体だけが候補。ほかの種類は弾の番号で絞る。
            candidates = set(prev)
            if kind == 'r25':
                candidates = {a for a in prev if e.peek8(a + 10) == 29 and prev[a][2] == 0}
            for o in sorted(shots - live):
                x, y = signed(o + 32), signed(o + 34)
                # 同時発射する砲台を区別する。弾に最も近い支点を選び、角度は判定に使わない。
                a = min(candidates, key=lambda p: hypot(x - signed(p + 32), y - signed(p + 34) - prev[p][1]))
                if kind != 'r33':
                    candidates.remove(a)
                old, root, _ = prev[a]
                dx, dy = x - signed(a + 32), y - signed(a + 34)
                face = -1 if e.peek8(a + 14) & 1 else 1
                # 位置は 1/16 px、支点の高さは px、角度は 1/1024 周。
                yield [kind, state, f, (a - W.OT) // 120, old, signed(a + 20), face, signed(o + 20),
                       dx, dy, -root / 16, -height(a) / 16]
        prev = {a: (signed(a + 20), height(a), e.peek8(a + 10))
                for a in map(address, slots)}
        live = shots
        e.step([])
        if side:
            hold_target(side)


if __name__ == '__main__':
    rows = []
    for n in (5, 6):
        for t in (1500, 3000):
            rows.extend(sample(f'run_m{n}_{t}', 'r25', [9, 10, 11], 25))
    rows.extend(sample('run_m4_1500', 'r26', [11], 0))
    rows.extend(sample('run_m1_1500', 'r28', [15, 16, 17, 18], 1))
    rows.extend(sample('m6_upper', 'r32', [16, 17], 26))
    for stage in (5, 6):
        for side in (1, -1):
            rows.extend(sample(f'try_m{stage}', 'r33', range(244, 251), 32, side))
    print(json.dumps(rows))
