"""検証 355：レイノス2 の物の装甲の番号（物体 ＋1E）が動いている間に変わる所を実機で記録する。 python3 l2armour.py 状態 f [反応を立てる f おき]
   反応を立てる：f おきに物体 ＋0C（r11＋4、撃たれた反応の数え）に 5 を書く"""
import sys; sys.path[:0] = ['romtools']
from saturn_emu import Sat
st, F = sys.argv[1], int(sys.argv[2]); K = int(sys.argv[3]) if len(sys.argv) > 3 else 0
OT = 0x06018824; e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/' + st + '.st', 'rb').read()); e.run(1)
for _ in range(20):   # 会話で止まっていたら送る
    if not e.peek16(0x06018A58) & 0x200: break
    for _ in range(10): e.step(['START'])
    for _ in range(10): e.step([])
P = {}; n = 0
s16 = lambda a: (e.peek16(a) ^ 0x8000) - 0x8000
L32 = lambda a: e.peek16(a) << 16 | e.peek16(a + 2)
for f in range(F):
    if K and f % K == K - 1:
        for i in range(1, 160):
            a = OT + i * 120
            if e.peek16(a + 0x1E) in (17, 33, 36) and L32(a + 4): e.poke8(a + 12, 5)
    e.poke8(OT + 360 + 0x1C, 2); e.poke8(OT + 360 + 0x1D, 188)   # 自機の耐久 700 を保つ
    e.step(['LEFT'] if (f // 90) % 2 else ['RIGHT'])
    for i in range(1, 160):
        a = OT + i * 120; h = L32(a + 4)
        if not h: P.pop(i, None); continue
        hp, ar, po = s16(a + 0x1C), e.peek16(a + 0x1E), e.peek8(a + 8)
        if i in P and P[i][0] == h and P[i][1] != ar and n < 40: n += 1; print(st, 'f', f, '物', i, '%08X' % h, '装甲', P[i][1], '→', ar, '前から', f - P[i][2], '姿勢', po, '反応', e.peek8(a + 12), '耐久', hp, flush=True)
        if i not in P or P[i][:2] != (h, ar): P[i] = (h, ar, f)
        if i == 112 and f == 0: print(st, '相手 %07X' % h, '型 r10＋2', e.peek8(a - 34), '装甲', ar)
print(st, '終わり f', F, '今いる物', [(i, '%07X' % v[0], v[1], s16(OT + i * 120 + 0x1C)) for i, v in P.items() if s16(OT + i * 120 + 0x1C) > 100][:8])
