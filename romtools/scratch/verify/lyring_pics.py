"""試作 368：レイノス 8c の 2 回目の相手の輪の節（$B6E0）と、最後の相手の小さい敵（$4CB8）の絵を撮る。 python3 lyring_pics.py ring|drone 出力フォルダ
 どちらも、上から時計回りの向きの、上〜右の 1/4 周ぶんだけを撮る（原作の表 $B7AC・$BA46 も、残りの向きは左右・上下を返して使う）。
 ring：輪が出ている間に、表 $B7AC の節 5 枚と先 1 枚のタイルを VRAM から組む → lyu_ring0〜4・lyu_ringE
 drone：物のまわり 32×32 を切る → lyu_drone0〜2（上・右上・右）。出てから初めて曲がるまでは色の組 2（語 $C20C。緑）なので lyu_droneG0、曲がったあとは表 $BA46 の語（色の組 0）なので、同じ形を組 0 で描いて lyu_drone0（検証 509.3）"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(HERE, '..', '..'), os.path.join(HERE, '..', 'leynos')]
import numpy as np
from PIL import Image
from leynos_verify import nav
from leynos_watch import emu, mem, w16, s16, D, SLOTS
import mdgfx
def draw(P, pal, s, img, ox, oy):   # leynos_spr.py の draw と同じ（あちらは読みこむとエミュレータをもう 1 つ作る）
    for tx in range(s['w']):
        for ty in range(s['h']):
            t = mdgfx.tile(P, s['tile'] + tx * s['h'] + ty, True); t = t[:, ::-1] if s['hf'] else t; t = t[::-1] if s['vf'] else t
            px = s['x'] + (s['w'] - 1 - tx if s['hf'] else tx) * 8 - ox; py = s['y'] + (s['h'] - 1 - ty if s['vf'] else ty) * 8 - oy
            for y in range(8):
                for x in range(8):
                    if t[y, x] and 0 <= py + y < img.shape[0] and 0 <= px + x < img.shape[1]: img[py + y, px + x] = (*pal[s['pal'] * 16 + t[y, x]], 255)
kind, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
e = emu(); e.load(open(D + 'st_scene8c.bin', 'rb').read()); e.run(1); bot = nav('8c', [(73, 128), (1250, 1430), (2400, 1390)], gravity=False, margin=(10, 14)); m = mem(e)
def put(a, v): e.data.memory.assign(0xFF0000 + a, '|u1', v & 255)
def word(a, v): e.data.memory.assign(0xFF0000 + a, '>i2', v)
def crop(x, y, r, group=None):   # group：色の組を替えて描く
    P = mdgfx.parse(e.save()); sp = mdgfx.sprites(P, True); pal = pals()
    img = np.zeros((2 * r, 2 * r, 4), np.uint8)
    for s in reversed(sp):
        cx, cy = s['x'] + s['w'] * 4, s['y'] + s['h'] * 4
        if abs(cx - x) < r * 0.6 and abs(cy - y) < r * 0.6: draw(P, pal, s if group is None else {**s, 'pal': group}, img, x - r, y - r)
    return Image.fromarray(img)
RING = {'0': (0x100, 2, 4), '1': (0x108, 3, 4), '2': (0x120, 4, 4), '3': (0x114, 4, 3), '4': (0x130, 4, 2), 'E': (0x138, 3, 3)}   # 名前の終わり：(タイル, 横, 縦)。表 $B7AC と、先の飾り $C138
DRONE = {4: 0, 3: 1, 2: 2}   # 原作の向き（0 下から反時計回り）→ 絵の番号
def pals(): return [(((w >> 1) & 7) * 36, ((w >> 5) & 7) * 36, ((w >> 9) & 7) * 36) for w in [int(m[0xfa80 + 2 * i]) << 8 | int(m[0xfa81 + 2 * i]) for i in range(64)]]
slot = None; got = {}; held = {}   # held：物の枠 → (向き, その向きが続いたフレーム)。絵は向きより遅れて変わるので、8 f 続いてから撮る
for f in range(20000):
    put(0xB044, 100); e.step(bot(f, m) if slot is None else ['A'] if f % 16 < 2 else []); m = mem(e)
    if kind == 'ring':
        slot = next((a for a in SLOTS if w16(m, a) == 0x52A2), None)
        if slot is None or w16(m, slot + 0x28) != 1 or w16(m, slot + 0x2A) < 80: continue
        P = mdgfx.parse(e.save())
        for n, (tile, sw, sh) in RING.items():
            img = np.zeros((sh * 8, sw * 8, 4), np.uint8); draw(P, pals(), dict(x=0, y=0, w=sw, h=sh, tile=tile, hf=0, vf=0, pal=2), img, 0, 0); Image.fromarray(img).save('%s/lyu_ring%s.png' % (out, n))
        break
    else:
        if slot is None and any(w16(m, a) == 0x3DE6 for a in SLOTS): slot = 1   # 最後の相手が出た：あとは会話を送るだけ
        for a in SLOTS:
            if w16(m, a) == 0x4CB8:
                d, x, y = w16(m, a + 0x2A), s16(w16(m, a + 0xC)), s16(w16(m, a + 8))
                held[a] = (d, held[a][1] + 1) if a in held and held[a][0] == d else (d, 0)
                if held[a][1] < 8: continue
                if d not in DRONE or not (20 < x < 300 and 20 < y < 200): continue
                im = crop(x, y, 16)
                if d == 4: got.setdefault('G', []).append((int((np.asarray(im)[..., 3] > 0).sum()), len(got.get('G', [])), im)); im = crop(x, y, 16, 0)
                got.setdefault(d, []).append((int((np.asarray(im)[..., 3] > 0).sum()), len(got.get(d, [])), im))
        if all(len(got.get(d, [])) >= 12 for d in DRONE): break
if kind == 'drone':   # ほかの物（噴射・火花）が重ならない、いちばん点の少ない 1 枚
    for d, n in {**DRONE, 'G': 'G0'}.items(): min(got[d])[2].save('%s/lyu_drone%s.png' % (out, n)); print(d, min(got[d])[:2])
