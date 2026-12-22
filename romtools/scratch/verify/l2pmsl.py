"""検証 296：自機の誘導弾を、原作どおり誘導弾の枠（1 番、X）で撃ち、向き・速さ・追う相手を毎 f 記録して、読んだ決まりと突き合わせる。
  python3 romtools/scratch/verify/l2pmsl.py [武器の番号=41] [状態=l2_m1_enemy.st] [フレーム=200]
決まり（プ）：出る向き＝水平から（行 +34 ＋ 行 +35 × k）×4／1024 周、速さ＝行[12]/16 ×（(行 +41 ×16 ＋ 行 +44 × 加速した f)/256）px/f、
残りの命 < 行 +40 で加速、残りの命 < 行 +36 で相手（物の +0）の向きへ 1 f に行 +45／1024 周ずつ回る。"""
import sys, os, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import leynos2_weapon_fire as W
e = W.e; a = sys.argv[1:]; k = int(a[0]) if a else 41; st = a[1] if len(a) > 1 else 'l2_m1_enemy.st'; N = int(a[2]) if len(a) > 2 else 200
b = [x for v in W.R[str(k)] for x in ((v >> 8) & 255, v & 255)]
def u32(p): return e.peek16(p) << 16 | e.peek16(p + 2)
def rd(n):
    p = W.OT + 120*n
    return dict(h=u32(p + 4), tgt=u32(p), life=e.peek8(p + 9), ang=e.peek16(p + 20) & 1023, sp=e.peek16(p - 6), x=W.s16(e.peek16(p + 32))/16, y=W.s16(e.peek16(p + 34))/16, hp=W.s16(e.peek16(p + 0x1C)))
W.load(st); e.run(2); W.setslot(1, k); e.run(10)
me = {}; own = {}; tot = 0; bad = 0
for f in range(N):
    before = {n for n in range(19, 81) if u32(W.OT + 120*n + 4)}
    e.step(['X'] if f < 2 else [])
    for n in range(19, 81):
        o = rd(n)
        if n not in me and n not in before and o['h'] == 0x06021AF0 and o['life'] > 200 and f < 6: me[n] = [o]; own[n] = e.peek8(W.OT + 120*n + 44)   # 斉射の弾は 1 発ごとの回る量（1〜64）を持つ
        elif n in me and me[n][-1] and o['h'] == 0x06021AF0: me[n].append(o)
        elif n in me and me[n][-1]: print('  %d 番 f=%d で消える（処理 %08X）、最後の相手 %08X' % (n, f, o['h'], me[n][-1]['tgt'])); me[n].append(None)
sc = W.R[str(k)][12]/16
for n, t in me.items():
    t = [o for o in t if o]; turn = own[n] if b[1] == 35 else b[45]; print('物 %d：%d f、出た向き %d、出た速さの語 %d、出た所 (%.1f, %.1f)' % (n, len(t), t[0]['ang'], t[0]['sp'], t[0]['x'], t[0]['y']))
    print('   1 f に回る量 %d、回った f %d／追う間の f %d' % (turn, sum(q['ang'] != p['ang'] for p, q in zip(t, t[1:])), sum(q['life'] < b[36] for q in t[1:])))
    for i in range(1, len(t)):
        p, o = t[i-1], t[i]; da = (o['ang'] - p['ang'] + 512) % 1024 - 512; v = math.hypot(o['x'] - p['x'], o['y'] - p['y'])
        ea = b[44] if o['life'] < b[40] else 0; ok = (o['sp'] - p['sp']) == ea and (o['life'] < b[36] or da == 0) and abs(da) in (0, turn)
        tot += 1; bad += not ok
        if i % 20 == 0 or (not ok and bad < 12) or o['tgt'] != p['tgt']:
            print('   i=%d 命%d 向き%d(%+d) 速さの語%d %.2f px/f 位置(%.0f,%.0f) 相手%08X %s' % (i, o['life'], o['ang'], da, o['sp'], v, o['x'], o['y'], o['tgt'], '' if ok else '×'))
print('向きと速さの語が決まりと合わない f：%d／%d（px/f は、位置が自機からの相対なので、自機が止まっている時だけ比べられる）' % (bad, tot))
