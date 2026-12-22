"""検証 296：誘導弾（MSL.45-A ほか）と MSL.100-S の斉射を、誘導弾の枠（1 番、X）と、選んである枠（2 番、B）で比べる。
枠の残り・待ちの数（枠 +63）・頼みの印（$0602F19C+12）・空いている物体（33〜80 番）を毎 f 読む。
  python3 romtools/scratch/verify/l2salvo.py [武器の番号=59] [フレーム=420]"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import leynos2_weapon_fire as W
e = W.e; k = int(sys.argv[1]) if len(sys.argv) > 1 else 59; N = int(sys.argv[2]) if len(sys.argv) > 2 else 420
def free(): return sum(1 for n in range(33, 81) if not (e.peek16(W.OT + 120*n + 4) | e.peek16(W.OT + 120*n + 6)))
MODES = (('押さない', lambda f: 0), ('押し続け', lambda f: 1), ('4 f おきに 2 f', lambda f: f % 4 < 2), ('1 回だけ（2 f）', lambda f: f < 2))
for s, btn in ((1, 'X'), (2, 'B')):
    for name, mode in MODES:
        W.load('l2_m1_play.st'); e.run(2); W.setslot(s, k); e.run(10)
        p = None; out = []
        for f in range(N):
            a = W.slot(s)[4]; e.step([btn] if mode(f) else [])
            b = W.slot(s)[4]; w = e.peek8(W.SLOT + 64*s + 63)
            if a != b: out.append('f=%d 残り%d 待ち%d 空き%d' % (f, b, w, free()))
        print('枠 %d（%s）%s：%d 回' % (s, btn, name, len(out)), '／'.join(out[:14]))
