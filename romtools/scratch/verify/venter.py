# ヴァルケン：敵が画面へ入ってくる道すじ（出た時から n f の画面・地図の位置）を実機で見る（検証 448 章）。使い方：python3 venter.py 状態 f数 [押すキー（+でつなぐ）] [耐久の下限]
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); W = lambda m, a: struct.unpack_from('<h', m, a)[0]; e.load(open('assets/original/romdata/states/%s.bin' % sys.argv[1], 'rb').read())
N = int(sys.argv[2]); keys = [k for k in (sys.argv[3] if len(sys.argv) > 3 else '').split('+') if k]; lo = int(sys.argv[4]) if len(sys.argv) > 4 else 200; born = {}
for f in range(N):
    m = bytes(e.ram()[0x7E0000]); talk = W(m, 0x1B7A); e.data.memory.assign(0x7E14D4, '<u2', 400); e.step((['A'] if f % 16 < 3 else []) if talk else keys); m = bytes(e.ram()[0x7E0000])
    if W(m, 0x1B7A) and not talk: print('f', f, '会話が出た 時計', W(m, 0x19C2))
    if talk: continue
    for s in range(0x1578, 0x17BC, 0x3A):
        h = W(m, s) & 0xFFFF
        if not h or W(m, s + 0xA) < lo: born.pop(s, None); continue
        x, y = W(m, s + 0x22), W(m, s + 0x26); b = born.get(s)
        if b is None or abs(b[1] - x) + abs(b[2] - y) > 60 or b[4] != h: born[s] = b = [f if b is None else b[0], x, y, 0, h]; print('f', f, '枠 %04X 処理 %04X' % (s, h), '画面', x, y, '地図', x + W(m, 0x19CC), y + W(m, 0x19CE), '耐久', W(m, s + 0xA), '時計', W(m, 0x19C2)); continue
        b[1], b[2] = x, y; b[3] += 1
        if b[3] % 20 == 0 and b[3] <= 240: print('   f', f, '枠 %04X' % s, '画面', x, y, '地図', x + W(m, 0x19CC), y + W(m, 0x19CE), '自機', W(m, 0x14EC), W(m, 0x14F0))
