"""検証 549：ヴァルケンの PUNCH を 1 回殴り、頼んだ音の番号（列 $0104〜$0113 の輪、最後に書いた所 $0100）と、拳 $82:9886 が消えた所を f ごとに出す（実）。python3 vpunchsnd.py 状態 [先に右へ歩く f] [レベル 1〜3]"""
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
A = sys.argv + ['0', '0'][len(sys.argv) - 2:]; e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % A[1], 'rb').read())
R = lambda: bytes(e.ram()[0x7E0000]); h = lambda m, a: struct.unpack_from('<h', m, a)[0]
def W(a, v): e.data.memory.assign(0x7E0000 + a, '<u2', v & 0xFFFF)
def st(k): W(0x14D4, 256); e.step(k)
L = int(sys.argv[3]) if len(sys.argv) > 3 else 1; W(0x6C, L); n = 0
while h(R(), 0x1F0) != 3 and n < 16:
    st(['X'] if n % 2 == 0 else []); [st([]) for _ in range(14)]; n += 1
for _ in range(int(sys.argv[2]) if len(sys.argv) > 2 else 0): st(['RIGHT'])
for _ in range(60): st([])
o = []; q0 = R()[0x100]; fist = 0
for f in range(24):
    st(['Y'] if f < 2 else []); m = R(); k = 0
    while q0 != m[0x100] and k < 16:
        q0 = 4 if q0 == 0x13 else q0 + 1; k += 1; o.append('f%d 音 %02X' % (f, m[0x100 + q0]))
    F = [h(m, b + 0x22) for b in range(0x10F0, 0x1286, 0x3A) if h(m, b) & 0xFFFF == 0x9886]
    if bool(F) != fist: o.append('f%d 拳%s' % (f, 'が出た x%d（自機 x%d）' % (F[0], h(m, 0x14EC)) if F else 'が消えた')); fist = bool(F)
print(sys.argv[1:], '武器', h(R(), 0x1F0), ' '.join(o))
