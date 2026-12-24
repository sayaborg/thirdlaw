"""検証 578：レイノス2 の大きいボスが終わる時に出る白い光（物 $06034E48 → $06034E78）を実機で見る。光の物が出た f を 0 に、段（＋14 の下 5 ビット）と画面の明るさを出し、画面を /tmp/l2w_*.png に写す（外へ出さない）。
 python3 l2whiteout.py 状態 物の番号 [最大 f] [書く値を入れる欄 16 進（ふつう 1C）]"""
import sys, os, gzip; sys.path[:0] = ['romtools', 'tools']
from saturn_emu import Sat
import numpy as np
from PIL import Image
st, no = sys.argv[1], int(sys.argv[2]); N = int(sys.argv[3]) if len(sys.argv) > 3 else 1200
e = Sat(); e.run(2); L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2); C = [0]
def W16(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
p = '/home/claude/rom/saturn_save/%s.st' % st; e.load(open(p, 'rb').read()); e.run(1)
def run(): C[0] += 1; W16(0x060189A8, 700); e.step(['A'] if C[0] % 40 < 3 else [])
A = [0x06018824 + 120 * n for n in range(330)]; t = A[no]
for _ in range(60): run()
print(st, '%X' % L(t + 4), e.peek16(t + 0x1C)); W16(t + 0x1C, 0); t0 = None; I = []; last = None; base = None; fin = 0
for f in range(1, N):
    run(); q = [a for a in A if L(a + 4) == 0x06034E78]
    if q and t0 is None: t0 = f; print('光が出た f', f, '物', A.index(q[0]))
    if t0 is None: base = np.asarray(e.img().convert('L')).mean(); continue
    k = f - t0; s = e.peek16(q[0] + 0x36) & 31 if q else None; v = [L(q[0] + 0x10) , L(q[0] + 0x14)] if q else None
    if k in (0, 1, 2, 4, 8, 16, 32, 64, 96, 128, 192, 256, 320, 400, 512) or (not q and not fin): print('  光から %d f' % k, '値', ['%08X' % x for x in v] if v else '消えた', '明るさ %.0f（前 %.0f）' % (np.asarray(e.img().convert('L')).mean(), base))
    if k in (0, 2, 8, 32, 64, 128, 192, 256): I.append(e.img().convert('RGB').copy())
    if not q: fin += 1
    if fin > 20: break
c = Image.new('RGB', (1600, 142))
for i, m in enumerate(I): c.paste(m.resize((198, 140)), (i * 200, 0))
c.save('/tmp/l2w_%s.png' % st)
