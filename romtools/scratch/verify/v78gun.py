# ヴァルケン 場面 16 の種類 78（組 $83:F4C6）：撃つ f の間と、その時の自機との差（検証 439 章）。使い方：python3 romtools/scratch/verify/v78gun.py 状態 f数
import sys, collections
sys.path[:0] = ['romtools']
from emu import Emu
st, n = sys.argv[1], int(sys.argv[2]); e = Emu('v'); e.load(open('assets/original/romdata/states/' + st + '.bin', 'rb').read())
S = lambda v: v - 65536 if v > 32767 else v
W = lambda r, a: r[a] | r[a + 1] << 8
ES = range(0x1578, 0x17BC, 0x3A); last = {}; gaps = collections.Counter(); D = []; no = []; pc = {}
for f in range(n):
    if f % 200 == 0: e.data.memory.assign(0x7E0000 + 0x14D4, '<u2', 200)
    e.step(['A'] if f % 40 == 0 else []); r = bytes(e.ram()[0x7E0000])
    if f == 0: print(st, '場面', W(r, 0x19D0))
    for s in ES:
        if W(r, s) == 0 or W(r, s + 0x2A) != 0xF4C6: pc.pop(s, None); last.pop(s, None); continue
        c = W(r, s + 0x38); dx, dy = S((W(r, 0x14EC) - W(r, s + 0x22)) & 65535), S((W(r, 0x14F0) - W(r, s + 0x26)) & 65535)
        if s in pc and c > pc[s]:
            hit = any(W(r, b) == 0xA550 and abs(S((W(r, b + 0x22) - W(r, s + 0x22)) & 65535)) == 16 and S((W(r, b + 0x26) - W(r, s + 0x26)) & 65535) == 8 for b in range(0x1286, 0x14CA, 0x3A))
            if s in last: gaps[f - last[s]] += 1
            last[s] = f; (D if hit else no).append((dx, dy))
        pc[s] = c
print('間', gaps.most_common(5)); print('撃った', len(D), D[:24]); print('数えだけ', len(no), no[:24])
