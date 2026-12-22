# レイノス：武器を持ちかえた時（検証 375 章）。持っている弾・撃つ間 $B748・込め直し $B746・照準 ＋$1A・働く番号 $8096 を 1 f ごとに書く
# 使い方：python3 romtools/scratch/verify/lyswap.py 枠 0 の品 枠 1 の品 弾 0 弾 1（BCD 16 進）持ちかえる f[,もう一度替える f] f 数 [照準の始め 16 進] [状態]
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, D
I0, I1 = int(sys.argv[1]), int(sys.argv[2]); A0, A1 = int(sys.argv[3], 16), int(sys.argv[4], 16); SW = [int(x) for x in sys.argv[5].split(',')]; F = int(sys.argv[6]); aim = int(sys.argv[7], 16) if len(sys.argv) > 7 and sys.argv[7] != '-' else None
e = emu(); e.load(open(D + (sys.argv[8] if len(sys.argv) > 8 else 'st_stage2_play') + '.bin', 'rb').read()); e.run(1)
put = lambda a, v: e.data.memory.assign(0xFF0000 + a, '>u2', v); by = lambda a, v: e.data.memory.assign(0xFF0000 + a, '|u1', v)
def calm():
    by(0xB044, 16)
    for a in range(0xB3A0, 0xB558, 0x2C): put(a, 0)
for f in range(90):
    calm(); put(0x8096, 0); put(0xD056, I0); put(0xD058, I1)
    for i in range(2, 6): put(0xD056 + 2 * i, 0)
    put(0xD09A, A0); put(0xD09C, A1); put(0xB746, 0)
    if aim is not None: put(0xB04A, aim)
    e.step([])
old = set(); last = None
for f in range(F):
    calm(); k = ['A'] + (['C'] if f in SW else []); e.step(k); m = mem(e); s = {a: w16(m, a) for a in range(0xACC0, 0xAE78, 0x2C) if w16(m, a)}
    new = ['%X:%04X' % (a, s[a]) for a in s if a not in old]; gone = len([a for a in old if a not in s]); old = set(s)
    r = (w16(m, 0x8096), new, w16(m, 0xD09A), w16(m, 0xD09C))
    if new or r[0] != (last or r)[0] or f in SW or (last and (r[2], r[3]) != (last[2], last[3])): print('f%d 枠 %d 新しい弾 %s 弾数 %X %X 間 %d 込め %d 照準 %04X 飛ぶ弾 %d' % (f, r[0], ' '.join(new) or '-', r[2], r[3], w16(m, 0xB748), w16(m, 0xB746), w16(m, 0xB04A), len(s)))
    last = r
