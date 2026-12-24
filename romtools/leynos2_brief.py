#!/usr/bin/env python3
"""レイノス2 の任務の説明の画面の文（任務 1〜7）を、ディスクの絵 DIR04/BG/S1.TXT〜S7.TXT から読むための絵にする。原作の文は字の符号でなく、文の絵のまま入っている。
  python3 romtools/leynos2_brief.py 出力の絵   → 7 つを横に並べた絵。リポジトリの外に書く
読み取った文は assets/original/text/leynos2_brief.json（手で書いた物）。会話の文の表 leynos2_talk.json へは leynos2_faces.py が組「brief」として入れる。
ファイルの形：色の表 2048 バイト → 16×16 の絵（256 色。8×8 が 4 つ）→ 絵の番号 × 2 の並び（16 ビット）。1 段は 23 個で、文は段の途中から始まり、右の端で次の段へ続く。"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import struct, numpy as np
from PIL import Image
import leynos2_iso as I
W = 23
def pic(d):
    w = np.frombuffer(d, '>u2'); n = int(w[-600:].max()) // 2 + 1
    t = np.frombuffer(d, np.uint8, n * 256, 2048).reshape(-1, 2, 2, 8, 8).transpose(0, 1, 3, 2, 4).reshape(-1, 16, 16) > 0
    m = w[(2048 + n * 256) // 2:] // 2; m = np.pad(m, (0, -len(m) % W + W)); ink = t.any((1, 2))[m]
    col = np.array([ink[c::W].sum() for c in range(W)]); c = max(range(W), key=lambda c: col[c] - 9 * col[c - 1])   # 文の左の端：いちばん空いている列のすぐ右
    m = m[c:]; m = m[:len(m) // W * W].reshape(-1, W); a = t[m].transpose(0, 2, 1, 3).reshape(-1, W * 16); y = np.nonzero(a.any(1))[0]; return a[y[0]:y[-1] + 1]
if __name__ == '__main__':
    r = I.sec(16)[156:190]; L = lambda o: struct.unpack('<I', r[o:o + 4])[0]
    P = {p[-6:-4]: pic(I.read(l, s)) for p, l, s in I.walk(L(2), L(10)) if p.startswith('DIR04/BG/S') and p.endswith('.TXT')}
    o = Image.new('L', (len(P) * (W * 16 + 8), max(a.shape[0] for a in P.values())), 60)
    for k, n in enumerate(sorted(P)): o.paste(Image.fromarray(P[n].astype(np.uint8) * 255), (k * (W * 16 + 8), 0))
    o.save(sys.argv[1]); print(sorted(P), o.size)
