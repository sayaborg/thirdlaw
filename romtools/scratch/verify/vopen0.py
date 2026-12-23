# ヴァルケン場面 0 の始まり（戦艦の突入。$82:8A92 が動いている間）：物の枠に新しく出た物の処理・場所・音の頼みを f（場面の時計 $19C2）ごとに並べる（試作 465）
#  使い方：python3 -W ignore romtools/scratch/verify/vopen0.py 始まりの状態（ゲームの始めから場面 0 まで START を押して作る）
import sys; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open(sys.argv[1], 'rb').read()); w = lambda m, a: int.from_bytes(m[a:a + 2], 'little', signed=True); u = lambda m, a: int.from_bytes(m[a:a + 2], 'little')
SL = list(range(0x0600, 0x1A00, 0x3A)); old = {}
SL = [a for a in range(0x1286, 0x14CA, 0x3A)] + [a for a in range(0x0A00, 0x1286, 0x3A)] + list(range(0x1504, 0x17BC, 0x3A))
p = None; k = 0
for i in range(1500):
    e.step(['Y'] if i % 20 < 4 and i < 330 else []); m = bytes(e.ram()[0x7E0000]); c = w(m, 0x19C2)
    if c > 640: break
    for a in range(0x0600, 0x1A00, 2):   # 枠の始めは決めず、＋2 が $0082〜$0084 のバンクの物を探す
        if a % 0x3A != 0x1286 % 0x3A: continue
        h = u(m, a); b = m[a + 2]
        if h and b in (0x82, 0x83, 0x84, 0) and old.get(a) != h:
            print(c, '%04X' % a, '処理 %02X:%04X' % (b, h), '画面', w(m, a + 0x22) - w(m, 0x19CC), w(m, a + 0x26) - w(m, 0x19CE), '生', m[a:a + 0x3A].hex(' ', 2) if k < 6 else ''); k += 1
        old[a] = h
