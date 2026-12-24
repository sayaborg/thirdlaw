# ヴァルケン：種類 3E（処理 $82:BDAC）が去る所（$82:BE2B）の速さ・弾・消えるまでの f を測る（検証 594 章）。使い方：python3 v3eleave.py 状態 [押すボタン]
#  種類 3E の数え ＋12 を 508 に書いて、すぐ去らせる
import sys; sys.path[:0] = ['romtools']
from emu import Emu
S, B = sys.argv[1], sys.argv[2:]; e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % S, 'rb').read())
W = lambda r, a: int(r[a]) | int(r[a + 1]) << 8; sg = lambda v: v - 65536 if v > 32767 else v
w16 = lambda a, v: [e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]
who = None; t = 0; shots = 0; ps = set(); x0 = 0
for f in range(1500):
    w16(0x14D4, 200); e.step(B); r = e.ram()[0x7E0000]
    if who is None:
        L = [a for a in range(0x1578, 0x17BC, 0x3A) if W(r, a) == 0xBDAC and 20 < sg(W(r, a + 0x22)) < 240]
        if L: who = L[0]; w16(who + 0x12, 508); print(S, 'f', f, hex(who), '画面', sg(W(r, who + 0x22)), sg(W(r, who + 0x26))); x0 = W(r, 0x19CC)
        continue
    h = W(r, who); t += 1; sh = {a for a in range(0x1286, 0x14CA, 0x3A) if W(r, a)}
    if h == 0xBE2B: shots += len(sh - ps)
    ps = sh
    if h not in (0xBDAC, 0xBE2B): print('  消えた', t, 'f 後（処理 %04X）、去る間に出た敵の弾' % h, shots, '画面の送り', W(r, 0x19CC) - x0); break
    if t % 15 == 0: print('  %d f 処理 %04X 画面 %d,%d 速さ %.2f,%.2f 目標 %d,%d' % (t, h, sg(W(r, who + 0x22)), sg(W(r, who + 0x26)), sg(W(r, who + 0x1A)) + W(r, who + 0x18) / 65536, sg(W(r, who + 0x1E)) + W(r, who + 0x1C) / 65536, sg(W(r, who + 0x36)), sg(W(r, who + 0x38))))
else: print(S, 'いない' if who is None else '消えない')
