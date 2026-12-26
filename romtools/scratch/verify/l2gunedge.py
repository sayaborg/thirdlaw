"""原作の MG-100 が画面外で消える境界を 1/16 px 単位で調べる。比較先は tests/l2_shot_edge.js。

任務 1 の降下中と任務 6 で、発射済みの弾の位置と速度だけを変える。
同じ保存状態から内側・境界・外側の 1 更新を比べ、元に戻す。
"""
import l2energy as E
from l2gunlife import W, e, SHOT

BULLET = W.OT + 120 * 33


def write(a, v):
    e.poke8(a, v >> 8 & 255)
    e.poke8(a + 1, v & 255)


def life():
    proc = e.peek16(BULLET + 4) << 16 | e.peek16(BULLET + 6)
    return e.peek8(BULLET + 9) if proc == SHOT else 0


def measure(mission, frame):
    before = life()
    if before < 2:
        raise RuntimeError('寿命に余裕のある通常弾がない')
    state = e.save()

    def word(i):
        return E.gb(state, i) << 8 | E.gb(state, i + 1)

    # $06021BCC → $0602085E。画面の幅と高さ、中心座標は GBR から読む。
    z = e.peek16(0x06018A14)
    scale = e.peek16(0x06018A1A)
    margin = (-512 * z // 256) * scale // 256
    half = [(word(i) - margin) // 2 for i in (196, 198)]
    for axis in (0, 1):
        for sign in (-1, 1):
            for delta in (-1, 0, 1):
                e.load(state)
                write(BULLET + 16, 0)
                write(BULLET + 18, 0)
                pos = [word(200), word(202)]
                pos[axis] += sign * (half[axis] + delta)
                write(BULLET + 32, pos[0])
                write(BULLET + 34, pos[1])
                e.step([])
                if life() != (before - 1 if delta <= 0 else 0):
                    raise RuntimeError(f'任務 {mission} f{frame} 軸 {axis} 向き {sign} 差 {delta} 残り {life()}')
    e.load(state)
    print(mission, frame, z, half[0] / 16, half[1] / 16)


def main():
    print('任務 フレーム 倍率の値 中心から左右・上下の限界（px）')
    W.load('l2_m1_play.st')
    e.run(2)
    W.setslot(2, 11)
    kit = [e.peek8(W.SLOT + i) for i in range(512)]
    W.load('l2_begin_m1.st')
    for i, v in enumerate(kit):
        e.poke8(W.SLOT + i, v)
    W.fix_launch_offset()
    W.fix_launch_spread()
    for f in range(1, 17):
        e.poke8(0x06018994, e.peek8(0x06018994) & ~4)
        write(0x060189A0, 0)
        e.step(['B'] if f <= 10 else [])
        if f >= 10:
            measure(1, f)
    for delay in (1, 5, 10, 14, 19, 24, 29, 36, 42):
        W.load('l2_run_m6_4500.st')
        e.run(2)
        W.setslot(2, 11)
        W.fix_launch_offset()
        W.fix_launch_spread()
        e.run(delay)
        e.step(['B'])
        e.step(['B'])
        measure(6, delay + 4)


if __name__ == '__main__':
    main()
