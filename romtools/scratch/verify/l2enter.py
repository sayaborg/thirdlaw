# レイノス2：耐久の大きい敵（試合の相手・ボス）が画面へ入ってくる道すじ（検証 458 章）。使い方：python3 l2enter.py 状態 f数 [耐久の下限] [押すキー]
import sys; sys.path[:0] = ['romtools']
from saturn_emu import Sat
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % sys.argv[1], 'rb').read()); e.run(1); N = int(sys.argv[2]); lo = int(sys.argv[3]) if len(sys.argv) > 3 else 100; keys = [k for k in (sys.argv[4] if len(sys.argv) > 4 else '').split('+') if k]
s = lambda v: v - 65536 if v & 32768 else v; O = lambda n: 0x06018824 + 120 * n; px = lambda n: (s(e.peek16(O(n) + 0x20)) / 16, s(e.peek16(O(n) + 0x22)) / 16); born = {}
for _ in range(20):
    if not e.peek16(0x06018A58) & 0x200: break
    for _ in range(10): e.step(['START'])
    for _ in range(10): e.step([])
for f in range(N):
    e.poke8(O(3) + 0x1C, 3); e.poke8(O(3) + 0x1D, 0xE7)
    for n in range(81, 113):
        h = e.peek16(O(n) + 4) << 16 | e.peek16(O(n) + 6); hp = s(e.peek16(O(n) + 0x1C)); k = n
        if not h or hp < lo: born.pop(k, None); continue
        if k not in born: born[k] = [f, h]
        t = f - born[k][0]
        if t % 20 == 0 and t <= 400 or h != born[k][1]: print('f', f, '#%d ＋%d %08X' % (n, t, h), '位置', *('%.0f' % v for v in px(n)), '速さ', round(s(e.peek16(O(n) + 0x10)) / 256, 2), round(s(e.peek16(O(n) + 0x12)) / 256, 2), '耐久', hp, '自機', *('%.0f' % v for v in px(3)), '段 %04X' % e.peek16(O(112) + 2))
        born[k][1] = h
    e.step(keys)
