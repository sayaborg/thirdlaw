# レイノス（MD）：面の途中で地図を書きかえる仕掛け（$9A6。表 $88E、1 つ 10 バイト：面の印、列の数、最初の列、新しい列の番地の表、…）のうち、
# 「入口が開く」2 つ（4b：表の 2 番、6b：表の 6 番）について、書きかえ後の地形の種類を取り出す。解析 18。
# 出力は assets/original/romdata/leynos/map_open.json（原作のデータなので、ここだけ）：{ 場面: [[行, 列, 新しい地形の種類], …] }
import struct, json, os, leynos_maps_all as M
ROM = M.ROM; W = M.W
def new_cols(nm, entry):
    e = 0x88E + 10 * entry; n, c0, ptr = ROM[e + 1], W(e + 2), M.L(e + 4)
    h, hs = M.HDR[nm]; planes, rows, cols, mode = struct.unpack('>4H', ROM[h:h + 8]); p = h + 8 + (4 if hs else 0) + 12
    data, attrs = M.L(p + 4), M.L(p + 12); mp = M.stage_map(h, hs); old = mp['attr']; oldb = mp['block']; out = []; blk = []
    assert mode == 1
    for i in range(n):
        a = data + W(ptr + 2 * i); j = 0; g = [0] * rows; bl = [0] * rows
        while j < rows:
            if ROM[a] == 0xFF: j += ROM[a + 1] or rows; a += 2; continue
            if ROM[a] == 0xFE: n2, b = ROM[a + 1], W(a + 2) // 8; a += 4
            else: n2, b = 1, W(a) // 8; a += 2
            for _ in range(n2):
                if j >= rows: break
                g[rows - 1 - j] = ROM[attrs + b]; bl[rows - 1 - j] = b; j += 1
        out += [[r, c0 + i, g[r]] for r in range(rows) if g[r] != old[r][c0 + i]]
        blk += [[r, c0 + i, bl[r]] for r in range(rows) if bl[r] != oldb[r][c0 + i]]
    return out, blk
def draw_patch(nm, blk, state, e, out):
    """書きかわるますだけの絵（開いた入口）。タイルは状態ファイルの VRAM、色は RAM から（leynos_bg_all.py と同じ描き方）。戻り値は { at：絵の左上の地図上の位置, cells：書きかわる所の四角 [左, 上, 右, 下]（地図の px。縦に続くますは 1 つに）}。
    空きのますと色 0 の点は透明（原作でも奥の景色が見える。画面は cells の所だけ元の絵を描かずに、この絵を描く）。〔訂正 試作 442〕前は黒で塗っていた"""
    import numpy as np; from PIL import Image; from mdgfx import parse, tile; import leynos_bg_all as BG
    h, hs = M.HDR[nm]; B = M.stage_map(h, hs)['addr']['blocks']; P = parse(state); e.load(state); e.run(1); pal = np.array(BG.ram_pal(e), np.uint8)
    r0, r1 = min(q[0] for q in blk), max(q[0] for q in blk); c0, c1 = min(q[1] for q in blk), max(q[1] for q in blk)
    img = np.zeros(((r1 - r0 + 1) * 16, (c1 - c0 + 1) * 16, 4), np.uint8)
    for r, c, b in blk:
        if not b: continue
        for k in range(4):
            w = W(B + b * 8 + k * 2); t = tile(P, w & 0x7ff, True)
            if w & 0x800: t = t[:, ::-1]
            if w & 0x1000: t = t[::-1]
            p = (w >> 13) & 3; y = (r - r0) * 16 + (k // 2) * 8; x = (c - c0) * 16 + (k % 2) * 8; m = t > 0; px = img[y:y + 8, x:x + 8]; px[m, :3] = pal[p * 16 + t[m]]; px[m, 3] = 255
    cells = []
    for r, c in sorted(((q[0], q[1]) for q in blk), key=lambda q: (q[1], q[0])):
        if cells and cells[-1][0] == c * 16 and cells[-1][3] == r * 16: cells[-1][3] += 16
        else: cells.append([c * 16, r * 16, c * 16 + 16, r * 16 + 16])
    Image.fromarray(img).save(out); return {'at': [c0 * 16, r0 * 16], 'cells': cells}
if __name__ == '__main__':
    from emu import Emu
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); e = Emu('l'); res = {}; pos = {}
    for nm, entry in (('4b', 2), ('6b', 6)):
        at, blk = new_cols(nm, entry); res[nm] = at
        st = open(os.path.join(root, 'assets/original/romdata/states/leynos/st_scene%s.bin' % nm), 'rb').read()
        pos[nm] = draw_patch(nm, blk, st, e, os.path.join(root, 'assets/original/bg/leynos_s%s_open.png' % nm))
        print(nm, '変わるます（地形）', len(at), '（絵）', len(blk), '絵の左上', pos[nm]['at'])
    # 6a の終わりの壁（番人 $669C が倒れたあと、$6796 が 8 f に 1 列ずつ 27 番 → 12 番を書く。検証 406.1）：列 176〜191。当たりが変わるのは 187〜189 列（14〜16 番）
    # 7a の壁の栓（破片を出す物 $68DC が壊れると 1 列ずつ書きかわる。表の 7・8・9 番。解析 22）：絵と当たり
    for nm, f, ks in (('6a', 'st_auto6_EADA.bin', range(12, 28)), ('7a', 'st_auto7_EAFE.bin', (7, 8, 9))):
        st = open(os.path.join(root, 'assets/original/romdata/states/leynos', f), 'rb').read()
        for k in ks:
            at, blk = new_cols(nm, k); key = '%s_%d' % (nm, k); res[key] = at   # 当たりも書きかえる（試作 202。4b・6b と同じ形）
            pos[key] = draw_patch(nm, blk, st, e, os.path.join(root, 'assets/original/bg/leynos_s%s_open.png' % key)); print(key, '変わるます', len(at), '絵の左上', pos[key]['at'])
    res['pic'] = pos
    json.dump(res, open(os.path.join(root, 'assets/original/romdata/leynos/map_open.json'), 'w'))
