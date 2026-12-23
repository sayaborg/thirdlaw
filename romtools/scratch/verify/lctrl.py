# レイノス：自機の処理ごとに、ボタンが効くかを実機で見る（検証 469 章。見方は vctrl.py と同じ）。使い方：python3 lctrl.py f数 状態…
import sys, struct; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, D
e = emu()
def sig():
    m = bytes(mem(e)); u = lambda a: struct.unpack_from('>H', m, a)[0]; return (u(0xB030), m[0xB036:0xB040], m[0xB04E:0xB056], sum(1 for a in range(0xB05C, 0xB200, 0x2C) if u(a)))
def go(st, k):
    e.load(st)
    for _ in range(12): e.step([k] if k else [])
    return sig()
for s in sys.argv[2:]:
    e.load(open(D + s + '.bin', 'rb').read()); seen = {}
    for f in range(int(sys.argv[1])):
        h = sig()[0]; q = seen.setdefault(h, [f, f, set(), 0]); q[1] = f
        if f % 10 == 0 and q[3] < 4:
            st = e.em.get_state(); q[3] += 1; base = go(st, None)
            for k in ('LEFT', 'RIGHT', 'UP', 'DOWN', 'A', 'B', 'C'):
                if go(st, k) != base: q[2].add(k)
            e.load(st)
        e.step([])
    for h, q in sorted(seen.items(), key=lambda t: t[1][0]): print(s, '処理 %04X' % h, 'f', q[0], '〜', q[1], '見た回数', q[3], '効くボタン', ' '.join(sorted(q[2])) or 'なし')
