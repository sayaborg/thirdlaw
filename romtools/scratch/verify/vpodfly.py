# ヴァルケン場面 7 の終わり：噴射器（$82:9B4D）が飛んで来て付くまでと、付いたあとの自機の動き（検証 464 章）。使い方：python3 vpodfly.py キー [横]（横を書くと、打ち上げの会話のあと、画面のその横まで左へ戻って待つ）
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/st_sc07_tour_end.bin', 'rb').read()); W = lambda m, a: struct.unpack_from('<h', m, a)[0]
keys = [k for k in sys.argv[1].split('+') if k != '-']; X = int(sys.argv[2]) if len(sys.argv) > 2 else None
for f in range(1300):
    m = bytes(e.ram()[0x7E0000]); n = W(m, 0x1FE); c = 255 - n
    if W(m, 0x19D0) != 7 or n < 0: break
    if n > 0 and (c < 60 and c % 6 == 0 or c % 12 == 0):
        p = [(W(m, s + 0x22), W(m, s + 0x26)) for s in range(0x88E, 0x17F7, 0x3A) if W(m, s) & 0xFFFF == 0x9B4D]
        print(c, '自機の画面の横', W(m, 0x14EC), '縦', W(m, 0x14F0), '地図の縦', W(m, 0x14F0) + W(m, 0x19CE), '処理 %04X' % (W(m, 0x14CA) & 0xFFFF), '噴射器', p)
    e.data.memory.assign(0x7E14D4, '<u2', 900); k = ['RIGHT'] + (['B'] if f % 60 < 30 else [])
    if f >= 700: k = keys if X is None else ['LEFT'] if n <= 0 and W(m, 0x14EC) > X else []
    e.step((['A'] if f % 16 < 3 else []) if W(m, 0x1B7A) else k)
