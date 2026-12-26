"""レイノス2 任務 5・6 の R25。エミュレーターの発進・腕の支点・目標選択・速度指令を照合用に出力。"""
import json

from l2energy import W, e, gb
from l2sortie import active, address, location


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


def launch(n, handler):
    """艦からの発進。任務 6 の物体 11 は移動開始時にすでに発進している。"""
    W.load(f'l2_try_m{n}.st')
    slots = [11, 10, 9] if n == 5 else [10, 9]
    rows = {slot: [] for slot in slots}
    start = {}
    for _ in range(180):
        for slot in slots:
            if not active(slot, handler) or len(rows[slot]) >= 61:
                continue
            x, y = location(slot)
            x0, y0 = start.setdefault(slot, (x, y))
            o = address(slot)
            # 最後は足元から腕の回転軸までの高さ。位置の差は下向きが正。
            rows[slot].append([x - x0, y - y0, signed(o + 16) / 16, signed(o + 18) / 16,
                               -signed(o + 22) / 16])
        if all(len(path) == 61 for path in rows.values()):
            break
        e.step(['RIGHT'])
    return [rows[k] for k in slots]


if __name__ == '__main__':
    cases = [trace(n, t) for n in (5, 6) for t in (1500, 3000)]
    print(json.dumps({'launch': launch(5, 0x060A6338) + launch(6, 0x060A9684),
                      'targets': [row for rows, _ in cases for row in rows],
                      'motion': [motion for _, motion in cases]}))
