"""レイノス2 の SCREEN と SCREEN_2 の表示時間・絵・位置を照合する。--export は絵を保存する。"""
import argparse
from pathlib import Path

from PIL import Image

import l2energy as energy
from l2prepkeys import launch_weapon
from leynos2_vdp1 import cmds, parse, tex

SPRITES = [0xE020, 0xE140, 0xE3E0, 0xE680, 0xE880, 0xEA80, 0xEC40]
TOP = [2, 2, 8, 15, 22, 29, 38]
DEST = Path(__file__).resolve().parents[3] / 'assets/original/sprites/leynos2/body'


def measure(weapon):
    launch_weapon(energy.W, weapon)
    e = energy.e
    start = e.save()
    images = {}
    # 表示されている間だけ絵が進む。離すと 2 f 残り、消えた次の f から再表示できる。
    for held, gap, again in [(30, 0, 0), (1, 0, 0), (5, 1, 5), (2, 4, 3)]:
        e.load(start)
        expected = list(range(2, held + 3))
        if again:
            press = held + gap + 1
            expected += list(range(max(held + 4, press + 1), press + again + 2))
        actual = []
        for f in range(1, held + gap + again + 5):
            e.step(['B'] if f <= held or held + gap < f <= held + gap + again else [])
            vram, _, colors = parse(e.save())
            draw = {c['src']: c for c in cmds(vram) if c['cmd'] <= 2}
            for src in SPRITES:
                if src not in draw:
                    continue
                k = SPRITES.index(src)
                if k != len(actual) // 2 % 7:
                    raise ValueError(f'{f} f のコマが違います {k}')
                actual.append(f)
                if k not in images:
                    c = draw[src]
                    x, y = c['xy'][0]
                    tx, ty = draw[0x8020]['xy'][0]
                    if x - tx != 20 - c['w'] // 2 or y - ty != TOP[k]:
                        raise ValueError(f'{k} の位置が違います')
                    images[k] = Image.fromarray(tex(vram, colors, c))
        if actual != expected:
            raise ValueError(f'武器 {weapon} 表示 {actual} 期待 {expected}')
        print('武器', weapon, '入力', held, gap, again, '表示', actual, flush=True)
    return images


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--export', action='store_true')
    args = parser.parse_args()
    first = measure(6)
    second = measure(63)
    for i in range(7):
        if first[i] != second[i]:
            raise ValueError(f'{i} の絵が違います')
        if args.export:
            first[i].save(DEST / f'screen{i}.png')
