# レイノス2：出撃の準備の画面を、機体を選んでから決まったボタンで動かし、装備の組の変化を出す（検証 634 章）。
# 使い方：python3 -W ignore romtools/scratch/verify/l2prepkeys.py 機体の番号(0〜7) "DOWN*3 B LEFT B" [画面を置く所.png（リポジトリの外）]
# --all で全 8 機を同じ保存状態から選ぶ。出力は機体、武器、装置、装甲と点の順。
#   決めるのは B、もどるのは A（実機の並び）。1 つ押すごとに、装置 4 つ・武器 7 つ・[装甲の種類, 段, MOBILE, WEAPON, REPAIR] を出す。
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from rom_paths import SATURN_SAVE
from saturn_emu import Sat
from PIL import Image


def press(e, key):
    e.run(6, [key])
    e.run({'B': 120, 'A': 80}.get(key, 40))


def pick_body(e, body):
    if body not in range(8):
        raise ValueError('機体の番号は 0〜7')
    for i in range(8):
        e.poke8(0x0605DE19 + i, 1)  # 機体選択を解放
    move = ['LEFT'] if body == 0 else ['RIGHT'] * (body - 1)
    for key in ['DOWN'] * 4 + ['B'] + move + ['B']:
        press(e, key)
    e.run(100)
    if e.peek8(0x0605DE08) != body:
        raise RuntimeError('選んだ機体と一致しません')


def launch_weapon(W, weapon):
    """AS-7ES の枠 2 を変更して任務 1 に入る。絵も出撃時に読み込ませる。"""
    e = W.e
    W.load('l2_setup2.st')
    e.run(2)
    for _ in range(5):
        e.run(6, ['DOWN'])
        e.run(12)
    e.poke8(0x0606EA4C, weapon)
    e.run(6, ['B'])
    e.run(200)
    for _ in range(52):
        e.run(6, ['B'])
        e.run(100)
        if e.peek16(0x060189A8) == 700 and e.peek16(0x0602536A) == 448:
            e.run(180)
            if W.slot(2)[0] >> 8 != weapon:
                raise RuntimeError(f'枠 2 が武器 {weapon} ではありません')
            return
    raise RuntimeError('任務 1 に入れません')


if __name__ == '__main__':
    e = Sat(); e.run(2); e.load((SATURN_SAVE / 'l2_setup2.st').read_bytes()); e.run(1)
    row = lambda a, n: [e.peek8(a + k) for k in range(n)]
    if sys.argv[1:] == ['--all']:
        start = e.save()
        for body in range(8):
            e.load(start)
            pick_body(e, body)
            print(body, *row(0x0606EA4A, 7), *row(0x0606EA5A, 4), *row(0x0605DE09, 5), flush=True)
        sys.exit()
    body, keys = int(sys.argv[1]), sys.argv[2].split()
    pick_body(e, body)
    shots = []
    def show(k): print('%-6s 装置 %s 武器 %s 装甲と点 %s' % (k, row(0x606EA5A, 4), row(0x606EA4A, 7), row(0x605DE09, 5))); shots.append(e.img().copy())
    show('始め')
    for k in keys:
        k, _, n = k.partition('*')
        for _ in range(int(n or 1)): press(e, k)
        show(k)
    if len(sys.argv) > 3:
        w, h = shots[0].size; im = Image.new('RGB', (w * 3, h * ((len(shots) + 2) // 3)))
        for i, s in enumerate(shots): im.paste(s, (i % 3 * w, i // 3 * h))
        im.save(sys.argv[3])
