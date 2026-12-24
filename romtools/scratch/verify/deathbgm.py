# 自機が倒れたあと、曲が止まるか・替わるかを、音の大きさ（20 f ごとの実効値）で見る。倒れない時の同じ f と並べる（検証 561 章）。使い方：python3 -W ignore deathbgm.py v|l2 状態 [f 数]
import sys; sys.path[:0] = ['romtools']; import numpy as np
g, st = sys.argv[1:3]; N = int(sys.argv[3]) if len(sys.argv) > 3 else 400; O = []
for die in (0, 1):
    if g == 'v':
        from emu import Emu
        if not die: e = Emu('v')
        e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); hp = lambda v: e.data.memory.assign(0x7E14D4, '<u2', v); aud = lambda: e.em.get_audio().astype(float)
    else:
        import leynos2_weapon_fire as W
        e = W.e; W.load(st + '.st'); hp = lambda v: (e.poke8(0x060189A8, v >> 8), e.poke8(0x060189A9, v & 255)); e.rec = True
        def aud(): a = np.concatenate(e.aud).astype(float) if e.aud else np.zeros(2); e.aud = []; return a
    r = []; hist = []
    for f in range(-40, N):
        if die and f == 0: hp(0 if g == 'v' else 0xFFFF)
        elif not die or f < 0: hp(256 if g == 'v' else 700)
        e.step([]); r.append((aud() ** 2).mean())
        if len(r) == 20: hist.append(int(np.mean(r) ** .5)); r = []
    print('倒れた' if die else '倒れない', '20 f ごと（始めの 2 つは倒れる前）', hist)
