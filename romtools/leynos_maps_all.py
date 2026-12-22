# レイノス（MD）：全部の面の地図（地形の種類と、ますの番号）を ROM から取り出す。出力は assets/original/romdata/leynos/（原作のデータなので、ここだけ）。
# 見出しの形（解析 06）：語 4 つ（面の数、縦のます数、横の列数、持ち方）、［開始時の画面の位置 横・縦（面の途中で切り替わる地図には無い）］、処理の番地 3 つ、
#   列の表、列のデータ、ます（8 バイト）、地形の種類。列のデータ：「ますの番号×8」の語が並ぶ。`FE nn 語` は同じますを nn 個、`FF nn` は空きを nn 個（列の途中にも出る）。持ち方 1＝列ごと（下から上へ）、0＝行ごと（縦に長い面。左から右へ）。
import struct, json, sys, os
ROM = open(os.environ.get('LEYNOS_ROM', '/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md'), 'rb').read()
W = lambda a: struct.unpack('>H', ROM[a:a + 2])[0]; L = lambda a: struct.unpack('>I', ROM[a:a + 4])[0]
HDR = {'1': (0x1FE5A, 1), '2': (0x1FE8A, 1), '4a': (0x1FEBA, 1), '4b': (0x1FEE2, 0), '4c': (0x1FF06, 1), '5': (0x1FF3A, 1), '6a': (0x1FF62, 1), '6b': (0x1FF8A, 0), '6c': (0x1FFAE, 1),
       '7a': (0x1FFD6, 1), '7b': (0x1FFFE, 0), '8a': (0x20022, 1), '8b': (0x2004A, 0), '8c': (0x20076, 1)}
def stage_map(h, has_start):
    planes, rows, cols, mode = struct.unpack('>4H', ROM[h:h + 8]); p = h + 8; start = None
    if has_start: start = [W(p), W(p + 2)]; p += 4
    p += 12; tab, data, blocks, attrs = L(p), L(p + 4), L(p + 8), L(p + 12)
    grid = [[0] * cols for _ in range(rows)]; blk = [[0] * cols for _ in range(rows)]; bad = 0
    n, m = (cols, rows) if mode == 1 else (rows, cols)
    for i in range(n):
        a = data + W(tab + 2 * i); j = 0
        while j < m:
            if ROM[a] == 0xFF: j += ROM[a + 1] or m; a += 2; continue   # FF nn：空きを nn 個（列の途中にも出る。nn＝0 は残り全部と読む）
            if ROM[a] == 0xFE: n2, b = ROM[a + 1], W(a + 2) // 8; a += 4   # FE nn ます：同じますを nn 個
            else: n2, b = 1, W(a) // 8; a += 2
            for _ in range(n2):
                if j >= m: break
                r, c = (rows - 1 - j, i) if mode == 1 else (rows - 1 - i, j)   # どちらの持ち方も、記録は下の行から（$1A1E。検証 317.2）。〔訂正 試作 352〕前は持ち方 0 を上の行からと読み、4c の地図が上下逆だった
                blk[r][c] = b; grid[r][c] = ROM[attrs + b]; j += 1
        if j != m: bad += 1   # 数が合わない列
    return dict(planes=planes, rows=rows, cols=cols, mode=mode, start=start, attr=grid, block=blk, bad=bad, addr=dict(tab=tab, data=data, blocks=blocks, attrs=attrs))
if __name__ == '__main__':
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); out = os.path.join(root, 'assets/original/romdata/leynos')
    for k, (h, hs) in HDR.items():
        m = stage_map(h, hs); json.dump(m, open(os.path.join(out, 'stage%s_map.json' % k), 'w'))
        solid = sum(1 for r in m['attr'] for v in r if v & 0x7f); kinds = sorted({v for r in m['attr'] for v in r})
        print(k, 'ます %d×%d' % (m['cols'], m['rows']), 'px %d×%d' % (m['cols'] * 16, m['rows'] * 16), '持ち方', m['mode'], '開始', m['start'], '空きでないます', solid, '数が合わない列', m['bad'], '種類', ['%02X' % v for v in kinds][:24])
        if '-v' in sys.argv:
            for r in range(m['rows']): print(''.join('%X' % (v & 15) if v else '.' for v in m['attr'][r])[:200])
