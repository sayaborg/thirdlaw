"""レイノス2：サターンの状態ファイル（Beetle Saturn）から、スプライトを描く命令の表（VDP1）と絵を取り出す。
状態ファイルの中の 1 つ目の VRAM（512 KB）が VDP1、2 つ目が VDP2、CRAM が色。語は下位バイトが先。
  from leynos2_vdp1 import parse, cmds, tex, render
使い方: python3 romtools/leynos2_vdp1.py 状態.st 出力.png   （命令の表どおりに 1 画面を描く。実機の画面と見くらべる用）"""
import re, struct, sys, numpy as np
from PIL import Image
def parse(b):
    out = {}
    for m in re.finditer(rb'[A-Za-z_][A-Za-z0-9_\.]{2,30}', b):
        pos, n = m.start(), m.group(); e = pos + len(n)
        if pos > 0 and b[pos - 1] == len(n) and e + 4 <= len(b):
            L = struct.unpack('<I', b[e:e + 4])[0]
            if 0x800 <= L <= 0x200000 and e + 4 + L <= len(b): out.setdefault(n.decode(), []).append(b[e + 4:e + 4 + L])
    v1 = np.frombuffer(out['VRAM'][0], '<u2'); v2 = np.frombuffer(out['VRAM'][1], '<u2'); cram = np.frombuffer(out['CRAM'][0], '<u2')
    return v1, v2, cram
def s13(v): v &= 0x1FFF; return v - 0x2000 if v & 0x1000 else v
def cmds(v1, maxn=2000):
    """命令の表を、つながりの順にたどる。"""
    a = 0; out = []; ret = None; seen = 0
    while seen < maxn:
        w = v1[a // 2:a // 2 + 16]; ctrl = int(w[0]); seen += 1
        if ctrl & 0x8000: break
        jp = (ctrl >> 12) & 7
        if not ctrl & 0x4000: out.append(dict(addr=a, cmd=ctrl & 0xF, flip=(ctrl >> 4) & 3, pmod=int(w[2]), colr=int(w[3]), src=int(w[4]) * 8, w=((int(w[5]) >> 8) & 0x3F) * 8, h=int(w[5]) & 0xFF, xy=[(s13(int(w[6 + i * 2])), s13(int(w[7 + i * 2]))) for i in range(4)], zp=(ctrl >> 8) & 0xF))
        link = int(w[1]) * 8
        if jp == 0: a += 0x20
        elif jp == 1: a = link
        elif jp == 2: ret = a + 0x20; a = link
        elif jp == 3:
            if ret is None: break
            a = ret; ret = None
        else: break
        if a >= 0x80000: break
    return out
def rgb(c): return ((c & 31) << 3, ((c >> 5) & 31) << 3, ((c >> 10) & 31) << 3)
def tex(v1, cram, c, craofs=0):
    """1 つの命令の絵を RGBA にする。色の表の位置（craofs）は VDP2 の設定しだいなので、合わないときは引数で動かす。"""
    W, H = c['w'], c['h']
    if not W or not H: return None
    mode = (c['pmod'] >> 3) & 7; raw = v1.view('<u1') if False else None
    by = v1.byteswap().tobytes(); o = c['src']; img = np.zeros((H, W, 4), np.uint8)
    if mode in (0, 1):
        d = np.frombuffer(by[o:o + W * H // 2], np.uint8)
        if d.size < W * H // 2: return None
        px = np.stack([d >> 4, d & 15], 1).reshape(H, W)
        if mode == 1:
            lo = c['colr'] * 8 // 2; lut = v1[lo:lo + 16]; cols = [rgb(int(x)) if int(x) & 0x8000 else rgb(int(cram[(int(x) + craofs) & 0x7FF])) for x in lut]
        else: cols = [rgb(int(cram[((c['colr'] & 0xFFF0) + k + craofs) & 0x7FF])) for k in range(16)]
        for k in range(1, 16): img[px == k] = (*cols[k], 255)
    elif mode in (2, 3, 4):
        d = np.frombuffer(by[o:o + W * H], np.uint8)
        if d.size < W * H: return None
        px = d.reshape(H, W); mask = {2: 0x3F, 3: 0x7F, 4: 0xFF}[mode]; base = c['colr'] & ~mask & 0xFFFF
        pal = np.array([(*rgb(int(cram[(base + k + craofs) & 0x7FF])), 255) for k in range(256)], np.uint8); img = pal[px & mask]; img[px == 0] = 0
    else:
        d = np.frombuffer(by[o:o + W * H * 2], '>u2')
        if d.size < W * H: return None
        px = d.reshape(H, W); img[..., 0] = (px & 31) << 3; img[..., 1] = ((px >> 5) & 31) << 3; img[..., 2] = ((px >> 10) & 31) << 3; img[..., 3] = np.where(px & 0x8000, 255, 0)
    if c['flip'] & 1: img = img[:, ::-1]
    if c['flip'] & 2: img = img[::-1]
    return img
def render(v1, cram, W=352, H=240, craofs=0):
    S = Image.new('RGBA', (W, H), (30, 20, 50, 255)); lx = ly = 0; n = 0
    for c in cmds(v1):
        k = c['cmd']
        if k == 0xA: lx, ly = c['xy'][0]; continue
        if k > 2: continue
        t = tex(v1, cram, c, craofs)
        if t is None: continue
        im = Image.fromarray(t); x, y = c['xy'][0]
        if k == 1:
            x2, y2 = c['xy'][1] if c['zp'] == 0 else (x + c['xy'][1][0], y + c['xy'][1][1]); zw, zh = (x2 - x + 1, y2 - y + 1) if c['zp'] == 0 else c['xy'][1]
            if c['zp']: continue
            if zw <= 0 or zh <= 0: continue
            im = im.resize((zw, zh), Image.NEAREST)
        elif k == 2:
            xs = [p[0] for p in c['xy']]; ys = [p[1] for p in c['xy']]; x, y = min(xs), min(ys); zw, zh = max(xs) - x + 1, max(ys) - y + 1
            if zw <= 0 or zh <= 0 or zw > 1024 or zh > 1024: continue
            im = im.resize((zw, zh), Image.NEAREST)
        S.paste(im, (x + lx, y + ly), im); n += 1
    return S, n
if __name__ == '__main__':
    v1, v2, cram = parse(open(sys.argv[1], 'rb').read()); cs = cmds(v1); print('命令', len(cs), '種類', {k: sum(1 for c in cs if c['cmd'] == k) for k in set(c['cmd'] for c in cs)}, '色の型', {m: sum(1 for c in cs if c['cmd'] < 3 and (c['pmod'] >> 3 & 7) == m) for m in range(8)})
    S, n = render(v1, cram, craofs=int(sys.argv[3]) if len(sys.argv) > 3 else 0); S.save(sys.argv[2]); print('描いた', n)
