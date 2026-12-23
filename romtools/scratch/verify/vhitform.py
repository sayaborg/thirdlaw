# ヴァルケン：飛んでいる敵の弾（処理の番地）を自機の中心へ置き、当たった f に出た絵の形と音を出す（検証 521 章）。HOLD=R で盾。GROUND=1 で置かず、消える f を見る
#  使い方：python3 -W ignore romtools/scratch/verify/vhitform.py 処理,処理… 状態…
import sys, struct, os, collections; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); H = [int(x, 16) for x in sys.argv[1].split(',')]; hold = [k for k in os.environ.get('HOLD', '').split(',') if k]; F = {0x9A6E: '輪', 0x9D80: '1つ', 0x9DAB: '1つ動', 0x9DA8: '4つ飛ぶ', 0x9DF0: '小', 0x9E1C: '小'}
A = e.data.memory
for st in sys.argv[2:]:
    e.load(open('assets/original/romdata/states/st_%s.bin' % st, 'rb').read()); R = collections.Counter(); m = bytes(e.ram()[0x7E0000]); prev = {}; pend = None; w0 = m[0x100]
    W = lambda a: struct.unpack_from('<H', m, a)[0]; S = lambda a: struct.unpack_from('<h', m, a)[0]
    for f in range(1500):
        A.assign(0x7E14D4, '<u2', 200); T = [a for a in range(0x854, 0x1580, 2) if W(a) in H and W(a + 2) >> 8 == 0x82]; t = T[0] if T and pend is None and f > 40 else None
        if t:
            for o in (0x22, 0x26): A.assign(0x7E0000 + t + o, '<i2', S(0x14CA + o))
            pend = (f, t, W(t)); hp = 200
        e.step(hold); m = bytes(e.ram()[0x7E0000]); w1 = m[0x100]; se = []
        while w0 != w1: w0 = 4 if w0 == 0x13 else w0 + 1; se.append('%02x' % m[0x100 + w0])
        now = {a: W(a) for a in range(0x600, 0x1A00, 2) if W(a) in F and W(a + 2) >> 8 == 0x82}
        if pend and f == pend[0] and S(0x14D4) < 200 or pend and hold and f == pend[0]:
            C = collections.Counter(F[v] + (':%04X' % W(a + 0x10) if F[v] == '小' else '') for a, v in now.items() if prev.get(a) != v)
            R['%04X 傷%d %s 音%s' % (pend[2], 200 - S(0x14D4), dict(C), se)] += 1
        if pend and f > pend[0] + 12: pend = None
        prev = now
    for k, n in R.most_common(8): print(st, '盾' if hold else '', k, '×%d' % n, flush=True)
    if not R: print(st, 'なし')
