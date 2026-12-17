"""検証 191：ステージ2 のボスが出てくる所（＋28 が $84:A603 → $A62B → 96 f で $A646）を実で見る。
  python3 v2bossin.py [状態] [f数]  自機は右へ歩く。ボス（＋28 が A603/A62B/A646 の物）の ＋22・＋26（画面）、＋38、数え ＋12、自機の ＋22、会話 $19C8 を、変わった f だけ出す"""
import sys, struct
sys.path.insert(0, '/home/user/thirdlaw/romtools')
from emu import Emu
S = '/home/user/thirdlaw/assets/original/romdata/states/'
st = sys.argv[1] if len(sys.argv) > 1 else 'st_s2_bossarea.bin'; N = int(sys.argv[2]) if len(sys.argv) > 2 else 1500
e = Emu('v'); e.load(open(S + st, 'rb').read()); rd = lambda r, a: struct.unpack_from('<H', r, a)[0]; s16 = lambda v: v - 65536 if v >= 32768 else v
b = None; prev = None; t0 = None
for f in range(N):
    e.data.memory.assign(0x7E14D4, '|u1', 0); e.data.memory.assign(0x7E14D5, '|u1', 1)
    e.step(['RIGHT'] if f % 40 < 30 else []); r = e.ram()[0x7e0000]
    if b is None:
        for s in range(0x600, 0x1A00, 2):
            if rd(r, s + 2) in (0x8283, 0x8483) and rd(r, s) and rd(r, s + 0x28) in (0xA603, 0xA62B): b = s; print('f', f, 'ボスの枠 %X' % s); break
        if b is None: continue
    v = (rd(r, b + 0x28), s16(rd(r, b + 0x22)), s16(rd(r, b + 0x26)), s16(rd(r, b + 0x38)), rd(r, b + 0x12), s16(rd(r, 0x14CA + 0x22)), rd(r, 0x19C8))
    if v[0] == 0xA62B and t0 is None: t0 = f
    if v != prev and (prev is None or v[0] != prev[0] or v[0] != 0xA62B or f % 8 == 0 or f - (t0 or f) < 4 or (v[0] != 0xA62B and f % 8 == 0)):
        print('f%5d ＋28 %04X 位置(%d, %d) ＋38 %d 数え %d 自機の横 %d 差 %d 会話 %04X' % ((f,) + v[:6] + (v[1] - v[5], v[6])))
    prev = v
    if v[0] not in (0xA603, 0xA62B) and (t0 is None or f - t0 > int(__import__('os').environ.get('AFTER', '0'))): break
