# レイノス（MD）：面の途中で地図を書きかえる仕掛け（$9A6。表 $88E、1 つ 10 バイト：面の印、列の数、最初の列、新しい列の番地の表、…）のうち、
# 「入口が開く」2 つ（4b：表の 2 番、6b：表の 6 番）について、書きかえ後の地形の種類を取り出す。解析 18。
# 出力は assets/original/romdata/leynos/map_open.json（原作のデータなので、ここだけ）：{ 場面: [[行, 列, 新しい地形の種類], …] }
import struct, json, os, leynos_maps_all as M
ROM = M.ROM; W = M.W
def new_cols(nm, entry):
    e = 0x88E + 10 * entry; n, c0, ptr = ROM[e + 1], W(e + 2), M.L(e + 4)
    h, hs = M.HDR[nm]; planes, rows, cols, mode = struct.unpack('>4H', ROM[h:h + 8]); p = h + 8 + (4 if hs else 0) + 12
    data, attrs = M.L(p + 4), M.L(p + 12); old = M.stage_map(h, hs)['attr']; out = []
    assert mode == 1
    for i in range(n):
        a = data + W(ptr + 2 * i); j = 0; g = [0] * rows
        while j < rows:
            if ROM[a] == 0xFF: j += ROM[a + 1] or rows; a += 2; continue
            if ROM[a] == 0xFE: n2, b = ROM[a + 1], W(a + 2) // 8; a += 4
            else: n2, b = 1, W(a) // 8; a += 2
            for _ in range(n2):
                if j >= rows: break
                g[rows - 1 - j] = ROM[attrs + b]; j += 1
        out += [[r, c0 + i, g[r]] for r in range(rows) if g[r] != old[r][c0 + i]]
    return out
if __name__ == '__main__':
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    res = {'4b': new_cols('4b', 2), '6b': new_cols('6b', 6)}
    json.dump(res, open(os.path.join(root, 'assets/original/romdata/leynos/map_open.json'), 'w'))
    for k, v in res.items(): print(k, '変わるます', len(v), '列', sorted({q[1] for q in v}), '行', sorted({q[0] for q in v}))
