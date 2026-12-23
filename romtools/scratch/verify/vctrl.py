# ヴァルケン：自機の処理ごとに、ボタンが効くかを実機で見る（検証 469 章）。使い方：python3 vctrl.py f数 状態…
#  何も押さない流れで 10 f おきに状態をとり、そこから 1 つのボタンを 12 f 押して、押さない時と位置・速さ・向き・処理・弾の数を比べる。会話の間は飛ばす
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); W = lambda m, a: struct.unpack_from('<h', m, a)[0]; H = lambda m: W(m, 0x14CA) & 0xFFFF; R = lambda: bytes(e.ram()[0x7E0000])
sig = lambda m: (H(m), W(m, 0x14EC) + W(m, 0x19CC), W(m, 0x14F0) + W(m, 0x19CE), m[0x14E2:0x14EA], W(m, 0x14D8) , W(m, 0x005C + 0))
def go(st, k):
    e.load(st)
    for _ in range(12): e.step([k] if k else [])
    return sig(R())
for s in sys.argv[2:]:
    e.load(open('assets/original/romdata/states/%s.bin' % s, 'rb').read()); seen = {}; f = 0; order = []
    while f < int(sys.argv[1]):
        m = R(); h = H(m); talk = W(m, 0x1B7A) != 0
        if f % 10 == 0 and not talk and seen.setdefault(h, [f, f, set(), 0])[3] < 4:
            st = e.em.get_state(); q = seen[h]; q[3] += 1; base = go(st, None)
            for k in ('LEFT', 'RIGHT', 'UP', 'DOWN', 'B', 'A', 'Y', 'L', 'R'):
                if go(st, k) != base: q[2].add(k)
            e.load(st)
        if h in seen: seen[h][1] = f
        e.step((['A'] if f % 16 < 3 else []) if talk else []); f += 1
    for h, q in sorted(seen.items(), key=lambda t: t[1][0]): print(s, '処理 %04X' % h, 'f', q[0], '〜', q[1], '見た回数', q[3], '効くボタン', ' '.join(sorted(q[2])) or 'なし')
