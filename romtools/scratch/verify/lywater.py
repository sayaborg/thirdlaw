# レイノス：弾が水に入って消える高さと、水しぶきの出る高さ（検証 493 章。試作 536 の照らし）。使い方：python3 lywater.py 状態 [処理 6ECA] [縦の速さ px/f 4] [カメラの横,縦]
# 敵の弾の枠 $AE78 に処理を書き、画面の横 8 か所の上から真下へ落とす。弾の枠が空く直前の高さと、出た水しぶき（$7950 の絵 $843F か $8447）の高さを、地図の px（画面＋$F098）で出す
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, s16, D
st = sys.argv[1]; h = int(sys.argv[2], 16) if len(sys.argv) > 2 else 0x6ECA; vy = float(sys.argv[3]) if len(sys.argv) > 3 else 4; cam = [int(v) for v in sys.argv[4].split(',')] if len(sys.argv) > 4 else None   # cam：毎 f $F096・$F098 に書いて、画面を水の上に留める
sw = lambda m, a: s16(w16(m, a)); e = emu(); S = open(st if '/' in st else D + st + '.bin', 'rb').read(); put = lambda a, v: e.data.memory.assign(0xFF0000 + a, '>u2', v & 65535); byte = lambda a, v: e.data.memory.assign(0xFF0000 + a, '|u1', v & 255)

def step():
    if cam: put(0xF096, cam[0]); put(0xF098, cam[1])
    e.step([])
e.load(S); step(); step(); m = mem(e); print(st, 'カメラ', sw(m, 0xF096), sw(m, 0xF098), '$B778', sw(m, 0xB778), '自機', sw(m, 0xB03C), sw(m, 0xB038))
for x in range(20, 320, 40):
    e.load(S); step(); step(); a = 0xAE78; L = []; sp = []
    for o in range(0, 0x2C, 2): put(a + o, 0)
    put(a, h); put(a + 2, 0x27); put(a + 8, 20); put(a + 0xC, x); byte(a + 0x13, 1); put(a + 0x18, int(vy * 256)); put(a + 0x22, 2)
    for f in range(90):
        m = mem(e); byte(0xB044, 100); cy = sw(m, 0xF098)
        if w16(m, a) == h: L.append(sw(m, a + 8) + cy)
        for s in range(0xA950, 0xB030, 0x2C):
            if w16(m, s + 4) in (0x843F, 0x8447) and w16(m, s) in (0x7950, 0x7A10) and not sp: sp = [f, '%04X' % w16(m, s + 4), sw(m, s + 8) + cy, sw(m, s + 0xC)]
        step()
    print(' 横', x, '（地図', x + sw(m, 0xF096), '）弾の高さ', L[:2], '…', L[-3:], '水しぶき', sp)
