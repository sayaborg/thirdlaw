"""検証 652：レイノス2 の機体ごとに、歩き・ダッシュの出だし（最高速の半分・9 割に届く f、60 f で進む px）と、離したあとの滑りを測る（実）。
  python3 l2dashaccel.py [保存状態 …]　省略時は任務 1 の 8 機を測る。"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from saturn_emu import Sat
from rom_paths import SATURN_SAVE
e = Sat(); e.run(2); s = lambda a: (lambda v: v - 65536 if v > 32767 else v)(e.peek16(a)); X = lambda: ((e.peek16(0x060189FC) << 16) | e.peek16(0x060189FE)) / 16
for p in sys.argv[1:] or [SATURN_SAVE / f'l2_body{n}_b.st' for n in range(8)]:
    B = open(p, 'rb').read()
    for nm, k in (('歩き', ['RIGHT']), ('ダッシュ', ['RIGHT', 'R2']), ('最高速の 95 % で離す', None)):
        e.load(B); e.run(30)
        if k is None:
            f, v = 0, 0
            while f < 70 and (f < 5 or v < .95 * dash): e.step(['RIGHT', 'R2']); v = s(0x0601899C) / 256; f += 1
            x0 = X(); S = []
            for g in range(420): e.step([]); S.append(s(0x0601899C) / 256)
            z = next((i for i, q in enumerate(S) if q <= 0), 420); e.load(B); e.run(30)
            for g in range(f): e.step(['RIGHT', 'R2'])
            x0 = X()
            for g in range(z): e.step([])
            print(os.path.basename(p), nm, '助走', f, 'f 速さ %.2f' % v, '止まるまで', z, 'f 滑り %.0f px' % (X() - x0), '始めの減り %.3f px/f²' % (S[4] - S[5]), flush=True); continue
        x0 = X(); V = []; P = []; st = set()
        for f in range(90): e.step(k); V.append(abs(s(0x0601899C)) / 256); P.append(abs(X() - x0)); st.add(e.peek8(0x06018976))
        top = max(V); dash = top; x1 = X(); S = []
        for f in range(90): e.step([]); S.append(abs(s(0x0601899C)) / 256)
        t = lambda u: next(i + 1 for i, v in enumerate(V) if v >= u * top)
        print(os.path.basename(p), nm, '最高 %.2f px/f' % top, '半分', t(.5), 'f 9 割', t(.9), 'f 30 f で %.0f px 60 f で %.0f px' % (P[29], P[59]), '離して止まるまで', next((i + 1 for i, v in enumerate(S) if v == 0), None), 'f 滑り %.0f px' % abs(X() - x1), '状態', sorted(st), '向き', e.peek8(0x06018968), flush=True)
