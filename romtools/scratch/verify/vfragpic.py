# ヴァルケン ステージ3：天井から落ちる物のかけら（処理 $82:BF04）の、絵の語の送り・寿命・出る間を物の枠から測る（検証 391 章）。始めの 10 f だけ自機を落ちる物の真下へ運ぶ。使い方：python3 -W ignore … [f 数 300]
import sys, struct, collections; sys.path[:0] = ['romtools']
from emu import Emu
N = int(sys.argv[1]) if len(sys.argv) > 1 else 300
e = Emu('v'); e.load(open('assets/original/romdata/states/st_s3_k44.bin', 'rb').read()); put = lambda a, v: [e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]
L = {}; D = []; src = None
for f in range(N):
    m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]
    if src is None:
        c = [s for s in range(0x600, 0x1A00, 2) if W(s + 2) == 0x8283 and W(s) in (0xBEB8, 0xBECE, 0xBEEF)]; src = c[0] if c else None
        if src: print('落ちる物の枠 %04X 処理 %04X' % (src, W(src)))
    if src and f < 10: put(0x14CA + 0x22, W(src + 0x22))
    put(0x14D4, 250); e.step([]); m = bytes(e.ram()[0x7E0000])
    now = {s for s in range(0x600, 0x1A00, 2) if W(s + 2) == 0x8283 and W(s) in (0xBF04, 0xBF25) and W(s + 0x10) == 0x8A5A}
    for s in list(L):
        if s not in now or W(s + 0x12) < L[s][-1][2]: D.append(L.pop(s))
    for s in now: L.setdefault(s, []).append((f, '%04X' % W(s + 6), W(s + 0x12)))
print('かけら', len(D), '枠にいる f', collections.Counter(map(len, D)).most_common(4), '出る間', collections.Counter(b[0][0] - a[0][0] for a, b in zip(sorted(D), sorted(D)[1:])).most_common(4))
for d in D[:2]: print([(q[1], q[2]) for q in d])
print('語の並びの種類', collections.Counter(tuple(q[1] for q in d) for d in D if len(d) > 30).most_common(1)[0][1] if D else 0)
