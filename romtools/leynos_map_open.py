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
    """書きかわるますだけの絵（開いた入口）。タイルは状態ファイルの VRAM、色は RAM から（leynos_bg_all.py と同じ描き方）。戻り値は絵の左上の地図上の位置"""
    import numpy as np; from PIL import Image; from mdgfx import parse, tile; import leynos_bg_all as BG
    h, hs = M.HDR[nm]; B = M.stage_map(h, hs)['addr']['blocks']; P = parse(state); e.load(state); e.run(1); pal = np.array(BG.ram_pal(e), np.uint8)
    r0, r1 = min(q[0] for q in blk), max(q[0] for q in blk); c0, c1 = min(q[1] for q in blk), max(q[1] for q in blk)
    img = np.zeros(((r1 - r0 + 1) * 16, (c1 - c0 + 1) * 16, 4), np.uint8)
    for r, c, b in blk:
        img[(r - r0) * 16:(r - r0 + 1) * 16, (c - c0) * 16:(c - c0 + 1) * 16, 3] = 255   # 書きかわるますは、まず黒で塗る（元の絵を隠す。空きになるますは黒のまま）
        if not b: continue
        for k in range(4):
            w = W(B + b * 8 + k * 2); t = tile(P, w & 0x7ff, True)
            if w & 0x800: t = t[:, ::-1]
            if w & 0x1000: t = t[::-1]
            p = (w >> 13) & 3; y = (r - r0) * 16 + (k // 2) * 8; x = (c - c0) * 16 + (k % 2) * 8; m = t > 0; px = img[y:y + 8, x:x + 8]; px[m, :3] = pal[p * 16 + t[m]]
    Image.fromarray(img).save(out); return [c0 * 16, r0 * 16]
if __name__ == '__main__':
    from emu import Emu
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); e = Emu('l'); res = {}; pos = {}
    for nm, entry in (('4b', 2), ('6b', 6)):
        at, blk = new_cols(nm, entry); res[nm] = at
        st = open(os.path.join(root, 'assets/original/romdata/states/leynos/st_scene%s.bin' % nm), 'rb').read()
        pos[nm] = draw_patch(nm, blk, st, e, os.path.join(root, 'assets/original/bg/leynos_s%s_open.png' % nm))
        print(nm, '変わるます（地形）', len(at), '（絵）', len(blk), '絵の左上', pos[nm])
    # 7a の壁の栓（破片を出す物 $68DC が壊れると 1 列ずつ書きかわる。表の 7・8・9 番。解析 22）：絵と当たり
    st7 = open(os.path.join(root, 'assets/original/romdata/states/leynos/st_auto7_EAFE.bin'), 'rb').read()
    for k in (7, 8, 9):
        at, blk = new_cols('7a', k); key = '7a_%d' % k; res[key] = at   # 当たりも書きかえる（試作 202。4b・6b と同じ形）
        pos[key] = draw_patch('7a', blk, st7, e, os.path.join(root, 'assets/original/bg/leynos_s%s_open.png' % key)); print(key, '変わるます', len(at), '絵の左上', pos[key])
    res['pic'] = pos
    json.dump(res, open(os.path.join(root, 'assets/original/romdata/leynos/map_open.json'), 'w'))
