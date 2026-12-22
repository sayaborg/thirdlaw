# R21（任務 6、物 112）の銃の係の値が難しさで変わることを実機で見る（検証 320.4）。使い方：python3 romtools/scratch/verify/l2r21gl.py 難しさ
# l2_m6_37a4_go から、物の始めの処理 $060A37A4 をもう一度通す（動きの番地 物＋4 を書きもどす）。r10 の＋0・1・3・4・5・22・24 と、誘導弾・弾が出た f を書く
import sys, ctypes as C
sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import leynos2_weapon_fire as W
e = W.e; W.load('l2_m6_37a4_go.st'); g = int(sys.argv[1]); R = W.OT + 120 * 112; r10 = R - 36
r32 = lambda a: e.peek16(a) << 16 | e.peek16(a + 2)
def low8(a, v): C.memmove(e.L.retro_get_memory_data(2) + ((a - 0x00200000) ^ 1), bytes([v]), 1)   # 低位側の主記憶へ 1 バイト
def show(t): print(t, '難しさ', e.peekL8(0x002FFC00), ' '.join('＋%d %d' % (o, (e.peek8(r10 + o) ^ 128) - 128 if o < 8 and o == 3 else e.peek8(r10 + o) if o < 8 else e.peek16(r10 + o)) for o in (0, 1, 3, 4, 5, 22, 24)))
def hp(): e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC)
show('前'); low8(0x002FFC00, g); assert e.peekL8(0x002FFC00) == g
for i, b in enumerate((0x06, 0x0A, 0x37, 0xA4)): e.poke8(R + 4 + i, b)
hp(); e.step([]); show('始めの処理のあと'); prev = {n: r32(W.OT + 120 * n + 4) for n in range(112, 200)}; seg = 0
for f in range(1500):
    hp(); low8(0x002FFC00, g); e.step(['LEFT'] if f // 90 % 2 else ['RIGHT']); s = r32(r10 + 28)
    if s != seg: print('f%d 段 %08X' % (f, s)); seg = s
    for n in prev:
        h = r32(W.OT + 120 * n + 4)
        if h != prev[n] and h in (0x06036528, 0x06036454, 0x06035374, 0x0603523C): print('f%d   出た 物 %d %08X' % (f, n, h))
        prev[n] = h
