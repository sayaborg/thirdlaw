# ヴァルケン：何も押さずに、出て 60 f たった敵を倒し続け、新しく出た物（出た時の処理と耐久）の時刻を書く（検証 456 章）。使い方：python3 vkeepkill.py f数 状態…
import sys, os, collections; sys.path[:0] = ['romtools']
from emu import Emu
D = 'assets/original/romdata/states/'; e = Emu('v'); S = range(0x1578, 0x17BD, 0x3A)
for st in sys.argv[2:]:
    e.load(open(D + st + '.bin', 'rb').read()); on = {}; B = collections.defaultdict(list); poke = lambda a, v: e.data.memory.assign(0x7E0000 + a, '<u2', v)
    m = bytes(e.ram()[0x7E0000]); w = lambda a: m[a] | m[a + 1] << 8; s0 = w(0x19D0); dead = set(); R = collections.defaultdict(list); c0 = (w(0x19CC), w(0x19CE)); f = 0
    for f in range(int(sys.argv[1])):
        m = bytes(e.ram()[0x7E0000])
        if w(0x19D0) != s0: break
        poke(0x14D4, 400)
        for a in S:
            h, hp = w(a), w(a + 10)
            if not h: on.pop(a, None); dead.discard(a); continue
            if a in dead and 0 < hp < 32768: R['%04X' % h, hp].append(f); dead.discard(a); on[a] = f   # 倒した物が同じ枠のまま戻った
            if a not in on:
                on[a] = f
                if f: B['%04X' % h, w(a + 10)].append(f)
            if 0 < hp < 32768 and f - on[a] >= 60: poke(a + 10, 0xFFFF); dead.add(a)
        e.step(['A'] if f % 40 < 4 and w(0x1B7A) else [])
    print(st, '場面', s0, 'カメラ', c0, '→', (w(0x19CC), w(0x19CE)), 'f', f + 1, {k: (len(v), v[:3] + ['…'] + v[-3:] if len(v) > 6 else v) for k, v in B.items() if k[1] and len(v) > 1}, '同じ枠で戻った', {k: (len(v), v[:8]) for k, v in R.items()}, flush=True)
