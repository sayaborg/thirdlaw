"""検証 347：R11 のこわれた部品（枠 110・112）に自機の弾を当てると本体（枠 108）が減るか（実。l2_boss_m1_go）。
  自機が撃った弾の物を、出た次の f に部品の撃たれる箱の中へ運ぶ。部品が生きている時・こわれた後・遠く（対照）を比べる。"""
import sys, collections; sys.path[:0] = ['romtools']
import leynos2_weapon_fire as F
OT = 0x06018824; e = F.e; L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2); B = open('/home/claude/rom/saturn_save/l2_boss_m1_go.st', 'rb').read()
def w(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
WPN = int(sys.argv[1]) if len(sys.argv) > 1 else 21
hp = lambda: [e.peek16(OT + 120 * n + 0x1C) for n in range(108, 113)]
def one(part, broken, off):
    e.load(B); e.run(1)
    for n in range(9, 108):
        for k in range(8): e.poke8(OT + 120 * n + k, 0)
    for f in range(30): w(0x060189A8, 9000); e.step([])
    if broken: w(OT + 120 * part + 0x1C, 0)
    for f in range(90): w(0x060189A8, 9000); e.step([])
    F.setslot(2, WPN)   # B の枠に入れる武器の番号
    a = hp(); H = collections.Counter(); lost = collections.Counter(); prev = a
    for f in range(300):
        w(OT + 120 * 108 + 0x20, (1024 + (-80 if part == 110 else 160)) * 16)   # 部品が自機の右 60 px に来るように本体を置く。画面の外の弾は消えるため
        w(0x060189A8, 9000); e.step(['B'] if f % 4 < 2 else [])
        b = OT + 120 * part; face = 1 if e.peek8(b + 14) & 1 == 0 else -1
        for k in range(4, 113):
            o = OT + 120 * k
            if L(o + 4) != 0x06021AF0: continue   # 自機の弾の処理
            H['自機の弾'] += 1
            w(o + 0x20, e.peek16(b + 0x20) + face * off[0] * 16); w(o + 0x22, e.peek16(b + 0x22) + off[1] * 16)
        c = hp()
        for i in range(5):
            if c[i] < prev[i]: lost[108 + i] += prev[i] - c[i]
        prev = c
    print('武器', WPN, '部品', part, 'こわれた後' if broken else '生きている', 'ずらし', off, '前', a, '後', hp(), '減った合計', dict(lost), '弾を見た f', dict(H.most_common(4)), flush=True)
OFF = [tuple(map(int, a.split(','))) for a in sys.argv[2:]] or [(110, 60, 0), (112, 16, -32)]   # 部品,前へ px,下へ px
for part, x, y in OFF:
    one(part, 0, (x, y)); one(part, 1, (x, y))
