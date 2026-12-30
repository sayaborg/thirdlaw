"""ガンハザード 面 7-9（“赤ザメ”の要塞）：盾の機体を連れて奥の通路へ入り直した時の、大型機ミドガルズオルム（定義 $C2:BCFE、脚本 $A9:9D22）を測る。
先に start：デバッグ画面の FRIEND で SHIELD を選んで 7-9C へ入った状態（/tmp/ghmid_in.st）を用意する。僚機の耐久は 1 で始まるので、満タンに書き直しながら進める
mouth：口を開ける時の姿（/tmp/ghmid_mouth.st）、fire：小さい砲を撃つ時の砲の向きと弾の出る所"""
import sys
sys.path[:0] = [__file__.rsplit('/', 1)[0], __file__.rsplit('/', 3)[0]]
from ghplay import SUIT, Play, u, two
FOE, GUN = 0xBCFE, 0xDDE2


def boss(w): return next((a for a in range(0xE80, 0x1340, 0x40) if u(w, a) and u(w, a + 0x30) == FOE), None)


def step(p, keys=()):
    p.step(p.talk() or list(keys)); q = u(p.w(), 0x1C4A); p.put(SUIT + 0x24, 7000)
    if q: p.put(q + 0x24, 3000)


def open_(path): p = Play(path, 'ghmid'); p.save = lambda *a: None; return p


def mouth():
    p = open_('/tmp/ghmid_in.st')
    while not (a := boss(p.w())) or two(p.w(), a + 0x2C) > 6 or two(p.w(), a + 0x16) > 230: step(p)
    open('/tmp/ghmid_mouth.st', 'wb').write(p.e.save())


def fire():
    p = open_('/tmp/ghmid_mouth.st')
    while not any(u(p.w(), b) == GUN for b in range(0x8C0, 0xE00, 0x40)): step(p)
    st = p.e.save()
    for y in range(30, 170, 8):
        p.e.load(st); had = set(); s = lambda v: ((v ^ 0x80000000) - 0x80000000) / 65536
        for f in range(56):
            p.put(SUIT + 0x16, 70); p.put(SUIT + 0x1A, y); p.put(SUIT + 0x10, 0); p.put(SUIT + 0x12, 0); step(p); w = p.w(); a = boss(w); now = {b for b in range(0x8C0, 0xE00, 0x40) if u(w, b) == GUN}
            for b in now - had: print(y, f, '向き %X' % u(w, a + 0x36), '出る所', two(w, b + 0x16) - two(w, a + 0x16), two(w, b + 0x1A) - two(w, a + 0x1A), '速さ', [round(s(u(w, b + o) | u(w, b + o + 2) << 16), 2) for o in (0xC, 0x10)], flush=True)
            had = now


if __name__ == '__main__': {'mouth': mouth, 'fire': fire}[sys.argv[1]]()
