# レイノス：何も押さずに、出て 60 f たった敵を倒し続け、新しく出た物（出た時の処理と耐久）の時刻を書く（検証 456 章）。使い方：python3 -W ignore lykeepkill.py f数 状態…
import sys, collections; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, D
e = emu(); poke = lambda a, v: e.data.memory.assign(0xFF0000 + a, '|u1', v)
for st in sys.argv[2:]:
    e.load(open(D + st + '.bin', 'rb').read()); on = {}; dead = set(); B = collections.defaultdict(list); R = collections.defaultdict(list); c0 = None
    for f in range(int(sys.argv[1])):
        poke(0xB044, 100); m = mem(e); c = (w16(m, 0xF096), w16(m, 0xF098)); c0 = c0 or c
        for a in range(0xB3A0, 0xB559, 0x2C):   # 敵の枠だけ（SLOTS は自機と味方も含む）
            h, hp = w16(m, a), w16(m, a + 0x14) >> 8
            if not h: on.pop(a, None); dead.discard(a); continue
            if a in dead and 0 < hp < 128: R['%04X' % h, hp].append(f); dead.discard(a); on[a] = f
            if a not in on:
                on[a] = f
                if f: B['%04X' % h, hp].append(f)
            if hp < 128 and f - on[a] >= 60 and a not in dead: poke(a + 0x14, 0xFF); dead.add(a)
        e.step([])
    print(st, 'カメラ', c0, '→', c, {k: (len(v), v[:3] + ['…'] + v[-3:] if len(v) > 6 else v) for k, v in B.items() if len(v) > 1}, '同じ枠で戻った', {k: (len(v), v[:8]) for k, v in R.items()}, flush=True)
