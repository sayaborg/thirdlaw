"""検証 584：レイノス2 の効果音 l2_seNN.mp3 を、別の任務の状態で頼んだ音（頼まない走らせ方との差）と比べる。頼み方は romtools/leynos2_se.py と同じ。 python3 l2sebank.py 状態=番号,番号… """
import sys, glob, re, time; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import numpy as np
import seref as R
from saturn_emu import Sat
e = Sat(disc='/home/claude/rom/leynos2_quiet/Assault Suit Leynos 2 (Japan).cue'); e.run(2); SLOT, TAB = 0x06004DB4, 0x06005344; NF = 70; STOP = [q for q in __import__('os').environ.get('STOP', '').split(',') if q]   # STOP：始めに頼む番号（音を止める番号を探す）
PRE = int(__import__('os').environ.get('PRE', 30))
P = {re.search(r'se(\w+)\.', p)[1]: p for p in glob.glob('assets/original/sound/se/l2_se*.mp3')}
for a in sys.argv[1:]:
    st, ns = a.split('='); ns = sorted(P) if ns == 'all' else ns.split(','); S = open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read(); t = time.time()
    def ask(n):
        c = e.peek8(TAB + 4 * n + 1); c = 7 if c > 7 else c
        for i, v in enumerate((0, n, 0, 1)): e.poke8(SLOT + 4 * c + i, v)
    def rec(n):
        e.load(Q); e.aud = []; e.rec = True
        if n is not None:
            ask(n)
        e.run(NF); e.rec = False; return np.concatenate(e.aud).reshape(-1, 2).astype(float).mean(1)
    e.load(S); e.run(PRE); [(ask(int(q, 16)), e.run(4)) for q in STOP]; e.run(20); Q = e.save(); rec(None); z = rec(None); z2 = rec(None); o = []; KEEP = {}
    for k in ns: y = rec(int(k, 16)); n = min(len(y), len(z)); d = KEEP[k] = R.resamp(y[:n] - z[:n], 44100); r = R.mp3(P[k]); g = R.onset(r)[:R.HZ // 2]; h = R.onset(d)[:R.HZ // 2]; o.append('%s:%.2f%s×%.1f' % (k, R.like(r, d, 1.0), '' if np.abs(d).max() > 60 else '無音', np.sqrt((g ** 2).mean() / ((h ** 2).mean() + 1)) if len(h) else 0))
    np.save('/tmp/l2se_%s.npy' % st, KEEP, allow_pickle=True)
    print(st, '背景', int(np.sqrt((z ** 2).mean())), '同じ走らせ方 2 回の差', int(np.sqrt(((z[:min(len(z), len(z2))] - z2[:min(len(z), len(z2))]) ** 2).mean())), '%d 秒' % (time.time() - t), ' '.join(o), flush=True)
