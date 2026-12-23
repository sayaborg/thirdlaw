"""検証 504：ヴァルケンの「N f ごとに飾りを 1 つ置く」共通の処理 $84:9D33 を呼ぶ所を ROM 全体から数え、渡す行（$83 の表）を読む。
行：[時計の AND, 比べる値, 飾りの処理, 絵の表, 絵の置き方, 横のずれ, …]。間（f）は AND から出す。使い方：python3 vtrails.py"""
import sys, struct; sys.path[:0] = ['romtools']
import emu
r = open(emu.ROM['v'] if isinstance(emu.ROM, dict) else emu.ROM, 'rb').read(); r = r[512:] if len(r) % 0x8000 else r
W = lambda a, n: struct.unpack_from('<%dH' % n, r, 0x18000 + a - 0x8000)
i = -1; rows = {}
while (i := r.find(b'\x22\x33\x9d\x84', i + 1)) >= 0:
    at = '%02X:%04X' % (i // 0x8000 + 0x80, i % 0x8000 + 0x8000); k = r[i - 3:i]
    if k[0] == 0xA0: rows.setdefault(struct.unpack_from('<H', k, 1)[0], []).append(at)
    else: print('表の番地が動く所', at, k.hex())
for a in sorted(rows):
    v = W(a, 9); per = bin(v[0]).count('1'); pics = []
    if v[3] >= 0x8000:
        for q in W(v[3], 16):
            if q == 0 or len(pics) == 12: break
            pics.append('%03X/%d' % (q & 0x1FF, q >> 10 & 7))
    print('$83:%04X' % a, '間 %d f' % (1 << per), '処理 $82:%04X' % v[2], '絵の表 %04X' % v[3], '置き方 %04X' % v[4], '欄', ['%04X' % q for q in v[5:9]], '絵', pics, '呼ぶ所', rows[a])
