"""ガンハザードの自機がやられてから消えるまで：耐久を 1 にして撃たれ、音の頼み（口の枠 $1EB4 から 2 バイトずつ）を書く。v を付けると、新しく出た爆発も書く：ghdown.py 状態 絵の出力先 [v]（先に ghosten.py）"""
import sys
from PIL import Image
from ghplay import SUIT, Play, two, u
long = lambda w, a: int.from_bytes(bytes(w[a:a + 4]), 'little', signed=True) / 65536
p = Play(sys.argv[1], 'ghdown'); p.save = lambda *a: None; down, last, old, ims, code = None, [0] * 4, {}, [], None
while p.f < 3000 and (down is None or p.f - down < 420):
    w, f = p.w(), p.f; hp = two(w, SUIT + 0x24)
    if down is None: p.put(SUIT + 0x24, min(hp, 1)); down = f if hp <= 0 else None
    if down is not None:
        t = f - down
        if u(w, SUIT) != code: code = u(w, SUIT); print(t, '自機の係 %04X' % code, '定義 %04X' % u(w, SUIT + 0x30), flush=True)
        for s in range(4):
            q = w[0x1EB4 + 2 * s] & 0x20 and w[0x1EB5 + 2 * s]
            if q and q != last[s]: print(t, '口', s, '音 %02X' % q, flush=True)
            last[s] = q
        for a in range(0x2C0, 0x740, 0x30):   # 飾りの枠（$30 おきに 24。＋00 係、＋0C・＋10 速さ、＋16・＋1A 所、＋1C 残り、＋2A 絵の並び）
            k = u(w, a); new = k and not old.get(a); old[a] = k
            if new and 'v' in sys.argv: print(t, '飾り %04X 係 %04X 所 %d %d 速さ %.2f %.2f 残り %d 絵 %04X' % (a, k, two(w, a + 0x16) - two(w, SUIT + 0x16), two(w, a + 0x1A) - two(w, SUIT + 0x1A), long(w, a + 0xC), long(w, a + 0x10), u(w, a + 0x1C), u(w, a + 0x2A)), flush=True)
        if t % 12 == 0 and len(ims) < 32: ims.append(p.e.img().convert('RGB').resize((128, 112)))
    p.step([])
O = Image.new('RGB', (128 * 8, 112 * 4))
for i, m in enumerate(ims): O.paste(m, (i % 8 * 128, i // 8 * 112))
O.save(sys.argv[2])
