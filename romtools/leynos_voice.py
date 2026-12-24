"""レイノス：効果音どうしの切れ方を測る（試作 668）。一時停止で音楽を止め、音 a の 8 f あとに音 b を頼み、Z80 のメモリの 2 つの組（$15F2〜$1618 と $1621〜$1642）が、どちらの音だけを鳴らした時と同じになるかを見る。
  python3 -W ignore romtools/leynos_voice.py 状態
結果（実）：$00・$01・$04・$05 は 1 つ目の組、ほかの 8 つは 2 つ目の組だけを動かす。同じ組の中では、12 × 12 の全部の組で後の音が勝つ（優先は無い）。組が違えば互いに変えない"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from emu import Emu
e = Emu('l'); m = e.data.memory; e.load(open(sys.argv[1], 'rb').read()); e.run(3, ['START']); e.run(60); base = e.save()
Q = [0, 1, 4, 5, 9, 0x13, 0x16, 0x1c, 0x1d, 0x27, 0x2a, 0x2f]; S = [range(0x15f2, 0x1619), range(0x1621, 0x1643)]
def track(seq, N=30):
    e.load(base); e.run(10); o = []
    for i in range(N):
        if i in seq: m.assign(0xff8088, '|u1', 0); m.assign(0xff8089, '|u1', seq[i] + 1)
        e.step(); z = e.save()[16 + 0x10000:16 + 0x12000]; o.append([bytes(z[k] for k in s) for s in S])
    return o
none = track({}); first = {n: track({0: n}) for n in Q}; late = {n: track({8: n}) for n in Q}
use = {n: [s for s in (0, 1) if any(first[n][t][s] != none[t][s] for t in range(30))] for n in Q}
print('動かす組：', {'%02x' % n: use[n] for n in Q})
gap = lambda a, b, s: sum(u != v for t in range(12, 16) for u, v in zip(a[t][s], b[t][s]))
bad = 0
for a in Q:
    for b in Q:
        x = track({0: a, 8: b})
        for s in (0, 1):
            win = late[b] if s in use[b] else first[a]; lose = first[a] if s in use[b] and s in use[a] else none   # b の組なら b だけの時と、そうでなければ a だけの時と同じはず
            if a != b and gap(x, win, s) > gap(x, lose, s): bad += 1; print('違う %02x %02x 組 %d' % (a, b, s))
print('後の音が勝たない組・ほかの組を変えた組：', bad)
