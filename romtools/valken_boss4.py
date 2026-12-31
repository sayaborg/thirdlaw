#!/usr/bin/env python3
"""ヴァルケン場面 4 の大型機（種類 4C）の体と腕の絵を、実機の物の表（OAM）の駒から集めて描く。物の位置を毎 f 画面のまん中へ書きこんで、体だけ・腕だけを写す。
まわりを流れる火の粉も同じ色の組なので、駒の置き方（物の位置からのずれ・番号）が半分より多くの f で同じ物だけを使う。
使い方：python3 -W ignore romtools/valken_boss4.py → assets/original/sprites/scene4/oam_boss_body.png、oam_boss_arm0.png（飛ぶ時の、爪を閉じた形。待つ間に爪が開く形 oam_boss_arm1.png は valken_shots.py が作る。背中の炎も同じ所）。絵のまん中が物の位置"""
import os, struct
from collections import Counter
from PIL import Image
from emu import Emu
from snesgfx import parse2, obj_list, tile4, rgb555
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original')
W_, H_, MID = 224, 160, (128, 112); BODY, ARM = 0x15B2, 0x1578   # 物の枠（実：処理 $82:C709 と $82:C641）
e = Emu('v')
def put(a, v):
    for i in (0, 1): e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255)
def word(a): return struct.unpack_from('<h', e.ram()[0x7E0000], a)[0]

def shoot(who, other, frames=48):
    """who をまん中に、other を画面の外に置いて写す → [(f の数, 駒の一覧)]、終わりの状態"""
    n, seen = Counter(), []
    x = y = 0
    for f in range(frames):
        px, py = x, y   # 画面に出ているのは 1 つ前の f の位置
        for b, x in ((who, MID[0]), (other, 900)): put(b + 0x22, x); put(b + 0x26, MID[1]); put(b + 0x18, 0); put(b + 0x1C, 0)
        put(0x14D4, 256); e.step(['B'] if word(0x3CE) & 255 == 1 and f % 8 < 4 else []); x, y = word(who + 0x22), word(who + 0x26)
        if f < 8: continue
        P = parse2(e.save())
        k = [(q['x'] - px, q['y'] + 1 - py, q['name'], q['size'], bool(q['hf']), bool(q['vf'])) for q in obj_list(P, 3) if q['pal'] == 6 and abs(q['x'] - px) < 130 and abs(q['y'] - py) < 90]; seen.append((k, P))
    return seen

def draw(ks, P):
    im = Image.new('RGBA', (W_, H_))
    for dx, dy, name, size, hf, vf in reversed(ks):
        for ty in range(size // 8):
            for tx in range(size // 8):
                t = tile4(P['vram'], 0x8000 + (name + tx + 16 * ty) * 32)
                for y in range(8):
                    for x in range(8):
                        if not t[y, x]: continue
                        X, Y = tx * 8 + x, ty * 8 + y
                        X = W_ // 2 + dx + (size - 1 - X if hf else X); Y = H_ // 2 + dy + (size - 1 - Y if vf else Y)
                        if 0 <= X < W_ and 0 <= Y < H_: im.putpixel((X, Y), (*rgb555(P['cg'][128 + 96 + t[y, x]]), 255))
    return im

e.load(open(os.path.join(ROOT, 'romdata', 'states', 'st_s4_at_1112_1656.bin'), 'rb').read())
for t in range(270): put(0x14D4, 256); e.step(['B'] if word(0x3CE) & 255 == 1 and t % 8 < 4 else [])
for name, who, other in (('body', BODY, ARM), ('arm', ARM, BODY)):
    S = shoot(who, other); c = Counter(q for k, _ in S for q in set(k)); keep = {q for q, v in c.items() if v > len(S) * (0.5 if name == 'body' else 0.2)}
    poses = Counter(tuple(q for q in k if q in keep) for k, _ in S); print(name, len(S), [(len(p), v) for p, v in poses.most_common(6)])
    for i, (p, _) in enumerate(poses.most_common(1)):
        P = next(P for k, P in S if tuple(q for q in k if q in keep) == p); im = draw(p, P); print(im.getbbox())
        im.save(os.path.join(ROOT, 'sprites', 'scene4', 'oam_boss_%s.png' % (name if name == 'body' else name + str(i))))
