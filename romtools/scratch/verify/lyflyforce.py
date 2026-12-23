# レイノス：飛ぶ味方 $2B1C を、出す処理 $A65C が書く値のまま味方の空き枠へ置いて動きを見る（検証 459 章）。使い方：python3 -W ignore lyflyforce.py [状態] [f数]
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, SLOTS, D
st = sys.argv[1] if len(sys.argv) > 1 else 'st_stage5_play'; N = int(sys.argv[2]) if len(sys.argv) > 2 else 900
e = emu(); e.load(open(D + st + '.bin', 'rb').read()); m = mem(e); s = lambda v: v - 65536 if v & 32768 else v; wr = lambda a, v: e.data.memory.assign(0xFF0000 + a, '|u1', v)
for f in range(60): e.step([])
m = mem(e); own = [a for a in SLOTS if not 0xB3A0 <= a < 0xB559 and a != 0xB030 and not w16(m, a)]; a = own[0]; print('枠 %X' % a, 'カメラ', w16(m, 0xF096), w16(m, 0xF098))
for i, v in enumerate(bytes.fromhex('2b1c0082a29d0001' '00100000' 'ffe80000' '0a000000' '02010020' '000000000000' '00018000' 'fffff800' '000000000000')): wr(a + i, v)
seen = set()
for f in range(N):
    wr(0xB044, 100); e.step(['A'] if f % 16 < 3 else []); m = mem(e)
    if not w16(m, a): print('消えた f', f); break
    if f < 4 or f % 20 == 0: print('＋%d' % f, '%04X' % w16(m, a), '画面', s(w16(m, a + 0xC)), s(w16(m, a + 8)), '地図の縦', s(w16(m, a + 8)) + w16(m, 0xF098), '速さ %.3f %.3f' % (s(w16(m, a + 0x1E)) + w16(m, a + 0x20) / 65536, s(w16(m, a + 0x22)) + w16(m, a + 0x24) / 65536), '耐久', m[a + 0x14], '自機の画面', s(w16(m, 0xB03C)), s(w16(m, 0xB038)), 'カメラ', w16(m, 0xF096), w16(m, 0xF098))
