"""検証 649：レイノス2 任務 1 で、難しさ $002FFC00 を続けて書き、点 $002FFC4A が 7000 増える（会話 5 が出る）f を見る（実）。
  python3 -W ignore l2gl5talk.py 難しさ [f 5200] [途中で 1 f だけ難しさを 4 に落とす f]   状態 l2_begin_m1。画面は /tmp に残す"""
import sys, os, ctypes as C
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from saturn_emu import Sat
G = int(sys.argv[1]); N = int(sys.argv[2]) if len(sys.argv) > 2 else 5200; DR = int(sys.argv[3]) if len(sys.argv) > 3 else -1
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_begin_m1.st', 'rb').read()); e.run(1)
L = lambda a, v: C.memmove(e.L.retro_get_memory_data(2) + ((a - 0x200000) ^ 1), bytes([v]), 1)
last = None; g0 = e.peekL8(0x2FFC00); print('始めの難しさ', g0, '点', e.peekL16(0x2FFC4A)); shot = 0
for f in range(N):
    L(0x2FFC00, 4 if f == DR else G); e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.run(1)
    v = (e.peekL16(0x2FFC4A), e.peekL8(0x2FFC03))
    if v[0] != (last or v)[0]: print('難しさ', G, 'f', f, '点', last[0], '→', v[0], '難しさの値', e.peekL8(0x2FFC00)); shot = f + 90
    last = v
    if shot and f == shot: e.img().save('/tmp/eq/talk5_%d.png' % G)
print('難しさ', G, '終わり', N, 'f 点', last[0])
