# ヴァルケン：場面ごとの画面の限り（左 $19C8・右 $19CA・上 $19C4・下 $19C6）と、見えてよい範囲（右＋256・下＋224）を、全部の状態から集める（検証 463 章）。使い方：python3 vlimall.py
import sys, glob, os, collections; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); R = collections.defaultdict(lambda: collections.defaultdict(list)); S = lambda v: v - 65536 if v & 32768 else v
for p in sorted(glob.glob('assets/original/romdata/states/st_*.bin')):
    try: (e.load if hasattr(e, 'load') else e.em.set_state)(open(p, 'rb').read())
    except Exception: continue
    for f in range(3): e.step([])
    r = bytes(e.ram()[0x7E0000]); W = lambda a: S(r[a] | r[a + 1] << 8); R[W(0x19D0)][(W(0x19C8), W(0x19CA), W(0x19C4), W(0x19C6))].append(os.path.basename(p)[3:-4])
for sc in sorted(R):
    for k, v in sorted(R[sc].items(), key=lambda q: -len(q[1])): print('場面', sc, '見える範囲 横 %d〜%d 縦 %d〜%d' % (k[0], k[1] + 256, k[2], k[3] + 224), len(v), ' '.join(v[:3]))
