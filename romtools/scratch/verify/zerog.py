# 3 作品の自機の無重力の動きを測る（検証 308 章）。使い方：python3 romtools/scratch/verify/zerog.py v|l|l2 状態 [押す f]
# 右・左・上・下を n f 押し、離して 30 f、（別の回で）右のあと左。毎フレームの横・縦の速さから、加速・最高速・離した時の減り方を出す。
import os, struct, sys
D = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(D, '..', '..', '..')
sys.path[:0] = [D, os.path.join(ROOT, 'romtools')]
g, st = sys.argv[1:3]; n = int(sys.argv[3]) if len(sys.argv) > 3 else 60
if g == 'l2':
    import leynos2_weapon_fire as W
    e = W.e
    def load(): W.load(st); e.run(2)
    def v(): return W.s16(e.peek16(0x0601899C)) / 256, W.s16(e.peek16(0x0601899E)) / 256
    def info(): return '重力 %d 印 %02X 状態 %d 止まり %d' % (e.peek16(0x0602532C), e.peek8(0x060FB7C2), e.peek8(0x06018976), e.peek16(0x06018A58))
else:
    from emu import Emu
    e = Emu(g); raw = open(os.path.join(ROOT, 'assets/original/romdata/states', *(['leynos'] if g == 'l' else []), st), 'rb').read()
    def load(): e.load(raw); e.run(20)
    def mem():
        if g == 'v': return e.ram()[0x7E0000]
        b = bytearray(e.data.memory.blocks[0xFF0000]); b[0::2], b[1::2] = b[1::2], b[0::2]; return bytes(b)
    F, o = ('<i', 0x14CA + 0x18) if g == 'v' else ('>i', 0xB030 + 0x1E)
    def v(): m = mem(); return struct.unpack_from(F, m, o)[0] / 65536, struct.unpack_from(F, m, o + 4)[0] / 65536
    def info(): m = mem(); return '処理 %04X' % struct.unpack_from(F[0] + 'H', m, 0x14CA if g == 'v' else 0xB030)[0]
def play(*parts):
    load(); s = [v()]
    for k, m in parts:
        for _ in range(m): e.step(k); s.append(v())
    return s
load(); print(g, st, info())
for key, ax in (('RIGHT', 0), ('LEFT', 0), ('UP', 1), ('DOWN', 1)):
    s = [q[ax] for q in play(([key], n), ([], 30))]; t = max(s[:n + 1], key=abs)
    print(key, '始め', [round(x, 3) for x in s[:9]], '最高 %.3f（%d f）' % (t, s.index(t)), '離したあと', [round(x, 3) for x in s[n:n + 31:5]], flush=True)
s = [q[0] for q in play((['RIGHT'], n), (['LEFT'], 60))]; print('右のあと左', [round(x, 2) for x in s[n::6]], info())
