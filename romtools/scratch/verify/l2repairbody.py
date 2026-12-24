"""検証 651：レイノス2 の自機の耐久の自然な戻りを、機体ごとに測る（実）。l2equip.py が残した状態（機体ごと）で、耐久を割合で書きかえて何も押さずに待つ。
  python3 -W ignore l2repairbody.py f 状態の道 …　戻りの番号 $06025535 と、表から計算した値も並べる"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from saturn_emu import Sat
e = Sat(); e.run(2); N = int(sys.argv[1])
for p in sys.argv[2:]:
    e.load(open(p, 'rb').read()); e.run(400, []); k = e.peek8(0x06025535); o = []
    M = e.peek16(0x060189A8)
    for q8 in (0.2, 1.5, 3.5, 5.5):
        h = int(M * q8 / 8)
        for a in (0x060189A8,): e.poke8(a, h >> 8); e.poke8(a + 1, h & 255)
        e.run(2); h0 = e.peek16(0x060189A8); e.run(N); got = e.peek16(0x060189A8) - h0
        x, c = float(h0), 0
        for _ in range(N): x += e.peek8(0x06025537 + k - 2 * min(7, int(x * 8 // M))) / 256
        o.append(f'{h0}→＋{got}（計算 ＋{x - h0:.0f}）')
    print(os.path.basename(p), '満タン', M, '番号', k, f'{N} f で', '  '.join(o), flush=True)
