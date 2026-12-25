"""レイノス6cの番人。通常は処理の切り替わり、--jump は初回の跳躍を測る。
lyguardland.py [フレーム数] [--jump]
"""
import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from leynos_watch import D, bring, chain, emu, mem, s16, s32, w16, watch

STATE = 'st_scene6c.bin'
WALK, JUMP, LAND = 0x3620, 0x3804, 0x38FE


def put(e, a, value):
    e.data.memory.assign(0xFF0000 + a, '>u2', value & 0xFFFF)


def phases(frames):
    last, start, x0 = None, 0, 0

    def record(e, m, f):
        nonlocal last, start, x0
        put(e, 0x8086, 1)
        for a in range(0xB3A0, 0xB558, 0x2C):
            code = w16(m, a)
            if not WALK <= code <= 0x3BB6:
                continue
            x = w16(m, a + 12)
            if code != last:
                prev = f'{last:X}' if last else '-'
                print(f, f'{prev} → {code:X}', '前の段の長さ', f - start,
                      f'縦の速さ {s32(m, a + 0x22):.2f}', '画面 横', x, '縦', w16(m, a + 8),
                      '前の段で変わった横', x - x0 if last else 0)
                last, start, x0 = code, f, x
            if code == WALK and f - start == 40 and x < 400:
                put(e, 0xB03C, x - 120 if x > 160 else x + 120)
            return

    watch(STATE, frames=frames, hook=chain(bring(WALK, 250, 96), record))


def approach(e):
    # 先に右へスクロールし、番人の部屋の地形を原作の処理で読み込む。
    e.load((Path(D) / STATE).read_bytes())
    e.run(20)
    for _ in range(235):
        m = mem(e)
        x, y = w16(m, 0xF096), w16(m, 0xF098)
        put(e, 0xB03C, 168 if x < 1880 else 160)
        put(e, 0xB038, 104 if x < 1750 or y >= 1072 else 120)
        put(e, 0xB044, 0x1000)
        e.run(2)
    return e.save()


def jump(e, state, distance, frames):
    # 会話の手前から開始。番人は地図上の初期位置 (2192, 1153) を保つ。
    # 部屋の開始フラグ、敵の速度、当たり判定には触れない。
    e.load(state)
    a = 0xB3A0
    cx, cy = 1941, 1072
    put(e, 0xF096, cx)
    put(e, 0xF098, cy)
    put(e, a + 12, 2192 - cx)
    put(e, a + 8, 1153 - cy)
    put(e, 0xB03C, 2192 - distance - cx)
    put(e, 0xB038, 1184 - cy)
    e.run(60)
    m = mem(e)
    if w16(m, a) != WALK or w16(m, 0x8086) or w16(m, a + 8) + w16(m, 0xF098) != 1153:
        raise ValueError('番人の初期位置が違います')
    wake = start = None
    for f in range(frames):
        talk = w16(m, 0xDA1A) or w16(m, 0xDA1C)
        e.data.memory.assign(0xFFB044, '|u1', 16)
        e.step(['RIGHT'] if wake is None else ['A'] if talk and f % 16 < 3 else [])
        m = mem(e)
        clock = w16(m, 0x8076)  # 会話中は止まる
        if wake is None:
            if not w16(m, 0x8086):
                continue
            wake = clock
        code = w16(m, a)
        x = s32(m, a + 12) + s16(w16(m, 0xF096))
        y = s32(m, a + 8) + s16(w16(m, 0xF098))
        if start is None:
            if code != JUMP or s32(m, a + 0x22) >= -1.5:
                continue
            start, x0, y0, top = clock, x, y, y
            gap = abs(s32(m, a + 12) - s32(m, 0xB03C))
            wall = w16(m, 0xB714)
        top = min(top, y)
        if code == LAND:
            return (f'起動から離陸 {(start-wake) & 0xffff} f 間隔 {gap:.1f} px 壁判定 {wall} '
                    f'滞空 {(clock-start) & 0xffff} f 高さ {y0-top:.1f} px 横移動 {abs(x-x0):.1f} px')
    raise ValueError(f'初期間隔 {distance} px で着地まで測れません')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('frames', nargs='?', type=int)
    parser.add_argument('--jump', action='store_true')
    args = parser.parse_args()
    if args.jump:
        e = emu()
        state = approach(e)
        for distance in (144, 160, 200):
            print(f'配置 {distance} px', jump(e, state, distance, args.frames or 3600))
    else:
        phases(args.frames or 400)
