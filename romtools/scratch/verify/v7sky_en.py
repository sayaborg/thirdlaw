# ヴァルケン場面 7 の始めの空：敵の枠に出る物の、出た時計・画面の位置・速さ・居た長さ（検証 472 章）。何も押さない。使い方：python3 v7sky_en.py
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/st_sc07_7.bin', 'rb').read()); S = lambda m, a: struct.unpack_from('<h', m, a)[0]; V = lambda m, a: struct.unpack_from('<i', m, a)[0] / 65536
L = {}; hp = None
def out(q): print('時計 %d 処理 %s 耐久 %d 出た所 (%d, %d) 速さ (%.2f, %.2f) 居た %d f 終わり (%d, %d) 途中 %s' % (*q[0], len(q[1]), *q[1][-1][1:3], q[1][60::60][:6]))
for f in range(1900):
    m = bytes(e.ram()[0x7E0000]); c = S(m, 0x19C2)
    if hp is not None and S(m, 0x14FE) < hp: print('  傷 時計', c, hp, '→', S(m, 0x14FE), '自機', S(m, 0x14EC), S(m, 0x14F0))
    hp = S(m, 0x14FE); e.data.memory.assign(0x7E14D4, '<u2', 256)
    for b in range(0x1578, 0x17F7, 0x3A):
        live = m[b + 2] == 0x83 and m[b + 3] == 0x82 and S(m, b) & 0xffff not in (0xF433, 0)
        if live and b not in L: L[b] = [(c, '%04X' % (S(m, b) & 0xffff), S(m, b + 0xA), S(m, b + 0x22), S(m, b + 0x26), V(m, b + 0x18), V(m, b + 0x1C)), []]
        if live: L[b][1].append((c, S(m, b + 0x22), S(m, b + 0x26)))
        elif b in L: out(L.pop(b))
    e.step(['A'] if S(m, 0x1B7A) and f % 16 < 3 else [])
for q in L.values(): out(q)
