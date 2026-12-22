# ヴァルケン：LASER の線（枠 $10F0〜$1286、処理 $82:96D7）の 1 歩の長さと、当たった相手の耐久の減り方を測る（検証 319 章）。
# 使い方：python3 romtools/scratch/verify/vlaser.py 状態 レベル f 数 [向き UP,DOWN…／-] [的の縦のずれ。-999 で的を動かさない] [横,横,…（的を置く画面の横。枠の順）]
import sys, struct
sys.path[:0] = ['romtools']
from emu import Emu
A = sys.argv; e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % A[1], 'rb').read())
rd = lambda a: struct.unpack_from('<h', e.ram()[0x7E0000], a)[0]; u = lambda a: rd(a) & 0xFFFF
def W(a, v):
    for i in (0, 1): e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255)
W(0x68, int(A[2])); n = 0
while rd(0x1F0) != 1 and n < 16:
    e.step(['X'] if n % 2 == 0 else [])
    for _ in range(14): W(0x14D4, 256); e.step([])
    n += 1
d = [] if len(A) < 5 or A[4] == '-' else A[4].split(','); dy = int(A[5]) if len(A) > 5 else -999; X = [int(v) for v in A[6].split(',')] if len(A) > 6 else []
print('武器', rd(0x1F0), 'レベル', rd(0x68), '自機の画面', rd(0x14EC), rd(0x14F0)); hp = {}; seen = 0
for f in range(int(A[3])):
    W(0x14D4, 256); T = [b for b in range(0x1578, 0x17BC, 0x3A) if u(b) and rd(b + 0xA) > 0 and u(b + 8)]
    if dy != -999:
        for b, x in zip(T, X): W(b + 0x22, x); W(b + 0x26, rd(0x14F0) + dy)
    e.step(['Y'] + d)
    for b in range(0x10F0, 0x1286, 0x3A):
        if u(b) and u(b) != 0x9946 and seen < 4: seen += 1; print('f', f, '枠 %X 処理 %04X 画面 %d,%d 1 歩 %.3f,%.3f 威力 %d' % (b, u(b), rd(b + 0x22), rd(b + 0x26), rd(b + 0x1A) + u(b + 0x18) / 65536, rd(b + 0x1E) + u(b + 0x1C) / 65536, rd(b + 0xA)), '時計', rd(0x19C2))
    for b in T:
        v = rd(b + 0xA)
        if b in hp and v < hp[b]: print('  f%d 時計 %d 的 %X 箱 %s 画面 %d,%d 耐久 %d→%d 力 %d' % (f, rd(0x19C2), b, hex(u(b + 8)), rd(b + 0x22), rd(b + 0x26), hp[b], v, rd(0x5E)))
        hp[b] = v
if len(A) > 7: 
    from PIL import Image; Image.fromarray(e.em.get_screen()).save(A[7])
