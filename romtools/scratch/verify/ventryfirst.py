# ヴァルケン：場面の始めの飛びこみで、ボタンが効き始める時計（$19C2）を、押さない流れとの差で見る（検証 557）。使い方：python3 ventryfirst.py 状態…
# 世界が止まる間の長さは回ごとに違うので、f でなく時計でそろえる。押す前から違う組は「ぶれ」と出す
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v')
def run(st, key, at, n=330):
    e.load(st); o = {}; c = 0
    for f in range(n):
        e.step([key] if key and c >= at else []); m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<h', m, a)[0]
        c = W(0x19C2); o.setdefault(c, (W(0x14EC), W(0x14F0), sum(W(s) != 0 for s in range(0x10F0, 0x1286, 0x3A)), '%04X' % (W(0x14CA) & 65535)))
    return o
for n in sys.argv[1:]:
    st = open('assets/original/romdata/states/%s.bin' % n, 'rb').read(); run(st, None, 0); b = run(st, None, 0)
    print(n, '処理の替わる時計', [(c, b[c][3], b[c][:2]) for c in sorted(b) if c and b[c][3] != b.get(c - 1, (0,) * 4)[3]])
    for k in ('Y', 'B', 'R', 'LEFT', 'RIGHT'):
        r = []
        for at in (1, 40):
            q = run(st, k, at); d = [c for c in sorted(q) if c > 1 and c in b and q[c] != b[c]]
            r.append('%d から押す：%s' % (at, 'ぶれ %d' % d[0] if d and d[0] <= at else ('%d %s' % (d[0], q[d[0]]) if d else '変わらず')))
        print(' ', k, ' / '.join(r))
