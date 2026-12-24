"""レイノス2：処理の番地が 4 つ以上並ぶ表（段の並び・くじの表）を、任務ごとの主記憶の写しから拾う。同じ番地が 2 度以上出る表は並びを名前（a・b…）で出す（検証 607 章）
 python3 l2ptrrows.py 写し… （写しは主記憶 1 MB。0x06000000 から）"""
import sys, struct
for p in sys.argv[1:]:
    d = open(p, 'rb').read(); n = len(d) // 4; W = struct.unpack('>%dI' % n, d[:n * 4]); i = 0x24000 // 4
    # 処理の始まりらしい番地：偶数で、始めの命令が 2FE6・4F22・D・E など。ここでは範囲だけで見て、命令の並びは目で分ける
    print('==', p)
    while i < n:
        j = i
        while j < n and 0x06024000 <= W[j] < 0x060B8000 and W[j] % 2 == 0: j += 1
        L = W[i:j]
        if j - i >= 5 and len(set(L)) < len(L) and len(set(L)) > 1:
            nm = {}; s = ''.join(nm.setdefault(v, chr(97 + len(nm) % 26)) for v in L); print('%08X' % (0x06000000 + i * 4), len(L), s[:80], ' '.join('%X' % v for v in list(nm)[:7]))
        i = max(j, i + 1)
