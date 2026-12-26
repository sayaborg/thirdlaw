"""レイノス2 任務 5・6 の R25。エミュレーターの目標選択と速度指令を照合用に出力。"""
import json

from l2energy import W, e, gb
from l2sortie import address


def ptr(a):
    return e.peek16(a) << 16 | e.peek16(a + 2)


def signed(a):
    word = e.peek16(a)
    return word - 65536 if word & 32768 else word


def aim(o):
    # $060207E6。機体ごとの照準点を足し、左向きのときは左右を反転する。
    p = ptr(o - 4)
    side = -1 if e.peek8(o + 14) & 1 else 1
    return e.peek16(o + 32) + side * signed(p), e.peek16(o + 34) + signed(p + 2)


def decision(o):
    target = ptr(o - 12)
    enemy = 0 < target < 0x80000000
    if enemy:
        start, end = aim(o), aim(target + 36)
        dx, dy = [(b - a) / 16 for a, b in zip(start, end)]
    else:
        dx, dy = [(e.peek16(address(3) + i) - e.peek16(o + i)) / 16 for i in (32, 34)]
    return [dx, dy, enemy, gb(e.save(), 3)]


def trace(n, t):
    W.load(f'l2_run_m{n}_{t}.st')
    e.run(1)
    o = address(9)
    select, fly = (0x060A696C, 0x060A6A38) if n == 5 else (0x060A9CB8, 0x060A9D84)

    def sample():
        # 速度・加速は下向きが正。位置と残り時間も読み、同じ更新を重複して数えない。
        return [signed(o + i) for i in (16, 18, 52, 54, 32, 34, -20)]

    targets = []
    prev = sample()
    motion = [prev[:4]]
    for _ in range(240):
        assert ptr(o) in (select, fly)
        # 任務 6 は先に他機が乱数を消費するため、速度だけ照合する。
        choice = decision(o) if n == 5 and ptr(o) == select else None
        e.step([])
        row = sample()
        if prev == row:
            continue
        motion.append(row[:4])
        if choice:
            targets.append(choice + [max(1, row[6] + 1), row[2], row[3]])
        prev = row
    return targets, motion


if __name__ == '__main__':
    cases = [trace(n, t) for n in (5, 6) for t in (1500, 3000)]
    print(json.dumps({'targets': [row for rows, _ in cases for row in rows],
                      'motion': [motion for _, motion in cases]}))
