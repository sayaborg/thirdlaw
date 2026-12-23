# ヴァルケン：VULCAN の「弾倉の数えが減った f」と「弾の物（枠 $112A〜$124C）が生まれた f」を並べる（検証 419 章）
#  使い方：python3 romtools/scratch/verify/vmagbullets.py 状態…
import sys; sys.path.insert(0, 'romtools')
from emu import Emu
e = Emu('v')
for st in sys.argv[1:]:
    for L in (1, 2, 3):
        e.load(open('assets/original/romdata/states/' + st + '.bin', 'rb').read()); e.data.memory.assign(0x7E0066, '|u1', L)
        pv = None; dec = []; born = []; old = {}
        for f in range(400):
            e.step(['Y']); m = e.ram()[0x7E0000]; W = lambda a: int(m[a]) | int(m[a + 1]) << 8; v = W(0x5C)
            if pv is not None and v < pv: dec.append(f)
            pv = v; cur = {s: (W(s), W(s + 0x22)) for s in range(0x112A, 0x1286, 0x3A)}
            for s, c in cur.items():
                o = old.get(s)
                if c[0] and o is not None and (o[0] == 0 or f in dec and abs(c[1] - 102) < 10 and abs(o[1] - c[1]) > 8): born.append(f)
            old = cur
        last = [b for a, b, c in zip([-99] + dec, dec, dec[1:]) if c - b >= 15]   # 弾倉が空になった f
        print(st, 'レベル', L, '数えの減り', len(dec), '生まれた弾', len(born), '減ったのに弾の出ない f', [x for x in dec if x not in born], '空になった f', last)
        t = sorted(set(born)); print('   弾と弾の間', [(a, b - a) for a, b in zip(t, t[1:]) if b - a > 14])
