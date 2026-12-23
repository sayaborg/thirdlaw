# レイノス2 任務 5 の最後の敵 $060A1D58（物体 81）が出てから寄ってくるまで（検証 461 章）。状態 l2_m5_wave の進行の段を、出す段 $06037B4C へ進める（途中を飛ばすので、カメラの場所は自然な時と違う）。使い方：python3 l2m5born.py [f数]
import sys; sys.path[:0] = ['romtools']
from saturn_emu import Sat
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_m5_wave.st', 'rb').read()); e.run(1); L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2); s = lambda v: v - 65536 if v & 32768 else v; O = lambda n: 0x06018824 + 120 * n; P = lambda n, o: s(e.peek16(O(n) + o)) / 16; N = int(sys.argv[1]) if len(sys.argv) > 1 else 700
hit = [O(n) + o for n in range(252) for o in range(0, 120, 4) if 0x06037954 <= L(O(n) + o) <= 0x06037C80]; print('進行の段の番地', ['%08X %08X' % (a, L(a)) for a in hit])
for i in range(4): e.poke8(hit[0] + i, 0x06037B4C >> (24 - 8 * i) & 255)
was = None; t = 0
for f in range(N):
    h, tk = L(O(81) + 4), e.peek16(0x06018A58)
    if (h, tk) != was: print('f', f, '処理 %08X 会話 %04X' % (h, tk)); t = f if was is None or h != was[0] else t; was = h, tk
    if h and (f - t < 3 or (f - t) % 20 == 0): print('  ＋%d' % (f - t), '自機から %.1f %.1f' % (P(81, 0x20) - P(3, 0x20), P(81, 0x22) - P(3, 0x22)), '画面の中心から %.1f %.1f' % (P(81, 0x20) - 1024, P(81, 0x22) - 1024), '速さ %.2f %.2f' % (P(81, 0x10), P(81, 0x12)), '自機の速さ %.2f' % P(3, 0x10), '耐久', e.peek16(O(81) + 0x1C), '段 %08X' % L(O(81)))
    e.poke8(O(3) + 0x1C, 3); e.poke8(O(3) + 0x1D, 0xE7); e.step(['A'] if tk >> 8 and f % 16 < 4 else [])
