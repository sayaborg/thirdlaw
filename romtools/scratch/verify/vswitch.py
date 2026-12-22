# ヴァルケン：武器を X で切りかえた時、選んだ番号 $01F0 と、働いている番号 $1974 がいつそろうか、前の武器の飛んでいる弾（自機の弾の枠 $112A〜$1286）がいつ消えるかを、切りかえない場合と並べる（検証 373 章。持ちかえの終わりの処理は表 $83:8446：$82:94DC）
# 使い方：python3 romtools/scratch/verify/vswitch.py 状態
import sys; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); b = open('assets/original/romdata/states/%s.bin' % sys.argv[1], 'rb').read(); R = lambda: e.ram()[0x7E0000]; W = lambda a: (lambda r: int(r[a]) | int(r[a + 1]) << 8)(R())
def poke(a, v): [e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]
slots = lambda: ['%X:%04X' % (a, W(a)) for a in range(0x112A, 0x1286, 0x3A) if W(a)]
for wp in range(5):
    for sw in (0, 1):
        e.load(b); e.step([])
        for i in range(5): poke(0x66 + 2 * i, 1); poke(0x5C + 2 * i, 40)
        n = 0
        while W(0x1F0) != wp and n < 12: e.step(['X']); [e.step([]) for _ in range(20)]; n += 1
        for i in range(5): poke(0x5C + 2 * i, 40)
        for _ in range(40): e.step([])
        for f in range(90):
            e.step(['Y'] if f % 16 < 8 else [])
            if slots(): break
        a = slots(); e.step(['X'] if sw else []); gone = same = kind = None
        for f in range(200):
            q = slots(); kind = kind or (q and q[0].split(':')[1]) 
            if gone is None and not q: gone = f + 1
            if same is None and W(0x1974) == W(0x1F0): same = f + 1
            if gone and same: break
            e.step([])
        print(sys.argv[1], '武器', wp, '切りかえ' if sw else '何もしない', '→', W(0x1F0), '前の弾', a, '｜次の f の弾の処理', kind, '弾が無くなる f', gone, '働く番号がそろう f', same)
