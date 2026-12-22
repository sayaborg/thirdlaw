# 3 作品の自機の「踏み切りのしゃがみ」と「着地の硬直」を測る（検証 305 章）。
# 使い方：python3 romtools/scratch/verify/landlag.py v|l|l2 [機体の状態.st]
# 跳ぶを h f 押して離し、着いたあとに 何もしない／右を押す／跳ぶを押す を試して、状態の移り変わり・着く直前の縦の速さ・動けるようになる f を出す。
import os, struct, sys
D = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(D, '..', '..', '..')
sys.path[:0] = [D, os.path.join(ROOT, 'romtools')]
g = sys.argv[1]
if g == 'l2':
    import leynos2_weapon_fire as W
    e = W.e; J, FIRE = 'A', 'B'; st = sys.argv[2] if len(sys.argv) > 2 else 'l2_m1_play.st'
    def load(): W.load(st); e.run(2)
    def snap(): return e.peek8(0x06018976), W.s16(e.peek16(0x0601899C)) / 256, W.s16(e.peek16(0x0601899E)) / 256
    AIR = (1, 3, 8); GROUND = (0, 2)
else:
    from emu import Emu
    e = Emu(g); J = 'B'; S = os.path.join(ROOT, 'assets/original/romdata/states', *(['leynos'] if g == 'l' else []), 'st_boot_22.bin' if g == 'l' else 'st_after11b.bin')
    raw = open(S, 'rb').read()
    def load():
        e.load(raw)
        for _ in range(20): e.step([])
    if g == 'v':
        def snap():
            r = e.ram()[0x7E0000]; o = 0x14CA
            return struct.unpack_from('<H', r, o)[0], struct.unpack_from('<i', r, o + 0x18)[0] / 65536, struct.unpack_from('<i', r, o + 0x1C)[0] / 65536
        AIR = (0x885F, 0x8882, 0x88B8); GROUND = (0x8907,)
    else:
        def snap():
            b = bytearray(e.data.memory.blocks[0xFF0000]); b[0::2], b[1::2] = b[1::2], b[0::2]; o = 0xB030
            return struct.unpack_from('>H', b, o)[0], struct.unpack_from('>i', b, o + 0x1E)[0] / 65536, struct.unpack_from('>i', b, o + 0x22)[0] / 65536
        AIR = (0x1BEE, 0x1B82); GROUND = (0x1DDE,)
nm = lambda s: '%X' % s
for h in (1, 4, 8, 16, 40):
    for after in ([], ['RIGHT'], [J]):
        load(); out = []; old = None; land = None; air = False; v = 0; free = None
        for f in range(260):
            keys = [J] if f < h else (after if land is not None and f > land and (after != [J] or f % 2) else [])
            e.step(keys); s = snap()
            if s[0] != old: out.append('%s@%d' % (nm(s[0]), f)); old = s[0]
            if s[0] in AIR: air = True; v0, v = v, s[2]
            elif air and land is None: land = f; vl = v
            if land is not None and f > land and free is None:
                if after == ['RIGHT'] and s[1] > 0.05 or after == [J] and s[2] < -0.3: free = f - land
                if after == [] and s[0] in GROUND: free = f - land
            if free is not None and f > land + free + 3: break
        print('押す', h, 'f 着いたあと', after or '離す', '着く直前の縦 %.2f' % vl, '着いてから動ける', free, 'f', ' '.join(out[:9]), flush=True)
