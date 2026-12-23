"""ヴァルケン ステージ1 の終わり：最後の敵が落ちて爆発したあとの、床の穴の絵と当たりを取り出す（$82:AB0E の間に、地図の行が上から書きかわる。実機）。
敵の戦いの状態から、耐久を 2 回尽きさせて、書きかわりが終わった 260 f 後の地図を、戦いの前の地図と比べる。
使い方: python3 romtools/valken_hole.py → assets/original/sprites/scene0/hole.png と、romdata/scenes/scene_00_hole.npy（当たりの値。tools/make_stage1.py が使う）・scene_00_hole.json（左上のます）"""
import json, os, struct
import numpy as np
from PIL import Image
import emu
from snesgfx import blocks, tile4, rgb555, CG_OFF

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original')
W, H, BOSS_HP, HP, AT = 352, 64, 0x15EC + 0x0A, 0x14D4, 260   # 地図のます、最後の敵と自機の耐久の番地、書きかわりが終わっている f（2 段目が尽きてから）

def look(e):
    b = blocks(e.save()); r = np.frombuffer(b['RAM'], np.uint8)[0x10000:]
    lo = r[0x2B92:0x2B92 + W * H].astype(int); hi = np.unpackbits(r[0x1312:0x1312 + W * H // 8]).astype(int)
    return r, b['VRA'], struct.unpack('>256H', b['PPU'][CG_OFF:CG_OFF + 512]), (lo + 256 * hi).reshape(H, W)

def main():
    e = emu.Emu('v'); e.load(open(os.path.join(ROOT, 'romdata/states/st_boss_real.bin'), 'rb').read())
    put = lambda a, v: [e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]
    for _ in range(200): put(HP, 232); e.step()
    before = look(e)[3]
    for f in range(150 + AT):   # 1 段目を 5 f 目、2 段目を 150 f 目に尽きさせる
        if f in (5, 150): put(BOSS_HP, 0xFFFF)
        if f < 150: put(HP, 232)
        e.step()
    r, vram, cg, now = look(e); ch = np.argwhere(before != now); (y0, x0), (y1, x1) = ch.min(0), ch.max(0) + 1
    im = np.zeros(((y1 - y0) * 16, (x1 - x0) * 16, 4), np.uint8)
    for y in range(y0, y1):
        for x in range(x0, x1):
            for q in range(4):   # ブロックの絵：タイル 4 個（$7F0112＋8×番号）
                t = struct.unpack_from('<H', r, 0x112 + 8 * now[y, x] + 2 * q)[0]; p = tile4(vram, (t & 1023) * 32)
                if t & 0x4000: p = p[:, ::-1]
                if t & 0x8000: p = p[::-1]
                a, b = (y - y0) * 16 + q // 2 * 8, (x - x0) * 16 + q % 2 * 8
                for c in np.argwhere(p): im[a + c[0], b + c[1]] = (*rgb555(cg[(t >> 10 & 7) * 16 + p[tuple(c)]]), 255)
    Image.fromarray(im).save(os.path.join(ROOT, 'sprites/scene0/hole.png'))
    np.save(os.path.join(ROOT, 'romdata/scenes/scene_00_hole.npy'), r[0x1112 + now[y0:y1, x0:x1]])
    json.dump({'at': [int(x0), int(y0)]}, open(os.path.join(ROOT, 'romdata/scenes/scene_00_hole.json'), 'w')); print('穴', x0, y0, x1, y1)

if __name__ == '__main__': main()
