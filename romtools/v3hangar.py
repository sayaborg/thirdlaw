# ステージ3 の格納庫：大型機（4C）と操縦者（48 の副番号 6）の動き（試作 479）。st_s3_preboss から、会話を送り、扉を撃ち、段の上へ自機を運んで右へ進む。
#  python3 v3hangar.py：f・画面の左の端・印 $007C・大型機（横・縦・横の速さ）・操縦者（処理・横・縦・＋10・数え ＋12）を並べる
import sys, struct, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from emu import Emu
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
e = Emu('v'); e.load(open(ROOT + '/assets/original/romdata/states/st_s3_preboss.bin', 'rb').read()); e.step([]); prev = None
r = lambda a: struct.unpack_from('<h', e.ram()[0x7E0000], a)[0]
def put(a, v): [e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]
for f in range(1200):
    put(0x14D4, 256)   # 自機の耐久
    e.step((['A', 'B', 'Y'][f // 4 % 3:][:1] if f % 8 < 4 else []) if f < 60 else ['RIGHT'] + ((['Y'] if f % 12 < 9 else []) if 160 < f < 700 else ['B'] if f % 90 < 60 else []))
    if 150 <= f < 155 or 700 <= f < 705: put(0x14F0, 90); put(0x14EC, 100)
    S = {}
    for a in range(0x610, 0x1A00, 0x3A):
        h = r(a) & 0xFFFF
        if h in (0xC5D1, 0xC5E1): S['大型機'] = (r(a + 0x22), r(a + 0x26), round(r(a + 0x1A) + (r(a + 0x18) & 0xFFFF) / 65536, 3))
        if h in (0xC0F8, 0xC104, 0xC0EE): S['操縦者'] = ('%04X' % h, r(a + 0x22), r(a + 0x26), r(a + 0x10), r(a + 0x12))
    k = (S.get('操縦者', '-')[0], '大型機' in S)
    if k != prev or (r(0x7C) > 0 and f % 10 == 0): print(f, '左', r(0x19C8), '下の限り', r(0x19C6), '印', r(0x7C), S); prev = k
    if '大型機' not in S: break
