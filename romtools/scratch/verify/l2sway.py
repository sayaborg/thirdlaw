"""検証 540：レイノス2 任務 3 の試合の相手（物 112）と、立っている自機の横の差（実）。python3 l2sway.py 状態 f数 [物の番号]
  自機の耐久 700 を毎 f 書く。一度 64 px 以内へ来たあとの、差（相手−自機。px）の分かれと、画面（自機のまわり ±160）の外の割合"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
OT = 0x06018824; e = Sat(); e.run(2); L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2); s = lambda v: v - 65536 if v & 0x8000 else v
e.load(open('/home/claude/rom/saturn_save/' + sys.argv[1], 'rb').read()); e.run(1)
while e.peek16(0x06018A58) & 0x200:
    for _ in range(10): e.step(['START'])
    for _ in range(10): e.step([])
b = OT + 120 * int(sys.argv[3] if len(sys.argv) > 3 else 112); M = OT + 360; D = []; on = 0; hp0 = e.peek16(b + 0x1C); P = []; z = 0; old = None
for f in range(int(sys.argv[2])):
    e.poke8(M + 0x1C, 2); e.poke8(M + 0x1D, 188); e.step(['A'] if (z > 60 or f < 400) and f % 40 < 2 else ['B'] if z > 60 and 20 <= f % 40 < 22 else [])
    if not L(b): break
    k = (e.peek16(b + 0x20), e.peek16(b + 0x22), L(b + 40), L(b)); z = z + 1 if k == old else 0; old = k   # 会話で止まっている間（60 f 動かない）は、ボタンで送り、数えない
    if z > 60: continue
    d = (s(e.peek16(b + 0x20)) - s(e.peek16(M + 0x20))) / 16; on = on or abs(d) < 64
    if on: D.append(d); P.append(s(e.peek16(M + 0x20)) / 16)
T = D[::150]; D.sort(); q = lambda p: int(D[min(len(D) - 1, int(p * len(D)))])
print(sys.argv[1], '処理 %08X' % L(b + 4), '耐久', hp0, 'f', len(D), D and ('横の差 5%%  %d 50%% %d 95%% %d 端 %d %d' % (q(.05), q(.5), q(.95), D[0], D[-1])), '±160 の外 %d%%' % (100 * sum(abs(x) > 160 for x in D) / max(1, len(D))), '自機', P and (min(P), max(P)), [int(x) for x in T])
