# ヴァルケン：場面を移る時の画面の明るさ（全体の平均）を毎 f 測り、暗くなり始めから黒くなるまでと、次の場面へ移るまでの f を書く（検証 463 章）。使い方：python3 vfadelen.py 状態 f数 [押すキー]
import sys; sys.path[:0] = ['romtools']
import numpy as np
from emu import Emu
e = Emu('v'); st, N = sys.argv[1], int(sys.argv[2]); keys = [k for k in (sys.argv[3] if len(sys.argv) > 3 else '').split('+') if k]
(e.load if hasattr(e, 'load') else e.em.set_state)(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); W = lambda a: int.from_bytes(bytes(e.ram()[0x7E0000])[a:a + 2], 'little'); B = []; SC = []
for f in range(N):
    e.data.memory.assign(0x7E14D4, '<u2', 900); B.append(float(e.em.get_screen()[::4, ::4].mean())); SC.append(W(0x19D0)); e.step(['A'] if W(0x1B7A) and f % 16 < 3 else keys)
print(st, '始めの場面', SC[0], '終わり', SC[-1])
for f in range(1, N):
    if SC[f] != SC[f - 1]: print('  場面が替わる f', f, SC[f - 1], '→', SC[f], '前 80 f の明るさ', ' '.join('%.0f' % B[k] for k in range(max(0, f - 80), min(N, f + 60), 4)))
    if B[f] < 1 <= B[f - 1]:
        k = f
        while k > 1 and B[k - 1] >= B[k] and f - k < 200 and not (B[k - 1] == B[k] and all(B[j] == B[k] for j in range(max(0, k - 12), k))): k -= 1
        n = f
        while n < N and B[n] < 1: n += 1
        print('  黒 f', f, '暗くなり始め 約', k, '黒の長さ', n - f)
