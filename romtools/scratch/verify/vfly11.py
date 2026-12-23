# ヴァルケン場面 11 の飛ぶボスが、ふだん・待ち・突進のどれに何 f いるか（検証 445 章）。自機は動かさず、耐久だけ毎 f 戻す
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); W = lambda m, a: struct.unpack_from('<H', m, a)[0]; S16 = lambda m, a: struct.unpack_from('<h', m, a)[0]
e.load(open('assets/original/romdata/states/%s.bin' % sys.argv[1], 'rb').read()); e.step([]); m = bytes(e.ram()[0x7E0000]); s = next(s for s in range(0x1578, 0x17BC, 0x3A) if 0xCE10 <= W(m, s) < 0xD045); run = []
for f in range(int(sys.argv[2])):
    e.data.memory.assign(0x7E14D4, '<u2', 400); e.step(['A'] if len(sys.argv) > 3 and f % 16 < 3 else []); m = bytes(e.ram()[0x7E0000]); h = '%04X' % W(m, s)
    if not run or run[-1][0] != h: run.append([h, 0, f, S16(m, s + 0x22), S16(m, s + 0x26), S16(m, 0x14EC), S16(m, 0x14F0)])
    run[-1][1] += 1
for r in run: print(r[0], r[1], 'f　始め', r[2], '画面', r[3:5], '自機', r[5:7])
