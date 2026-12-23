# ヴァルケン場面 11 の飛ぶボスの行き先（＋36・＋38）が、どの f に何から書きかわるか（検証 445 章）。状態は書きかえず自然に動かし、耐久だけ毎 f 戻す
#  段ごとに：f 数、行き先の横が変わった f の数、そのうち自機の横と同じ、物の数え ＋12 の下 7 ビットが 0、ボスの耐久が減った f
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); W = lambda m, a: struct.unpack_from('<h', m, a)[0]
e.load(open('assets/original/romdata/states/%s.bin' % sys.argv[1], 'rb').read()); e.step([]); m = bytes(e.ram()[0x7E0000]); s = next(s for s in range(0x1578, 0x17BC, 0x3A) if 0xCE10 <= W(m, s) & 0xFFFF < 0xD045)
R = []; p = m; lr = int(sys.argv[3]) if len(sys.argv) > 3 else 0   # lr：自機を左右へ歩かせる周期 f
for f in range(int(sys.argv[2])):
    e.data.memory.assign(0x7E14D4, '<u2', 400); e.step([['LEFT', 'RIGHT'][f // lr % 2]] if lr else []); m = bytes(e.ram()[0x7E0000]); h = '%04X' % (W(m, s) & 0xFFFF)
    if h == '0000': break
    if not R or R[-1][0] != h: R.append([h, 0, 0, 0, 0, 0, [], set()])
    r = R[-1]; r[1] += 1; r[7].add(W(m, s + 0x12) & 127)
    if W(m, s + 0x36) != W(p, s + 0x36):
        r[2] += 1; r[3] += W(m, s + 0x36) in (W(m, 0x14EC), W(p, 0x14EC)); r[4] += W(m, s + 0x12) & 127 == 0; r[5] += W(m, s + 0xA) != W(p, s + 0xA); r[6].append((f, W(m, s + 0x36), W(m, 0x14EC), W(m, 0x19C2) & 63))
    p = m
for r in R: print(r[0], r[1], 'f　行き先が変わった', r[2], '自機と同じ', r[3], '数え 0', r[4], '傷', r[5], '数えの種類', len(r[7]), r[6][:6])
