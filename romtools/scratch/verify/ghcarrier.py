"""ガンハザード 面 7-12（空母を奪う）：段取り・守備隊の機体（定義 $C2:BAE7）・空母の絵
  /tmp/venv/bin/python romtools/scratch/verify/ghcarrier.py go    → デバッグ画面から始めた状態 /tmp/gh79_7-12.st から東へ運び、見張りの話から終わりの会話まで。段ごとの状態を /tmp/gh712_<段>.st に残す
  /tmp/venv/bin/python romtools/scratch/verify/ghcarrier.py hull  → 空母の絵 ghcv.png（384 px の正方形）
空母は 1 枚目の背景（VRAM の $5000 語の地図）を、横へ読み足しながら描く。面の地図と当たりの表（主記憶 $7F）には出ないので、横へ動かしながら画面に出た列を集める。
地図は横 256 px で一巡し、すき間や左の外に反対の端の列が残る。水面より上は実際の画面と比べ、色の合わない点を抜く"""
import os
import struct
import sys
sys.path[:0] = [__file__.rsplit('/', 1)[0], __file__.rsplit('/', 3)[0]]
import numpy as np
from PIL import Image
import bg
from ghplant import glide, things
from ghplay import SUIT, Play, cam, two, u
GUARD = 0xBAE7


def open_(path): p = Play(path, 'ghcarrier'); p.save = lambda *a: None; return p


def go():
    p = open_('/tmp/gh79_7-12.st'); was = None
    for x in range(620, 4060, 8): p.guard(); glide(p, x + 8, 60, 8); p.step(p.talk() or [])
    for f in range(6000):
        w = p.w(); now = u(w, 0x1CE4); me = two(w, SUIT + 0x16)
        if now != was: print(f, '段', now, cam(w), things(w)[:260], '残りの点', u(w, 0x1C0A), '頁', len(p.pages), flush=True); open(f'/tmp/gh712_{now}.st', 'wb').write(p.e.save()); was = now
        p.guard(); t = p.talk(); foes = [a for a in range(0xE80, 0x1240, 0x40) if u(w, a) and u(w, a + 0x30) == GUARD]
        if now:
            for a in foes: p.put(a + 0x24, 1)   # 1 発で倒れるようにして、増援の出方だけを見る
        near = min((two(w, a + 0x16) - me for a in foes), key=abs, default=0)
        p.put(0x7555, 45); p.step(t if t is not None else ['RIGHT'] if not now and me + cam(w)[0] < 4150 else (['RIGHT' if near > 0 else 'LEFT'] if near and f % 24 < 3 else []) + (['Y'] if f % 6 < 3 else []))


def sheet(state):
    """1 枚目の背景の地図 256×256 px と、その横の送り"""
    b = bg.blocks(state); vram = b['VRA']; cg = struct.unpack('>256H', b['PPU'][63:575]); out = np.zeros((256, 256, 4), np.uint8)
    for i in range(1024):
        a = (0x5000 + i) * 2; e = vram[a] | vram[a + 1] << 8; t = np.array(bg.tile4(vram, (e & 0x3FF) * 32)).reshape(8, 8); y, x = divmod(i, 32)
        t = t[:, ::-1] if e & 0x4000 else t; t = t[::-1] if e & 0x8000 else t
        for v in np.unique(t):
            if v: c = cg[(e >> 10 & 7) * 16 + v]; out[y * 8:y * 8 + 8, x * 8:x * 8 + 8][t == v] = ((c & 31) * 8, (c >> 5 & 31) * 8, (c >> 10 & 31) * 8, 255)
    return out, ((bg.regs(b['PPU'])[0][0]['h'] & 0x3FF ^ 0x200) - 0x200)


def hold(p, x, y):
    for _ in range(45): p.put(0x1CE4, 3); glide(p, x, y, 16); p.step([])


def hull(wide=384, high=117, sea=69, left=8):
    p = open_('/tmp/gh712_6.st'); art = np.zeros((256, 512, 4), np.uint8); miss = np.zeros((high, wide), int)
    for y, xs in ((120, range(4030, 4470, 60)), (330, range(4450, 4020, -60))):
        for x in xs:
            hold(p, x, y); im, h = sheet(p.e.save())
            for q in range(8, 248):
                if 0 <= h + q < 512: col = im[:, (h + q) % 256]; on = col[:, 3] > 0; art[on, h + q] = col[on]
    art = art[:high, :wide]
    for x in (4080, 4030):   # 艦の左半分：絵の (0, 0) は地図の (4032, 192)
        hold(p, x, 300); c = cam(p.w()); shot = np.array(p.e.em.get_screen()).astype(int); dx, dy = 4032 - c[0], 27
        for q in range(200):
            if 8 <= q + dx < 248: miss[:sea, q] += np.where(np.abs(shot[dy:dy + sea, q + dx] - art[:sea, q, :3]).sum(1) < 12, 1, -1)
    art[miss < 0] = 0; art[50:, :left][miss[50:, :left] <= 0] = 0
    out = np.zeros((wide, wide, 4), np.uint8); top = (wide - high) // 2; out[top:top + high] = art
    Image.fromarray(out).save(os.path.join(__file__.rsplit('/', 4)[0], 'assets', 'original', 'sprites', 'gunhazard', 'ghcv.png'))


if __name__ == '__main__': {'go': go, 'hull': hull}[sys.argv[1]]()
