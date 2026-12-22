"""レイノス（MD）：何枚ものスプライトを組んで描かれる物を、部品（タイルの番号の範囲）ごとに切る。ほかの物と重なって写っていても混ざらない。
  python3 romtools/leynos_tile_cut.py -> assets/original/sprites/leynos/parts/*.png と pos.json（絵の中の「物体の中心」の位置。右向きで写る物は、そのまま右向き）
  tools/make_leynos.py が読む。物は、置かれた物を自機の近くの画面へ運ぶ（bring）か、置く処理と同じ並びで枠に書きこんで（put）撮る。"""
import os, sys, json
here = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [here]
import numpy as np, mdgfx
from PIL import Image
from leynos_watch import watch, bring, mem, w16, s16
OUT = os.path.join(here, '..', 'assets/original/sprites/leynos/parts'); os.makedirs(OUT, exist_ok=True); POS = {}
def chain(*h): return lambda e, m, f: [k(e, m, f) for k in h]
def put(at, bs):   # フレーム at に、空いた物の枠へ書きこむ
    def hk(e, m, f):
        if f != at: return
        a = next(a for a in range(0xB3A0, 0xB710, 0x2C) if w16(m, a) == 0)
        for i, b in enumerate(bs + [0] * (0x2C - len(bs))): e.data.memory.assign(0xFF0000 + a + i, '|u1', int(m[0xF0D3]) if b is None else b)
    return hk
flag = lambda e, m, f: e.data.memory.assign(0xFF8086, '|u1', 1)   # 番人の部屋に入った印
def cut(e, a, parts):   # parts：名前 → (タイルの番号の範囲, 置き場の基準。None なら物体の中心、'c' ならその絵のまん中)
    m = mem(e); cx, cy = s16(w16(m, a + 0xC)), s16(w16(m, a + 8)); P = mdgfx.parse(e.save())
    pal = [tuple(((int(m[0xFA80 + 2 * i]) << 8 | int(m[0xFA81 + 2 * i])) >> k & 7) * 36 for k in (1, 5, 9)) for i in range(64)]
    for name, (lo, hi, base) in parts.items():
        ss = [s for s in mdgfx.sprites(P, True) if lo <= s['tile'] < hi and abs(s['x'] - cx) < 140 and abs(s['y'] - cy) < 100]
        if base == 'c': ss = ss[:1]
        x0 = min(s['x'] for s in ss); y0 = min(s['y'] for s in ss); im = np.zeros((max(s['y'] + s['h'] * 8 for s in ss) - y0, max(s['x'] + s['w'] * 8 for s in ss) - x0, 4), np.uint8)
        for s in reversed(ss):   # 一覧の先の物が手前
            q = np.zeros((s['h'] * 8, s['w'] * 8), np.uint8)
            for tx in range(s['w']):
                for ty in range(s['h']): q[ty * 8:ty * 8 + 8, tx * 8:tx * 8 + 8] = mdgfx.tile(P, s['tile'] + tx * s['h'] + ty, True)
            if s['hf']: q = q[:, ::-1]
            if s['vf']: q = q[::-1]
            y, x = s['y'] - y0, s['x'] - x0; d = im[y:y + q.shape[0], x:x + q.shape[1]]; d[q > 0, 3] = 255
            for i in np.unique(q[q > 0]): d[q == i, :3] = pal[s['pal'] * 16 + i]
        Image.fromarray(im).save(os.path.join(OUT, name + '.png')); POS[name] = [im.shape[1] // 2, im.shape[0] // 2] if base == 'c' else [cx - x0, cy - y0]; print(name, im.shape[1::-1], POS[name])
def shoot(state, h, hook, at, parts, slots=range(0xB3A0, 0xB710, 0x2C), bot=None):   # at：撮るフレーム
    def hk(e, m, f):
        if f == at: cut(e, next(a for a in slots if w16(m, a) == h), parts)
    watch(state, at + 1, bot, hook=chain(hook, hk))
# 4 面目の番人（$6148）：柱と、まわりを回る板（表 $D81E の 5 通りの絵）。追う弾（$6846）
shoot('st_scene4c.bin', 0x6148, bring(0x6148, 200, 110), 30, {'lyu_drum': (0x6E, 0x8E, None), 'lyu_panel0': (0x8E, 0x91, 'c'), 'lyu_panel1': (0x91, 0x94, 'c'), 'lyu_panel2': (0x94, 0x97, 'c'), 'lyu_panel3': (0x97, 0x9D, 'c'), 'lyu_panel4': (0x9D, 0xA3, 'c')})
shoot('st_scene4c.bin', 0x6846, bring(0x6148, 240, 120), 80, {'lyu_home': (0x425, 0x427, 'c')}, range(0xAE78, 0xB710, 0x2C))
# 6 面目の最後の番人（$3620）
shoot('st_scene6c.bin', 0x3620, chain(flag, bring(0x3620, 220, 96)), 133, {'lyu_mech': (0x97, 0xEF, None)}, bot=lambda f, m: ['RIGHT'])
# せり出す砲（$2C64）：台と、せり出し切った本体（銃身は表 $2DF8 の 3 通りのうちの 1 つ）
shoot('st_scene6c.bin', 0x2C64, put(5, [0x2C, 0x64, 0, 0x87, 0, 0, 0, 1, 0, 100, 0, 0, 0, 150, 0, 0, 0xD, 0, 0, 0, None, 1, 0, 0, 3, 0x50]), 45, {'lyu_popBase': (0x220, 0x228, None), 'lyu_popGun': (0x200, 0x220, None)})
json.dump(POS, open(os.path.join(OUT, 'pos.json'), 'w'))
