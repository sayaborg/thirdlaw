"""検証 569：レイノス2 の敵に「傷を受けない印」（＋0D のビット 7）を立て続けた時と立てない時に、自機の弾が当たると何が起きるか（弾が消えるか・火花・音・数え ＋0C）を並べる。
 python3 l2immune.py 状態 [f の数]"""
import sys, collections; sys.path[:0] = ['romtools']
from saturn_emu import Sat
e = Sat(); e.run(2); OT = 0x06018824; w = e.peek16; L = lambda a: w(a) << 16 | w(a + 2); S = lambda v: v - 65536 if v > 32767 else v
st = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 500; B = open('/home/claude/rom/saturn_save/l2_%s.st' % st, 'rb').read()
def W16(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
for imm in (0, 1):
    e.load(B); e.run(1); born = collections.Counter(); snd = collections.Counter(); old = {}; dmg = 0; hp = {}; r4 = 0; near = 0
    for f in range(N):
        W16(0x060189A8, 700)
        for n in range(81, 113):
            if L(OT + 120 * n + 4) and imm: e.poke8(OT + 120 * n + 0x0D, 0x80)
        for c in range(8): W16(0x06004DB4 + 4 * c, 0x28)
        e.step((['RIGHT'] if f % 60 < 20 else []) + (['B'] if f % 10 < 5 else []))
        now = {n: L(OT + 120 * n + 4) for n in range(4, 300)}
        for n, h in now.items():
            if h and old.get(n) != h and old and n not in range(81, 113): born['%08X' % h] += 1
        for n in range(81, 113):
            v = w(OT + 120 * n + 0x1C)
            if n in hp and now[n] and now[n] == old.get(n) and v < hp[n]: dmg += 1
            hp[n] = v; r4 += now[n] != 0 and e.peek8(OT + 120 * n + 0x0C) > 0
        old = now
        for c in range(8):
            v = w(0x06004DB4 + 4 * c)
            if v != 0x28: snd['%02X' % v] += 1
    print(st, '印あり' if imm else 'ふつう', '傷の回', dmg, '数えの f', r4, '生まれた物', dict(born.most_common(9)), '音', dict(snd.most_common(8)), flush=True)
