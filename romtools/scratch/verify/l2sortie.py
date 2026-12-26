"""提供 ROM の任務 5・6 で R25 の初出位置と発進間隔を測る。"""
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


if __name__ == '__main__':
    sortie(5, 0x060A6338, (3734, 1296))
    sortie(6, 0x060A9684, (662, 1296))
