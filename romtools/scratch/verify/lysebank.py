"""検証 584：レイノスの効果音 l_seNN.mp3 を、遊んでいる状態で頼んだ音（一時停止して曲を止め、頼まない走らせ方との差）と比べる。頼みは $FF8088 に番号＋1。 python3 lysebank.py 状態 …"""
import sys, glob, re, warnings; warnings.filterwarnings('ignore'); sys.path[:0] = ['romtools', 'romtools/scratch/verify']; av = sys.argv[1:]; sys.argv = ['x']
import numpy as np
import seref as R
from leynos_watch import emu, mem, w16, D
e = emu(); M = e.data.memory; REF = {re.search(r'se(\w+)\.', p)[1]: R.mp3(p) for p in sorted(glob.glob('assets/original/sound/se/l_se*.mp3'))}
for st in av:
    e.load(open(D + st + '.bin', 'rb').read()); rate = int(e.em.get_audio_rate())
    def clear():
        for s in range(0xB3A0, 0xB710, 0x2C): M.assign(0xFF0000 + s, '<u2', 0)
        M.assign(0xFFB044, '|u1', 16)
    for i in range(120): clear(); e.step([]); e.em.get_audio()
    for i in range(63): clear(); e.step(['START'] if i < 3 else []); e.em.get_audio()   # 一時停止すると曲が止まる（レイノス解析 26）
    base = e.save()
    def rec(n):
        e.load(base); b = []
        for f in range(100):
            clear()
            if f == 8: M.assign(0xFF8088, '|u1', 0); M.assign(0xFF8089, '|u1', 0 if n is None else n + 1)
            e.step([]); b.append(e.em.get_audio().astype(float).mean(1))
        return np.concatenate(b[8:])
    rec(None); z = rec(None); o = []
    for k, r in REF.items(): y = rec(int(k, 16)); n = min(len(y), len(z)); d = R.resamp(y[:n] - z[:n], rate); g = R.onset(r)[:R.HZ // 2]; h = R.onset(d)[:R.HZ // 2]; o.append('%s:%.2f%s×%.1f' % (k, R.like(r, d), '' if np.abs(d).max() > 60 else '無音', np.sqrt((g ** 2).mean() / ((h ** 2).mean() + 1)) if len(h) else 0))
    m = mem(e); print(st, '係 %04X' % w16(m, 0x8002), '背景', int(np.sqrt((z ** 2).mean())), ' '.join(o), flush=True)
