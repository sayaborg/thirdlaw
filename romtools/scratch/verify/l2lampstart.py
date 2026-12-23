# レイノス2：色の番号（CRAM）が決まった拍子で替わり始める f を、任務の始めの状態から数える（検証 493 章。実装スレッドの問い）。使い方：python3 l2lampstart.py 任務 [f 2400]
# 色ごとに、色の表が入った f（値が 0 でなくなった f か、まとめて替わった f）・拍子の始まり・始めの 1 周りの間。同じ時に任務の時計（画面の MISSION TIME の元。毎 f 進む語）を探して並べる
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import numpy as np
from saturn_emu import Sat
m = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 2400; e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_begin_m%s.st' % m, 'rb').read()); S = []
for f in range(N):
    e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step([]); s = e.save(); i = s.find(b'\x04CRAM') + 9; S.append(np.frombuffer(s[i:i + 0x1000], '<u2').copy())
S = np.array(S); D = S[1:] != S[:-1]; many = [int(f) + 1 for f in np.flatnonzero(D.sum(1) >= 24)]; print('任務', m, '色がまとめて（24 個以上）替わった f', many[:12], '…', many[-6:])
for c in np.flatnonzero(D.sum(0) >= 6):
    at = (np.flatnonzero(D[:, c]) + 1).tolist(); g = np.diff(at).tolist(); at2 = [f for f in at if f not in many]
    if len(at2) < 6 or max(np.bincount(g)) < 3: continue
    print('色 %X' % c, '替わる f', at2[:8], '間', np.diff(at2)[:20].tolist(), '4 で割った余り', sorted({f % 4 for f in at2}), '8 で', sorted({f % 8 for f in at2}))
