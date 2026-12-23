# ヴァルケン場面 14：自機が何もしない時・歩く時に、相手（エース）が画面の外へどこまで出るか。撃たれて倒れた体が画面の外でも残るか（検証 464 章）。使い方：python3 v14off.py キー f数 [倒す時の画面の横の上限]
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/st_sc14_play.bin', 'rb').read()); W = lambda m, a: struct.unpack_from('<h', m, a)[0]
keys = [k for k in sys.argv[1].split('+') if k != '-']; lim = int(sys.argv[3]) if len(sys.argv) > 3 else None; k = None; xs = []; last = None
for f in range(int(sys.argv[2])):
    m = bytes(e.ram()[0x7E0000]); e.data.memory.assign(0x7E14D4, '<u2', 384); e.data.memory.assign(0x7E14FE, '<u2', 384); talk = W(m, 0x1B7A); x, y, h = W(m, 0x1578 + 0x22), W(m, 0x1578 + 0x26), W(m, 0x1578) & 0xFFFF
    if h and not talk: xs.append((x, f))
    if lim is not None and k is None and x < lim and h: k = f; e.data.memory.assign(0x7E1578 + 0xA, '<u2', 0xFFFF); print('倒す f', f, '横', x, '縦', y)
    if k is not None and (h, talk) != last: print('  +%d' % (f - k), '処理 %04X' % h, '横', x, '縦', y, '会話' if talk else ''); last = (h, talk)
    e.step((['A'] if f % 16 < 3 else []) if talk else keys)
print(sys.argv[1], '画面の横の幅', min(xs), max(xs), '画面の外にいた f', sum(1 for x, _ in xs if x < 0 or x > 256), '−48〜303 の外', sum(1 for x, _ in xs if x < -48 or x > 303), '/', len(xs))
