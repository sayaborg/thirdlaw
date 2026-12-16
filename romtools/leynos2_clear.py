"""レイノス2：状態から敵を倒し続けて、任務の段階がどう進むかを記録する（解析 50 の 3 章・6 章）。
  python3 romtools/leynos2_clear.py 状態 [フレーム数] [書き出す状態] [横 縦]
  例：python3 romtools/leynos2_clear.py l2_m2_base.st 4800          （任務 2 の終わる条件）
      python3 romtools/leynos2_clear.py l2_run_m6_12000.st 3000 l2_m6_open.st   （任務 6 の外の敵を倒して要塞の入り口を開ける）
やり方：枠 2 番に GG-XR1（27）を書き（leynos2_weapon_fire.py の書き方）、B を 2 フレームおきに押す（照準は AUTO）。
300 フレームおきに、物体 81〜112 の耐久力（＋1C）を 1 にする（倒すまでの時間を縮めるため。倒れ方は原作の処理のまま）。自機の耐久力は 700 に保つ。
横 縦を渡すと、自機をその位置（自機の系、px）に 300 フレームおきに置く（弾の届かない所の敵へ近づくため）。
記録（200 フレームおき）：任務の段階（$0601FDB8）、$0602F9CF（任務 2 の敵を出す物が出した数）、$0602F9D0、物体 81〜112 の数、
任務 2 の最後の敵（＋04 が $060A5E24 の物）の有無。段階が変わった所も記録する。段階が 0（任務の終わり）になったら止める。"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import leynos2_weapon_fire as W
e = W.e; OT = 0x06018824; P = 0x06018960; STAGE = 0x0601FDB8
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
def W16(a, v): e.poke8(a, (v >> 8) & 255); e.poke8(a + 1, v & 255)
def W32(a, v):
    for i in range(4): e.poke8(a + i, (v >> (24 - 8 * i)) & 255)
a = sys.argv[1:]
W.load(a[0]); e.run(1); W.setslot(2, 27)
N = int(a[1]) if len(a) > 1 else 4800
OUT = a[2] if len(a) > 2 else None
XY = (int(a[3]), int(a[4])) if len(a) > 4 else None
last = None
for f in range(N):
    W16(0x060189A8, 700)
    if f % 300 == 0:
        for n in range(81, 113):
            if L(OT + 120 * n + 4) and e.peek16(OT + 120 * n + 0x1C) > 1: W16(OT + 120 * n + 0x1C, 1)
        if XY: W32(P + 0x9C, XY[0] * 16); W16(P + 0xA2, XY[1] * 16)
    e.step(['A'] if f % 40 < 2 else ['LEFT'] if 20 <= f % 40 < 22 else ['B'] if f % 2 == 0 else [])
    s = L(STAGE)
    if f % 200 == 0 or s != last:
        live = [n for n in range(81, 113) if L(OT + 120 * n + 4)]
        print(f, '段階 %08X' % s, 'F9CF', e.peek8(0x0602F9CF), 'F9D0', e.peek8(0x0602F9D0), '物の数', len(live),
              '最後の敵', any(L(OT + 120 * n + 4) == 0x060A5E24 for n in live),
              '自機', L(P + 0x9C) // 16, e.peek16(P + 0xA2) // 16, flush=True)
        last = s
        if s == 0: break
if OUT: open(W.SAVE + OUT, 'wb').write(e.save()); print("書いた", W.SAVE + OUT)
