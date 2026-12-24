"""検証 584：ヴァルケンの効果音 v_seNN.mp3 が、どの場面で頼んでも同じ音かを調べる（音の材料は場面ごとに読みこむので、番号が同じでも音が違うかもしれない）。 python3 vsebank.py 状態=場面 …"""
import sys, glob, os, re, warnings; warnings.filterwarnings('ignore'); sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import numpy as np
import seref as R
from emu import Emu
e = Emu('v'); M = e.data.memory; REF = {re.search(r'se(\w+)\.', p)[1]: R.mp3(p) for p in sorted(glob.glob('assets/original/sound/se/v_se*.mp3'))}; REF = {k: v for k, v in REF.items() if len(k) == 2}
for a in sys.argv[1:]:
    st, sc = a.split('='); e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); rate = None
    def clear():
        for s in list(range(0x1286, 0x14CA, 0x3A)) + list(range(0x1578, 0x17BC, 0x3A)): M.assign(0x7E0000 + s, '<u2', 0)
        M.assign(0x7E14D4, '|u1', 255); M.assign(0x7E0124, '|u1', 1)
    for i in range(600):   # 始めに会話を START で送る
        clear(); q = bytes(e.ram()[0x7E0000])[0x1B7A]; e.step(['START'] if q and i < 480 and i % 40 < 4 else []); e.em.get_audio()
    base = e.save(); rate = int(e.em.get_audio_rate())
    def rec(n):
        e.load(base); b = []
        for f in range(100):
            clear()
            if f == 10 and n is not None:
                m = bytes(e.ram()[0x7E0000]); x = (m[0x100] | m[0x101] << 8) + 1; x = 0x104 if x == 0x114 else x; M.assign(0x7E0000 + x, '|u1', n); M.assign(0x7E0100, '<u2', x)
            e.step([]); b.append(e.em.get_audio().astype(float).mean(1))
        return np.concatenate(b[10:])
    rec(None); z = rec(None); o = []; KEEP = {}
    for k, r in REF.items(): y = rec(int(k, 16)); n = min(len(y), len(z)); d = R.resamp(y[:n] - z[:n], rate); KEEP[k] = d; o.append('%s:%.2f' % (k, R.like(r, d)) + ('' if np.abs(d).max() > 60 else '無音'))
    m = bytes(e.ram()[0x7E0000]); print('場面', sc, st, '実', m[0x19D0], '会話', m[0x1B7A], '背景', int(np.sqrt((z ** 2).mean())), ' '.join(o), flush=True)
    np.save('/tmp/vse_%s_%s.npy' % (sc, st), KEEP, allow_pickle=True)
