# ヴァルケン場面 7 の終わり：中ボスのあと、発射台のシャトル（$82:E3F7 → $82:E431）と砲（$82:BAC4）・会話・打ち上げを実機で見る（検証 449 章）。使い方：python3 vsilo.py 状態 f数 キー
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); W = lambda m, a: struct.unpack_from('<h', m, a)[0]; e.load(open('assets/original/romdata/states/%s.bin' % sys.argv[1], 'rb').read()); keys = [k for k in sys.argv[3].split('+') if k]; last = None
for f in range(int(sys.argv[2])):
    m = bytes(e.ram()[0x7E0000]); talk = W(m, 0x1B7A); e.data.memory.assign(0x7E14D4, '<u2', 400); k = list(keys)
    if 'B' in k and f % 60 > 30: k.remove('B')
    e.step((['A'] if f % 16 < 3 else []) if talk else k); m = bytes(e.ram()[0x7E0000])
    o = [('%04X' % (W(m, s) & 0xFFFF), W(m, s + 0x22), W(m, s + 0x26), W(m, s + 0xA)) for s in range(0x88E, 0x17BC, 0x3A) if W(m, s) & 0xFFFF in (0xE3F7, 0xE411, 0xE431, 0xE445, 0xE450, 0xE469, 0xE4A7, 0xBAC4, 0xBB5F)]
    key = (tuple((q[0], q[3]) for q in o), W(m, 0x1B7A), W(m, 0x1FE))
    if key != last or f % 200 == 0: print('f', f, 'カメラ', W(m, 0x19CC), W(m, 0x19CE), '自機', W(m, 0x14EC), W(m, 0x14F0), '会話 %04X' % (W(m, 0x6E8) & 0xFFFF) if W(m, 0x1B7A) else '', '次', W(m, 0x1FE), '弾', sum(1 for s in range(0x1286, 0x14CA, 0x3A) if W(m, s)), o); last = key
