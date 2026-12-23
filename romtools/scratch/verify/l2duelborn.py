# レイノス2 任務 3：試合の相手を次々に倒し、次の相手（物体 112）が置かれる所・時・始めの動きを見る（検証 458 章）。使い方：python3 l2duelborn.py 状態 f数 [押すキー]
import sys; sys.path[:0] = ['romtools']
from saturn_emu import Sat
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % sys.argv[1], 'rb').read()); e.run(1); keys = [k for k in (sys.argv[3] if len(sys.argv) > 3 else '').split('+') if k]
s = lambda v: v - 65536 if v & 32768 else v; O = lambda n: 0x06018824 + 120 * n; P = lambda n, o: s(e.peek16(O(n) + o)) / 16
for _ in range(20):
    if not e.peek16(0x06018A58) & 0x200: break
    for _ in range(10): e.step(['START'])
    for _ in range(10): e.step([])
h0 = 0; t0 = 0; ph = None; dead = -1
for f in range(int(sys.argv[2])):
    e.poke8(O(3) + 0x1C, 3); e.poke8(O(3) + 0x1D, 0xE7); n = 112
    h = e.peek16(O(n) + 4) << 16 | e.peek16(O(n) + 6); hp = s(e.peek16(O(n) + 0x1C)); p = e.peek16(O(n) + 2)
    if h != h0: print('f', f, '処理 %08X → %08X' % (h0, h), '倒してから', f - dead); h0 = h; t0 = f; ph = None
    t = f - t0
    if h and (t < 3 or p != ph or t % 40 == 0) and t < 200: print('  ＋%d' % t, '段 %04X' % p, '位置 %.1f %.1f' % (P(n, 0x20), P(n, 0x22)), '速さ %.2f %.2f' % (s(e.peek16(O(n) + 0x10)) / 16, s(e.peek16(O(n) + 0x12)) / 16), '耐久', hp, '自機 %.0f %.0f' % (P(3, 0x20), P(3, 0x22)))
    ph = p
    if h and t == 200 and hp > 0: e.poke8(O(n) + 0x1C, 0xFF); e.poke8(O(n) + 0x1D, 0xF0); dead = f; print('f', f, '倒す')
    e.step(keys if h else (['B'] if f % 8 < 4 else []))   # 次の試合へは B で送る
