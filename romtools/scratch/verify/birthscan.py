# 物が「生まれた」（枠が空きだった）と「処理の番地が替わった」（枠は埋まったまま）を分けて数える（検証 421 章）
#  使い方：python3 romtools/scratch/verify/birthscan.py v|l フレーム 状態…
#   出力は「枠の組  前の処理 → 今の処理  回数  替わるまでの f」。番地が替わるだけの組を「新しい物」と数えた記述が無いかを、文書と照らす
import sys; sys.path[:0] = ['romtools']
from collections import Counter, defaultdict
G, N, ST = sys.argv[1], int(sys.argv[2]), sys.argv[3:]; D = 'assets/original/romdata/states/' + ('leynos/' if G == 'l' else '')
if G == 'v':
    from emu import Emu
    e = Emu('v'); R = {'敵の弾': range(0x1286, 0x14CA, 0x3A), '敵': range(0x1578, 0x17BC, 0x3A)}; hp = lambda: e.data.memory.assign(0x7E14D4, '<u2', 250)
    W = lambda m, a: int(m[a]) | int(m[a + 1]) << 8; mem = lambda: e.ram()[0x7E0000]; PX = 0x22
else:
    from leynos_watch import emu, mem as M
    e = emu(); R = {'敵の弾': range(0xAE78, 0xB030, 0x2C), '敵': range(0xB3A0, 0xB558, 0x2C)}; hp = lambda: e.data.memory.assign(0xFFB044, '|u1', 16)
    W = lambda m, a: int(m[a]) << 8 | int(m[a + 1]); mem = lambda: M(e); PX = 0xC
born, turn, first = Counter(), defaultdict(list), defaultdict(list)
for st in ST:
    e.load(open(D + st + '.bin', 'rb').read()); old = {}; age = {}
    for f in range(N):
        if f % 60 == 0: hp()
        k = f // 80 % 4; e.step([['RIGHT'], ['LEFT'], [], ['RIGHT']][k]); m = mem()
        for g, r in R.items():
            for a in r:
                h = W(m, a); o = old.get(a, h)
                if h and not o: born[g, h] += 1; age[a] = f; first[g, h].append((st, f))
                elif h and o != h: turn[g, o, h].append(f - age.get(a, f))
                old[a] = h
for (g, h), n in sorted(born.items()): print('生まれた', g, '%04X' % h, n, Counter(s for s, _ in first[g, h]).most_common(3))
for (g, o, h), v in sorted(turn.items(), key=lambda q: -len(q[1])):
    if born[g, h] == 0: print('番地が替わるだけ', g, '%04X → %04X' % (o, h), len(v), '生まれてからの f', Counter(v).most_common(4))
