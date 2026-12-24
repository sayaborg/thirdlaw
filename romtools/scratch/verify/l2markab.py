"""検証 649：レイノス2 の任務の中で、主記憶（$002FFCxx、出撃の組の写し）の 1 バイトだけを変えて同じ操作で進め、変えない時と、画面・主記憶が違ってくるかを見る（実）。
  python3 -W ignore l2markab.py 状態の道 番地=値[,…]（16 進。値は 1 バイト） [f 1500] [途中で START を押す f 900]"""
import sys, os, hashlib
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from saturn_emu import Sat
import numpy as np, ctypes as C
S = open(sys.argv[1], 'rb').read(); V = [tuple(int(v, 16) for v in x.split('=')) for x in sys.argv[2].split(',')]; N = int(sys.argv[3]) if len(sys.argv) > 3 else 1500; P = int(sys.argv[4]) if len(sys.argv) > 4 else 900
e = Sat(); e.run(2)
def play(on):
    e.load(S); e.run(1); O = []
    if on == 2: print('もとの値', {hex(a): e.peekL8(a) if a < 0x300000 else e.peek8(a) for a, _ in V})
    for f in range(N // 10):
        if on == 1:
            for a, v in V: C.memmove(e.L.retro_get_memory_data(2) + ((a - 0x200000) ^ 1), bytes([v]), 1) if a < 0x300000 else e.poke8(a, v)
        t = f * 10; b = ['START'] if P <= t < P + 10 else ['RIGHT', 'A'] if t % 200 < 120 else ['LEFT', 'A'] if t % 200 < 160 else ['B']
        e.run(10, b); O.append((hashlib.md5(np.ascontiguousarray(e.frame).tobytes()).hexdigest(), np.frombuffer(bytes(e.ram()), np.uint8).copy()))
    return O
a, z, b = play(2), play(0), play(1)
def cmp(p, q, nm):
    s = [i * 10 for i in range(len(p)) if p[i][0] != q[i][0]]; r = [int((p[i][1] != q[i][1]).sum()) for i in range(len(p))]
    print(nm, '画面が違う回', len(s), s[:8], '主記憶で違うバイト（100 f ごと）', r[::10])
    return np.nonzero(p[-1][1] != q[-1][1])[0]
cmp(a, z, '同じ物を 2 回'); d = cmp(a, b, '値を変えた'); print('終わりに違う所', [hex(int(x)) for x in d[:20]])
