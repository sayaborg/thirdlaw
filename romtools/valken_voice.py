"""ヴァルケン：効果音どうしの切れ方を測る（試作 668）。音楽を止め（valken_se.py と同じ）、効果音の待ち行列に番号を入れ、音の口（DSP の 8 声）の材料の番号と音の高まり（ENVX）を f ごとに読む。
  python3 -W ignore romtools/valken_voice.py 状態 53,40 40,40,40 …（10 f おきに頼む）
結果（実）：違う番号は、空いた声を 1〜2 つずつ使って重なる（$53 のあとの $40 は別の声）。同じ番号をもう一度頼むと、鳴っている声をいったん 0 にして、同じ声で始めから鳴らし直す。声は 8 つで、足りない時は曲の声も使う"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from emu import Emu
e = Emu('v'); m = e.data.memory
def step(n=1):
    for _ in range(n):
        for s in [*range(0x1286, 0x14CA, 0x3A), *range(0x1578, 0x17BC, 0x3A)]: m.assign(0x7E0000 + s, '|u1', 0); m.assign(0x7E0001 + s, '|u1', 0)
        m.assign(0x7E14D4, '|u1', 255); e.step()
def ask(n):
    r = e.ram()[0x7e0000]; x = (r[0x100] | r[0x101] << 8) + 1; x = 0x104 if x == 0x114 else x
    m.assign(0x7E0000 + x, '|u1', n); m.assign(0x7E0100, '|u1', x & 255); m.assign(0x7E0101, '|u1', x >> 8)
def voices():
    b = e.save(); i = b.index(b'SND:066560:') + 11; s = b[i + 65536:i + 66560]   # DSP のレジスタの置き場は f で少しずれるので、主音量と材料の表の場所で探す
    o = next(o for o in range(len(s) - 128) if s[o + 0x0c] == s[o + 0x1c] == 0x60 and s[o + 0x5d] == 0x24 and s[o + 0x0e] == 0xe0)
    return [(s[o + 16 * v + 4], s[o + 16 * v], s[o + 16 * v + 8]) for v in range(8)]
e.load(open(sys.argv[1], 'rb').read()); step(10); m.assign(0x7E0124, '|u1', 1); step(430); base = e.save()
def play(seq, N=45):
    e.load(base); o = []
    for i in range(N): [ask(n) for f, n in seq if f == i]; step(); o.append(voices())
    return o
none = play([])
for t in sys.argv[2:]:
    r = play([(2 + 10 * i, int(x, 16)) for i, x in enumerate(t.split(','))]); print(t)
    for v in range(8):
        c = ''.join(' .' if r[i][v][:2] == none[i][v][:2] else ' %02x' % r[i][v][0] if r[i][v][2] else ' 切' for i in range(len(r)))
        if c.replace(' .', ''): print('  声 %d：' % v + c)
