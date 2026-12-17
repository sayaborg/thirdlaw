"""検証 77：任務 2 の落石（$060A9584）が割れて出す岩の大きさと出る所のずれを実機で見る（実）。
大きさ（＋16 の下 3 ビット）が選んだ数の岩が見えたら、その耐久力（OT＋1C）を 0 にして割らせ、次の拍に出た岩の大きさと、親からのずれ（1/16 px）を書く。
  python3 l2_rock_split.py 状態 f 大きさ[,…]"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
import leynos2_weapon_fire as W
e = W.e
OT = 0x06018824; ROCK = {0x060A9584, 0x060A9668}   # 始めと毎拍（＋40。＋36 の $060A9838 は毎拍が呼ぶ転がり）
def L32(a): return (e.peek16(a) << 16) | e.peek16(a + 2)
def W16(a, v): e.poke8(a, (v >> 8) & 255); e.poke8(a + 1, v & 255)
s16 = lambda v: v - 65536 if v >= 32768 else v
W.load(sys.argv[1]); e.run(1)
want = {int(x) for x in sys.argv[3].split(',')}; done = set()
def rocks():
    out = {}
    for s in range(0, 300):
        a = OT + 120 * s
        if L32(a + 4) in ROCK: out[s] = (e.peek16(0x06018800 + 120 * s + 16) & 7, s16(e.peek16(a + 0x20)), s16(e.peek16(a + 0x22)))
    return out
prev = rocks(); cut = None
for f in range(int(sys.argv[2])):
    W16(0x060189A8, 700)
    if cut is None:
        for s, (z, x, y) in prev.items():
            if z in want and s not in done:
                W16(OT + 120 * s + 0x1C, 0); cut = (s, z, x, y); done.add(s); break
    e.step([])
    cur = rocks()
    if cut:
        s, z, x, y = cut
        if s in cur: cut = (s, z, cur[s][1], cur[s][2])
        new = [(n, c) for n, c in cur.items() if n not in prev and n != s]
        if new or L32(OT + 120 * s + 4) == 0:
            print(f, '大きさ', z, '枠', s, '→', [(c[0], c[1] - x, c[2] - y) for n, c in sorted(new)])
            cut = None
    prev = cur
