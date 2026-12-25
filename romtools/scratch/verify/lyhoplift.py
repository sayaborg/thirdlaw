"""第6面で浮遊中の敵の縦速度を1フレームずつ照合する。ROM の下向きが正。"""
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from leynos_watch import D, emu, mem, s32, w16
from lygap import solid, s


def check(state, frames):
    e = emu()
    e.load((Path(D) / (state + '.bin')).read_bytes())
    previous, counts = {}, Counter()
    for frame in range(frames):
        e.data.memory.assign(0xFFB044, '|u1', 16)
        m = mem(e)
        dialogue = w16(m, 0xDA1A) | w16(m, 0xDA1C)
        e.step(['A'] if dialogue and frame % 16 < 3 else [])
        m = mem(e)
        current = {}
        for a in range(0xB3A0, 0xB558, 0x2C):
            if w16(m, a) != 0x3060:
                continue
            x, y = s(w16(m, a + 12)), s(w16(m, a + 8))
            vy = int(s32(m, a + 0x22) * 65536)
            current[a] = vy, y, s(w16(m, 0xB038))
            if a not in previous:
                continue
            # $243A で重力を足し、$30AA で自機より48 px上の線と比べる。
            old, enemy, player = previous[a]
            lift = enemy >= player - 48
            g = int(s32(m, 0xB71E) * 65536)
            v = old + g - (0xC00 if lift else 0)
            # $3108 → $19C8。地形の表は画面の床より16 px上。
            probe = bool(solid(m, x, y - 16 + s8(w16(m, a + 0x16))))
            expected = max(-0x8000, v - 0x2000) if probe else v - (g >> 1)
            if vy != expected:
                raise ValueError(f'{state} {frame} f 機体 {a:04X} 縦速度 {vy} 予測 {expected}')
            counts[lift, probe] += 1
        previous = current
    print(state, sum(counts.values()), '件一致')
    return counts


def s8(value):
    return ((value + 128) & 255) - 128


if __name__ == '__main__':
    result = check('st_stage6_play', 1600) + check('st_scene6b', 1100)
    if len(result) != 4:
        raise SystemExit('上昇補正と地形の全組み合わせを確認できません')
    for (lift, probe), count in sorted(result.items()):
        print('上昇補正', int(lift), '地形', int(probe), count, '件')
