"""レイノス2：サターンの状態ファイルから、背景（VDP2 の NBG0。地形の面）を描く。
レイノス2 の設定（どの任務でも同じ）：NBG0 は 256 色・1 ます 16 px（8 px の絵 4 つ）・名前は 1 語・面 4 枚（512 px ずつ、合わせて 1024×1024 px の窓）。
窓は地図の一部で、自機の動きに合わせて中身が書きかえられる。全体の絵は、窓を何回も取ってつなぐ。
使い方: python3 romtools/leynos2_vdp2.py 状態.st 出力.png"""
import struct, sys, numpy as np
from PIL import Image
from leynos2_vdp1 import parse, rgb
def regs(b): i = b.find(b'\x07RawRegs'); L = struct.unpack('<I', b[i + 8:i + 12])[0]; return np.frombuffer(b[i + 12:i + 12 + L], '<u2')
def layer(b, which='nbg0'):
    """which：'nbg0'（遠くの景色。面 4 枚＝1024×1024）か 'rbg0'（拡大・回転のかかる面。レイノス2 では地形。面 16 枚＝2048×2048）"""
    v1, v2, cram = parse(b); r = regs(b); g = lambda a: int(r[a // 2]); by = v2.byteswap().tobytes()
    if which == 'nbg0': pncn = g(0x30); mpof = g(0x3C) & 7; planes = [g(0x40) & 0x3F, g(0x40) >> 8 & 0x3F, g(0x42) & 0x3F, g(0x42) >> 8 & 0x3F]; gw = 2
    else: pncn = g(0x38); mpof = g(0x3E) & 7; planes = [(g(0x50 + (i // 2) * 2) >> (8 * (i % 2))) & 0x3F for i in range(16)]; gw = 4
    scn = pncn & 0x1F; pal = np.array([(*rgb(int(c)), 255) for c in cram], np.uint8); out = np.zeros((512 * len(planes) // gw, 512 * gw, 4), np.uint8); cache = {}
    def cell(cn, po, hf, vf):
        k = (cn, po, hf, vf)
        if k not in cache:
            t = np.zeros((16, 16), np.uint8)
            for i in range(4): a = (cn * 0x20 + i * 64) & 0x7FFFF; d = np.frombuffer(by[a:a + 64], np.uint8).reshape(8, 8); t[(i // 2) * 8:(i // 2) * 8 + 8, (i % 2) * 8:(i % 2) * 8 + 8] = d
            if hf: t = t[:, ::-1]
            if vf: t = t[::-1]
            im = pal[(po + t.astype(int)) & 0x7FF].copy(); im[t == 0] = 0; cache[k] = im
        return cache[k]
    for pi, pn in enumerate(planes):
        base = (((mpof << 6) | pn) * 0x800) & 0x7FFFF; px, py = (pi % gw) * 512, (pi // gw) * 512
        for cy in range(32):
            for cx in range(32):
                w = struct.unpack('>H', by[base + (cy * 32 + cx) * 2:base + (cy * 32 + cx) * 2 + 2])[0]
                big = bool(pncn & 0x4000); cn = (((w & 0xFFF) << 2) | (scn & 3) | ((scn & 0x10) << 10)) if big else (((w & 0x3FF) << 2) | (scn & 3) | ((scn & 0x1C) << 10)); po = ((w >> 12) & 7) << 8
                out[py + cy * 16:py + cy * 16 + 16, px + cx * 16:px + cx * 16 + 16] = cell(cn, po, 0 if big else (w >> 10) & 1, 0 if big else (w >> 11) & 1)
    return Image.fromarray(out), dict(pncn='%04X' % pncn, mpof=mpof, planes=planes, scroll=(g(0x70) & 0x7FF, g(0x74) & 0x7FF))
if __name__ == '__main__':
    im, info = layer(open(sys.argv[1], 'rb').read(), sys.argv[3] if len(sys.argv) > 3 else 'nbg0'); bg = Image.new('RGB', im.size, (30, 20, 50)); bg.paste(im, (0, 0), im); bg.save(sys.argv[2]); print(info)

def fullmap(b, k=0, pncn_reg=0x38, front=False, index=False):
    """index：絵の代わりに、点ごとの色の番号（透明は 0）の配列を返す。front：絵の代わりに、物より手前に出る点だけ 1 の配列を返す（色の番号の下 4 ビット n が、SFCODE の組 A のビット n÷2 に入る点。検証 411.4）。
    任務の地図の全体を描く。主記憶にある地図（解析 13 の 1・2 枚目。かたまり＝32×32 ます）を、VRAM の絵で描く。k：0 か 1"""
    import re
    from leynos2_col import layer as maplayer
    def sec(name):
        i = b.find(bytes([len(name)]) + name); L = struct.unpack('<I', b[i + 1 + len(name):i + 5 + len(name)])[0]; return np.frombuffer(b[i + 5 + len(name):i + 5 + len(name) + L], '<u2').byteswap().tobytes()
    ram = sec(b'WorkRAML') + sec(b'WorkRAMH'); W, H, d = maplayer(ram, k)
    v1, v2, cram = parse(b); r = regs(b); by = v2.byteswap().tobytes(); scn = int(r[pncn_reg // 2]) & 0x1F; big = bool(int(r[pncn_reg // 2]) & 0x4000)
    pal = np.array([(*rgb(int(c)), 255) for c in cram], np.uint8); out = np.zeros((H * 16, W * 16), bool if front else np.int16) if front or index else np.zeros((H * 16, W * 16, 4), np.uint8); cache = {}
    ws = np.frombuffer(d, '>u2').reshape(H, W)
    for cy in range(H):
        for cx in range(W):
            w = int(ws[cy, cx]); key = w
            if key not in cache:
                # 名前 1 語の読み方は 2 通り（設定の 14 ビット目）：0＝絵の番号 10 ビット＋裏返し 2 ビット、1＝絵の番号 12 ビットで裏返しなし
                if big: cn = ((w & 0xFFF) << 2) | (scn & 3) | ((scn & 0x10) << 10)
                else: cn = ((w & 0x3FF) << 2) | (scn & 3) | ((scn & 0x1C) << 10)
                t = np.zeros((16, 16), np.uint8)
                for i in range(4): a = (cn * 0x20 + i * 64) & 0x7FFFF; t[(i // 2) * 8:(i // 2) * 8 + 8, (i % 2) * 8:(i % 2) * 8 + 8] = np.frombuffer(by[a:a + 64], np.uint8).reshape(8, 8)
                if not big and w & 0x400: t = t[:, ::-1]
                if not big and w & 0x800: t = t[::-1]
                if front: cache[key] = (t > 0) & (int(r[0x26 // 2]) >> ((t & 15) >> 1) & 1 > 0)
                else: n = (((w >> 12) & 7) << 8) + t.astype(int); im = n if index else pal[n & 0x7FF].copy(); im[t == 0] = 0; cache[key] = im
            out[cy * 16:cy * 16 + 16, cx * 16:cx * 16 + 16] = cache[key]
    return out if front or index else Image.fromarray(out)
