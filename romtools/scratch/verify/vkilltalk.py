# ヴァルケン：相手の耐久を負（または決めた値）にしてから、会話が出るまでの f と、その間の処理の番地の移りを実機で見る（検証 451 章）
# 使い方：python3 vkilltalk.py 状態 相手の処理の番地の始め 終わり（16 進） 入れる耐久 [f 数] [again：範囲の処理の物が正の耐久で居るたびに入れ直す（2 段の相手・複数の砲）]
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
st, lo, hi, hp = sys.argv[1], int(sys.argv[2], 16), int(sys.argv[3], 16), int(sys.argv[4]); N = int(sys.argv[5]) if len(sys.argv) > 5 else 900
e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); W = lambda m, a: struct.unpack_from('<h', m, a)[0]; U = lambda m, a: struct.unpack_from('<H', m, a)[0]
m = bytes(e.ram()[0x7E0000]); T = None; pt = 0; last = None; k0 = None
for f in range(N):
    talk = W(m, 0x1B7A); e.data.memory.assign(0x7E14D4, '<u2', 400); e.step(['A'] if talk and f % 16 < 3 else []); m = bytes(e.ram()[0x7E0000])
    if T is None and not talk:
        c = [a for a in range(0x1578, 0x17F7, 0x3A) if lo <= U(m, a) <= hi]
        if c and f > 4: T = max(c, key=lambda a: W(m, a + 0xA)); k0 = f; print('f', f, '枠 %04X 処理 %04X 耐久 %d → %d' % (T, U(m, T), W(m, T + 0xA), hp), '画面', W(m, 0x19CC), W(m, 0x19CE)); e.data.memory.assign(0x7E0000 + T + 0xA, '<u2', hp & 0xFFFF)
    if T is None: continue
    if len(sys.argv) > 6 and not talk:
        for a in range(0x1578, 0x17F7, 0x3A):
            if lo <= U(m, a) <= hi and W(m, a + 0xA) > 0 and U(m, a) != 0xEAF4: e.data.memory.assign(0x7E0000 + a + 0xA, '<u2', hp & 0xFFFF); print(' +%d' % (f - k0), '入れ直す %04X' % a, '処理 %04X' % U(m, a))
    h = U(m, T); g = f - k0
    if h != last: print(' +%d' % g, '処理 %04X' % h, '地図', W(m, T + 0x22) + W(m, 0x19CC), W(m, T + 0x26) + W(m, 0x19CE), '耐久', W(m, T + 0xA)); last = h
    if W(m, 0x1B7A) and not pt: print(' +%d' % g, '会話 %04X' % U(m, 0x6E8), '画面', W(m, 0x19CC), W(m, 0x19CE), '相手の縦', W(m, T + 0x26) + W(m, 0x19CE))
    pt = W(m, 0x1B7A)
