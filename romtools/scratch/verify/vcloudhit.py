# ヴァルケン場面 8：雲（$82:B716）が自機に傷を与えるかを、敵の弾を消した時と残した時で比べる（検証 523 章。521.1 の「B716 の弾」の訂正）
import sys, struct, collections; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); A = e.data.memory
for kill in (0, 1):
    e.load(open('assets/original/romdata/states/st_sc08_play.bin', 'rb').read()); C = collections.Counter(); n = 0
    for f in range(1500):
        m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]; S = lambda a: struct.unpack_from('<h', m, a)[0]; A.assign(0x7E14D4, '<u2', 200); near = []
        for a in range(0x854, 0x1580, 2):
            if W(a + 2) >> 8 != 0x82: continue
            if W(a) == 0xB716 and n % 2 == 0:
                for o in (0x22, 0x26): A.assign(0x7E0000 + a + o, '<i2', S(0x14CA + o))
            if W(a) in (0xBA89, 0xBA96, 0xA535, 0xA531):
                if kill: A.assign(0x7E0000 + a, '<u2', 0)
                elif abs(S(a + 0x22) - S(0x14EC)) < 40 and abs(S(a + 0x26) - S(0x14F0)) < 48: near.append('%04X' % W(a))
        n += 1; e.step([]); h = 200 - struct.unpack('<h', bytes(e.ram()[0x7E0000])[0x14D4:0x14D6])[0]
        if h: C['傷 %d 近くの弾 %s' % (h, ' '.join(sorted(set(near))) or 'なし')] += 1
    print('弾を消す' if kill else 'そのまま', dict(C))
