"""レイノス2 の V-SHIELD。B を押す長さと間隔、残りの力を変えて防御と音の開始を測る。
python3 romtools/scratch/verify/l2vshieldtiming.py [--launch] [--export-plate]
--launch では準備画面で枠 2 を変更して任務 1 に入る。省略時は任務中に枠 2 を変更する。
--export-plate では出撃後の VDP1 から盾の絵を取り出す。
"""
import argparse
from pathlib import Path

import l2energy as energy
from leynos2_vdp1 import cmds, parse, tex

W, e = energy.W, energy.e
HP = 0x060189A8
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--launch', action='store_true')
parser.add_argument('--export-plate', action='store_true')
args = parser.parse_args()


def prepare(state):
    W.load(state)
    e.run(2)
    W.setslot(2, 4)
    e.run(10)


def launch():
    W.load('l2_setup2.st')
    e.run(2)
    for _ in range(5):
        e.run(6, ['DOWN'])
        e.run(12)
    e.poke8(0x0606EA4C, 4)
    e.run(6, ['B'])
    e.run(200)
    for _ in range(52):
        e.run(6, ['B'])
        e.run(100)
        if e.peek16(HP) == 700 and e.peek16(0x0602536A) == 448:
            e.run(180)
            if W.slot(2)[0] >> 8 != 4:
                raise RuntimeError('枠 2 が V-SHIELD ではありません')
            return
    raise RuntimeError('任務 1 に入れません')


def plate(vram):
    # 枠 2 の板。通常の盾は枠 3 ($10020)。
    return next((c for c in cmds(vram) if c['cmd'] <= 2 and c['src'] == 0xE020
                 and (c['w'], c['h']) == (24, 40)), None)


def export_plate(start):
    from PIL import Image
    e.run(13, ['B'])
    vram, _, colors = parse(e.save())
    cmd = plate(vram)
    if not cmd:
        raise ValueError('V-SHIELD の描画命令がありません')
    path = Path(__file__).resolve().parents[3] / 'assets/original/sprites/leynos2/body/vplate.png'
    Image.fromarray(tex(vram, colors, cmd)).save(path)
    e.load(start)


def measure(start, keys, power, check_plate=False):
    state = bytearray(start)
    state[energy.off(160)] = power >> 8
    state[energy.off(161)] = power & 255
    e.load(bytes(state))
    sound, active, hits = [], [], []
    drawn, positions = [], []
    for f, pressed in enumerate(keys):
        for c in range(8):
            e.poke8(0x06004DB4 + 4 * c, 0)
            e.poke8(0x06004DB5 + 4 * c, 0x28)
        before = e.peek16(HP)
        e.step(['B'] if pressed else [])
        positions.append(tuple(e.peek16(0x060189FC + 2 * i) for i in range(4)))
        if check_plate and plate(parse(e.save())[0]):
            drawn.append(f)
        if all(e.peek16(0x06025296 + 4 * i) == 0 for i in range(6)):
            active.append(f)
        if any(e.peek16(0x06004DB4 + 4 * c) == 0x82 for c in range(8)):
            sound.append(f)
        if e.peek16(HP) < before:
            hits.append(f)
    if check_plate:
        expected = list(range(7, len(active) + 5)) if active else []
        if drawn != expected:
            raise ValueError(f'盾の描画フレームが違います {drawn}')
    return active, sound, hits, positions, energy.g(160)


if args.launch or args.export_plate:
    launch()
else:
    prepare('l2_m1_play.st')
start = e.save()
if args.export_plate:
    export_plate(start)
for count, power in [(1, 650), (7, 650), (8, 650), (19, 650), (23, 1), (23, 0)]:
    active, sound, _, _, after = measure(start, [True] * count + [False] * 14, power, args.launch or args.export_plate)
    print('押す', count, '力', power, '→', after, '防御', len(active), 'f  音', sound, flush=True)
for again in (12, 13, 14):
    active, sound, _, _, _ = measure(start, [f in (0, again) for f in range(30)], 650)
    print('再入力', again, '防御', active, '音', sound, flush=True)

prepare('l2_run_m1_12000.st')
start = e.save()
for held, power in [(False, 650), (True, 650), (True, 0)]:
    _, _, hits, positions, after = measure(start, [held] * 92, power)
    if not held:
        reference = positions
    elif positions != reference:
        raise ValueError('防御入力で機体の移動が変わりました')
    print('防御入力', held, '力', power, '→', after, '耐久', e.peek16(HP), '被弾', hits, flush=True)
