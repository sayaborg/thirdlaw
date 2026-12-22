# レイノス2 任務 7：時間切れを決める所を実機で見る（検証 320.5）。使い方：python3 romtools/scratch/verify/l2m7time.py 状態 f 数
# 台本の物（任務 7 は $0601F9E4）の番地の欄（＋20〜＋32）・終わりの印 $0602F9D0・会話 $06018A58 が変わった f と、その時の任務の時間（$002FFC4C、秒）を書く
import sys
sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import leynos2_weapon_fire as W
e = W.e; W.load(sys.argv[1]); T = 0x0601F9E4; q = None
r32 = lambda a: e.peek16(a) << 16 | e.peek16(a + 2)
for f in range(int(sys.argv[2])):
    e.step([]); s = tuple(['%08X' % r32(T + o) for o in (20, 24, 28, 32)] + [e.peek8(0x0602F9D0), e.peek8(0x06018A58)])
    if s != q: print('f%d %d 秒 数え %d' % (f, e.peekL16(0x002FFC4C), W.s16(e.peek16(T + 8))), *s, flush=True); q = s
