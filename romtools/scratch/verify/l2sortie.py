"""提供 ROM の任務 5・6 で R25 の初出位置と発進間隔を測る。"""
import argparse

from l2coast import position
from l2energy import W, e


def address(slot):
    return W.OT + slot * 120


def active(slot, handler):
    ptr = address(slot) + 4
    return e.peek16(ptr) << 16 | e.peek16(ptr + 2) == handler


def location(slot):
    # 物体表の座標は画面内の 1/16 px。自機を基準に世界座標へ戻す。
    def offset(i):
        return (e.peek16(address(slot) + i) - e.peek16(address(3) + i)) / 16

    x, y = position()
    return x + offset(32), y + offset(34)


def sortie(n, handler, bay):
    seen = []
    if n == 6:
        # 移動できる時点では先頭機が発進済み。開始直後の記録から別に読む。
        W.load('l2_begin_m6.st')
        e.run(1)
        assert active(11, handler) and location(11) == bay, location(11)
        print(n, '開始時', 11, location(11))
        seen.append(11)
    W.load(f'l2_try_m{n}.st')
    frames = []
    for frame in range(101):
        for slot in (11, 10, 9):
            if slot in seen or not active(slot, handler):
                continue
            seen.append(slot)
            frames.append(frame)
            print(n, frame, slot, location(slot), '自機 X', position()[0])
            assert location(slot) == bay
        if len(seen) == 3:
            break
        e.step(['RIGHT'])
    assert seen == [11, 10, 9] and all(b - a == 4 for a, b in zip(frames, frames[1:])), frames


def overlap(n, handler):
    """発進後の R25 同士。足元の位置で幅 16、高さ 38 px の矩形の重なりを調べる。"""
    W.load(f'l2_try_m{n}.st')
    e.run(1)
    prev = {}
    counts = [0, 0, 0, 0]
    for _ in range(1200):
        e.step(['RIGHT'])
        positions = {}
        for slot in (11, 10, 9):
            if not active(slot, handler):
                continue
            o = address(slot)
            x, y = (e.peek16(o + k) for k in (32, 34))
            vx, vy = ((e.peek16(o + k) + 32768) % 65536 - 32768 for k in (16, 18))
            for other, (xx, yy, ux, uy) in positions.items():
                pair = (other, slot)
                dx, dy = x - xx, y - yy
                if abs(dx) < 16 * 16 and abs(dy) < 38 * 16:
                    counts[0] += 1
                    counts[1] += dx * dx + dy * dy < (6 * 16) ** 2
                    if pair in prev and prev[pair] != (dx, dy):
                        counts[2] += 1
                        counts[3] += (dx - prev[pair][0], dy - prev[pair][1]) == (vx - ux, vy - uy)
                prev[pair] = (dx, dy)
            positions[slot] = (x, y, vx, vy)
    print(n, '重なり・足元の距離が 6 px 未満・相対位置を更新・相対速度と一致', *counts)


def deck(n, handler):
    """自機を動かさず、発進待ちの間に甲板上で押される距離と僚機の位置を測る。"""
    for buttons in ([], ['DOWN']):
        W.load(f'l2_try_m{n}.st')
        x0, _ = position()
        drift = 0
        for _ in range(500):
            e.step(buttons)
            x, y = position()
            drift = max(drift, abs(x - x0))
        allies = [location(i) for i in (11, 10, 9) if active(i, handler)]
        print(n, buttons, '自機', (x, y), '最大横移動', drift, '味方', allies)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--deck', action='store_true', help='無入力と下入力を各 500 フレーム比較')
    args = parser.parse_args()
    for n, handler, x in ((5, 0x060A6338, 3734), (6, 0x060A9684, 662)):
        if args.deck:
            deck(n, handler)
        else:
            sortie(n, handler, (x, 1296))
            overlap(n, handler)
