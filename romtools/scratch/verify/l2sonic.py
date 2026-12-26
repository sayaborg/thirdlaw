"""任務 1 で G-SONIC の拳・光・弾数を照合する。--export は拳と溜めの光を保存する。"""
import argparse
from pathlib import Path

from PIL import Image

import l2energy as energy
from l2prepkeys import launch_weapon
from leynos2_vdp1 import cmds, parse, tex

# 枠 2 の絵。拳の後ろに続く 6 枚は溜め。放った後の波は leynos2_shot_art.py。
FIST = 0xE020
LIGHT = [0xE0E0, 0xE160, 0xE240, 0xE340, 0xE480, 0xE5E0]
DEST = Path(__file__).resolve().parents[3] / 'assets/original/sprites/leynos2/body'


def measure(export=False):
    e, W = energy.e, energy.W
    start = W.slot(2)[4]
    frames, lights, shift, images = [], [], {}, {}
    for f in range(1, 38):
        e.step(['B'] if f <= 2 else [])
        vram, _, colors = parse(e.save())
        draw = {c['src']: c for c in cmds(vram) if c['cmd'] <= 2}
        if W.slot(2)[4] != start - int(f >= 19):
            raise ValueError(f'{f} f の弾数が一致しません')
        if FIST in draw:
            frames.append(f)
            x = draw[FIST]['xy'][0][0]
            shift[f] = x - draw[0x93E0]['xy'][0][0]
        for k, src in enumerate([FIST, *LIGHT]):
            if src not in draw:
                continue
            if k:
                lights.append((f, k))
            if export and k not in images:
                images[k] = Image.fromarray(tex(vram, colors, draw[src]))
    if frames != list(range(2, 36)) or max(shift, key=shift.get) != 19:
        raise ValueError(f'拳の表示または伸びが一致しません {shift}')
    expected = [1] * 4 + [2] * 4 + [3] * 4 + [4, 5, 6] * 3
    if lights != list(enumerate(expected, 2)):
        raise ValueError(f'光の順が一致しません {lights}')
    for k, image in images.items():
        image.save(DEST / f'sonic{k}.png')
    print('G-SONIC 拳 2〜35 f、発射 19 f、光 2〜22 f。前腕からの距離 px', shift)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--export', action='store_true')
    args = parser.parse_args()
    launch_weapon(energy.W, 8)
    measure(args.export)
