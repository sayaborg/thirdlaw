"""検証 192：ステージ2 の画面送りの間（st_stage2_fly）、自機を 1 つの向きへ押し続けて、画面の端でどうなるか（＋22・＋26・耐久 $14D4・処理 ＋0）を見る（実）。
  python3 v2edge.py 状態 キー[+キー] f数"""
import sys, struct
sys.path.insert(0, '/home/user/thirdlaw/romtools')
from emu import Emu
S = '/home/user/thirdlaw/assets/original/romdata/states/'
st, keys, N = sys.argv[1], [k for k in sys.argv[2].split('+') if k], int(sys.argv[3])
e = Emu('v'); e.load(open(S + st, 'rb').read()); rd = lambda r, a: struct.unpack_from('<H', r, a)[0]; s16 = lambda v: v - 65536 if v >= 32768 else v
prev = None
for f in range(N):
    e.step(keys); r = e.ram()[0x7e0000]; P = 0x14CA
    v = (s16(rd(r, P + 0x22)), s16(rd(r, P + 0x26)), s16(rd(r, 0x14D4)), rd(r, P))
    if prev is None or v[2:] != prev[2:] or f % 30 == 0 or v[0] < 16 and v[0] != prev[0]: print('f%4d 画面(%d, %d) 耐久 %d 処理 %04X' % ((f,) + v))
    prev = v
