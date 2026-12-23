# レイノス2 任務 1 の最後の敵 R11（物体 108）が出てから寄ってくるまで（検証 459 章）。状態 l2_boss_m1（出る前）で会話の番号に 8 を書く。使い方：python3 r11enter.py [f数]
import sys; sys.path[:0] = ['romtools']
from saturn_emu import Sat
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_boss_m1.st', 'rb').read()); e.run(1); N = int(sys.argv[1]) if len(sys.argv) > 1 else 1500
s = lambda v: v - 65536 if v & 32768 else v; O = lambda n: 0x06018824 + 120 * n; P = lambda n, o: s(e.peek16(O(n) + o)) / 16; T = 0x06018A58
for _ in range(20):
    if not e.peek16(T) & 0x200: break
    for _ in range(10): e.step(['START'])
    for _ in range(10): e.step([])
for f in range(60): e.step([])
print('始め 段 %08X' % (e.peek16(O(108) + 4) << 16 | e.peek16(O(108) + 6)), '位置', P(108, 0x20), P(108, 0x22), '会話 %04X' % e.peek16(T)); e.poke8(T, 8); h0 = tk0 = t0 = None; last = None
for f in range(N):
    e.poke8(O(3) + 0x1C, 3); e.poke8(O(3) + 0x1D, 0xE7); tk = e.peek16(T); n = 108
    h = e.peek16(O(n) + 4) << 16 | e.peek16(O(n) + 6); p = (P(n, 0x20), P(n, 0x22))
    if tk != tk0: print('f', f, '会話 %04X' % tk); tk0 = tk
    if h != h0: print('f', f, '処理 %08X' % h, '位置', *p); h0 = h; t0 = f
    if p != last and (f % 20 == 0): print('  f', f, '位置 %.1f %.1f' % p, '自機から %.0f %.0f' % (p[0] - P(3, 0x20), p[1] - P(3, 0x22)), '速さ %.2f %.2f' % (s(e.peek16(O(n) + 0x10)) / 16, s(e.peek16(O(n) + 0x12)) / 16), '段 %04X' % e.peek16(0x06018824 + 2 + 120 * n)); last = p
    e.step(['A'] if tk >> 8 and f % 16 < 4 else [])
