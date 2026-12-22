"""検証 348：347.2 で機関砲（MG）が R11 の部品（枠 110）に当たらなかったわけ。
  弾を運ぶ所と、出てから運ぶまでの f（環境変数 WAIT。既定 1）、ほかの物の箱を外すか（ONLY=1）、本体の縦（LOW。自機から px。部品を画面の中へ下ろす）（部品からのずらし）を変えて、当たるか・傷がいくつかを武器ごとに数える（実。l2_boss_m1_go）。
  使い方：python3 romtools/scratch/verify/r11mg.py 武器番号 [横 px ...]"""
import os, sys; sys.path[:0] = ['romtools']
import leynos2_weapon_fire as F
LOW = os.environ.get('LOW'); LOW = LOW and int(LOW); ONLY = int(os.environ.get('ONLY', 0)); WAIT = int(os.environ.get('WAIT', 1)); OT = 0x06018824; e = F.e; L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2)
B = open('/home/claude/rom/saturn_save/l2_boss_m1_go.st', 'rb').read(); W = int(sys.argv[1])
def w(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
e.load(B); e.run(1)
for n in range(9, 108):
    for k in range(8): e.poke8(OT + 120 * n + k, 0)
for f in range(120): w(0x060189A8, 9000); e.step([])
F.setslot(2, W); b = OT + 120 * 110; e.step([]); base = e.save(); T = e.peek16(b + 76) << 16 | e.peek16(b + 78)
print('武器', W, '撃たれる箱', [F.s16(e.peek16(T + 2 * i)) for i in range(4)], '向き', e.peek8(b + 14) & 1)
for dx in [int(a) for a in sys.argv[2:]] or range(-60, 61, 20):
    r = []
    for dy in range(-60, 61, 20):
        e.load(base); lost = []; moved = {}; n = 0
        for f in range(24):
            w(OT + 120 * 108 + 0x20, (1024 - 80) * 16); LOW is None or w(OT + 120 * 108 + 0x22, (1024 + LOW) * 16); w(0x060189A8, 9000); w(b + 0x1C, 1300)
            if ONLY:
                for k in range(81, 128):
                    if k != 110:
                        for i in range(4): e.poke8(OT + 120 * k + 76 + i, 0)   # ほかの物の撃たれる箱を外し、部品だけに当たるようにする
            e.step(['B'] if f % 4 < 2 else [])
            v = 1300 - e.peek16(b + 0x1C)
            if v: lost.append(v)
            for k in range(4, 108):
                o = OT + 120 * k
                if L(o + 4) != 0x06021AF0: moved.pop(k, 0); continue
                moved[k] = moved.get(k, 0) + 1
                if moved[k] != WAIT: continue
                n += 1; C = e.peek8(o + 0x5A); V = (F.s16(e.peek16(o + 16)) / 16, F.s16(e.peek16(o + 18)) / 16)   # 出て WAIT f 目に 1 回だけ運ぶ
                w(o + 0x20, e.peek16(b + 0x20) + dx * 16); w(o + 0x22, e.peek16(b + 0x22) + dy * 16)
        r.append('%+d:%s/%d' % (dy, lost, n))
    print('部品だけ' if ONLY else 'そのまま', '武器', W, '横', dx, '待ち', WAIT, '＋5A', C, '弾の速さ', V, ' '.join(r), flush=True)
