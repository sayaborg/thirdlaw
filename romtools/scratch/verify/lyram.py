"""検証 354：レイノス 2 面目の体当たりの機体（$C312 が出す $4F08）を、同じ記録で敵の枠に置き、耐久・位置と、味方の艦（$4AB6、枠 $B1BC）の処理・印（＋$26）を見る。
 python3 lyram.py f [毎 f 引く耐久 [始める f [やめる f]]]"""
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import emu, mem, w16, s32, D
F = int(sys.argv[1]); DM = int(sys.argv[2]) if len(sys.argv) > 2 else 0; F0 = int(sys.argv[3]) if len(sys.argv) > 3 else 60; F1 = int(sys.argv[4]) if len(sys.argv) > 4 else 10**9
e = emu(); e.load(open(D + 'st_stage2_play.bin', 'rb').read())
def w(a, v): e.data.memory.assign(0xFF0000 + a, '>u2', v & 0xFFFF)
for f in range(400): e.step(['A'] if f % 8 < 4 else [])
m = mem(e); HP = w16(m, 0xB044); A = next(a for a in range(0xB3A0, 0xB558, 0x2C) if not w16(m, a))
rec = [0x4F08, 0x90, 0x8210, 0, 0x40, 0, 0x158, 0, 0x0100, 0, 6 << 8 | 6, 0, 0x400, 0, 0, 0xFFFF, 0x6000, 0, 0, 0, 0, 0]
w(0xB1C8, 128); w(0xB1C4, 64); w(0x8082, 1)   # 艦を、画面 1136 で付いてくる時の位置（横 128・縦 64）へ置く
for i, v in enumerate(rec): w(A + 2 * i, v)
print('枠 %X' % A, '艦', '%X' % w16(m, 0xB1BC), '横', s32(m, 0xB1C8), '縦', s32(m, 0xB1C4))
for f in range(F):
    if DM and F0 <= f < F1 and w16(m, A): v = (int(m[A + 0x14]) - DM) & 255; w(A + 0x14, v << 8 | int(m[A + 0x15]))
    w(0xF0BC, 0); w(0xB044, HP); e.step([]); m = mem(e)
    if f % 20 == 0 or not w16(m, A) or w16(m, 0xB1BC) != 0x4AB6:
        print(f, '%X' % w16(m, A), '横', s32(m, A + 12), '縦', s32(m, A + 8), '耐久', int(m[A + 0x14]), '種類', int(m[A + 0x15]), '艦 %X' % w16(m, 0xB1BC), '横', s32(m, 0xB1C8), '縦', s32(m, 0xB1C4), '印 %X' % w16(m, 0xB1E2), '艦の耐久', int(m[0xB1D0]))
    if w16(m, 0xB1BC) != 0x4AB6: break
