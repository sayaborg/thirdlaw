"""検証 72：読みこみの頼み（$0602F9CA の c）ごとに、区域の頭 $002DC000・置き場の表・地形の地図が変わるかを見る（実）。
  python3 l2_req_watch.py 状態 f [--right|--left] [--kill]
頼みの手順が始まった拍（$0602F9CB が 0 → 始まりの番号）と終わった拍（→ 0）で、頭・表（$002DC000〜+0x2000 の写しの要約）・地図 3 枚目（leynos2_col.layer）・−4 の数を比べる。"""
import sys, os, hashlib
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
import leynos2_weapon_fire as W
from leynos2_col import layer
e = W.e
START = {1: 1, 6: 2, 11: 3, 16: 4, 26: 5, 36: 6, 47: 7, 58: 8, 9: 9}
def W16(a, v): e.poke8(a, (v >> 8) & 255); e.poke8(a + 1, v & 255)
def L32(a): return (e.peek16(a) << 16) | e.peek16(a + 2)
def mem(): m = bytearray(e.ram()); m[0::2], m[1::2] = m[1::2], m[0::2]; return bytes(m)
def snap():
    r = mem(); w, h, b = layer(r); hd = r[0xDC000:0xDC008].hex(); tb = r[0xDC000:0xDE000]
    return dict(head=hd, tab=hashlib.md5(tb).hexdigest()[:8], m4=sum(1 for i in range(0xDC008, 0xDE000, 16) if tb[i - 0xDC000] == 0xFC), map='%dx%d:%s' % (w, h, hashlib.md5(b).hexdigest()[:8]), val='%04X' % L32(0x0602F964))
a = [x for x in sys.argv[1:] if not x.startswith('--')]; KILL = '--kill' in sys.argv; DIR = 'LEFT' if '--left' in sys.argv else 'RIGHT' if '--right' in sys.argv else None
W.load(a[0]); e.run(1); W.setslot(2, 27)
prev = e.peek8(0x0602F9CB); before = snap(); c = None
print(os.path.basename(a[0]), '始め', before, flush=True)
for f in range(int(a[1])):
    W16(0x060189A8, 700)
    if KILL:
        for n in range(81, 113): W16(0x06018824 + 120 * n + 4, 0); W16(0x06018824 + 120 * n + 6, 0)
    k = e.peek8(0x0602F9CB)
    if prev == 0 and k != 0: c = START.get(k - 1, '?%d' % k); before = snap(); before['f'] = f; before['cx'] = L32(0x0602F954) / 16 - 1024
    if prev != 0 and k == 0 and c is not None:
        after = snap(); print('頼み c', c, '値', after['val'], 'f', before['f'], '→', f, 'cx', before['cx'], {x: (before[x], after[x]) for x in ('head', 'tab', 'm4', 'map') if before[x] != after[x]} or '変化なし', flush=True); c = None
    prev = k
    e.step(([DIR] if DIR else []) + (['B'] if f % 2 == 0 else []) + (['C'] if e.peek8(0x06018A58) and f % 20 == 0 else []))
