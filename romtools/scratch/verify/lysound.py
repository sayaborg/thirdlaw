# レイノス：効果音の頼み（語 $FF8088 に番号＋1）と曲の番号（$FF808A）が変わった f を、押したボタン・自機の変化と並べて出す（検証 401 章）
#  使い方：python3 -W ignore romtools/scratch/verify/lysound.py [状態.bin …]
import sys, collections; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, sb, D
e = emu()
SC = [('何もしない', [], 60), ('跳ぶ B 短く', ['B'], 8), ('着地まで', [], 90), ('跳んで噴く B', ['B'], 60), ('落ちて着地', [], 120), ('歩く', ['RIGHT'], 60), ('ローラー C', ['C', 'RIGHT'], 60), ('しゃがむ', ['DOWN'], 30)] + [('撃つ A 武器 %d' % i, ['A'], 48) for i in range(4)]
for st in sys.argv[1:] or ('st_stage2_play.bin', 'st_stage3_play.bin', 'st_stage5_play.bin'):
    e.load(open(D + st, 'rb').read()); m = mem(e); print(st, '曲 %X' % w16(m, 0x808A)); pv = w16(m, 0x8088); hp = sb(m[0xB044])
    for n, k, N in SC:
        if '武器' in n and n[-1] != '0': e.step(['X']); [e.step([]) for _ in range(12)]
        C = collections.Counter(); H = []
        for f in range(N):
            e.step(k); m = mem(e); v = w16(m, 0x8088)
            if v and v != pv: C['%02X' % (v - 1)] += 1
            pv = v; h = sb(m[0xB044])
            if h < hp: H.append('%d(%d)' % (f, h - hp))
            hp = h
        print('  %s（処理 %X）：' % (n, w16(m, 0xB030)), dict(C), '自機の傷 ' + ' '.join(H) if H else '')
