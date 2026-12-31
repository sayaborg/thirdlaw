#!/usr/bin/env python3
"""ガンハザードの面の、手前の地図と当たりを、主記憶に広げられた表から 1 枚で取り出す（面を歩かなくてよい）。
  python3 romtools/gunhazard_field.py 1-2 出力フォルダ [左 右 下]    → gh_1-2.png（地図）と、当たりの四角の並び（assets/original/gunhazarddata.js の rects）。左・右・下は、使う範囲（世界の px）。面の名前の代わりに、エミュレータの状態のファイル（….st）も渡せる
表（主記憶 $7F）：$0082 部品の絵（8 バイト＝8 px の絵 4 つの札。768 個）、$1882 部品の当たり（1 バイト）、$1B82 区画の番号の並び（横 $A5 × 縦 $A7）。
区画は 256 px 四方で、16 px の部品が 16 × 16。部品の番号の下 8 bit は $A3 の指す所（1 区画 256 バイト）、上 2 bit は $9F の指す所（1 区画 64 バイト）。
  python3 romtools/gunhazard_field.py chip 2-5B 2-5b [左 右 下]    → 弾が当たると欠ける升の絵 gh_2-5b_chip.png（assets/original/bg/。16 px の絵を横に並べた物）と、升の並び（gunhazarddata.js の chip）
弾が地形に当たると（$C3:2D4E）、$A1 の指す表（部品ごとに 1 バイト。0 は替わらない）が 0 でない升は、部品が 1 度だけ替わる。替わった後の番号は、同じ表の 0x300 から 2 バイトずつ。
  python3 romtools/gunhazard_field.py door 2-3 2-3a    → 開く扉の絵 gh_2-3a_door.png（assets/original/bg/）と、面のデータの欄 door（標準出力）
  python3 romtools/gunhazard_field.py front 2-3 2-3a [左]    → 機体や弾より手前に出る所の型紙 gh_2-3a_front.png（assets/original/bg/。同じ所の地図 gh_2-3a.png と同じ大きさで、手前の点だけ白）。左は、地図の左の端（世界の px）
原作の機体・敵・弾は、どれも優先 2 の物で描かれ、8 px の絵の札の優先の bit（$2000）が立った升の後ろに隠れる。
  python3 romtools/gunhazard_field.py sky 状態.st 面の名前…    → 奥の景色の絵 gh_<面>_far.png（assets/original/bg/）の空を、画面の行ごとの色に塗り直す
  python3 romtools/gunhazard_field.py tile 状態.st 面の名前    → 奥の景色の地図 1 枚 gh_<面>_far.png（256 × 256 px。雲や山が別々に流れる面）
  python3 romtools/gunhazard_field.py wide 状態.st 面の名前 [名前の終わり]    → 横に長い奥の景色 gh_<面>_far.png（画面を動かさずに、主記憶の表から）
  python3 romtools/gunhazard_field.py pane 状態.st 色の番号 面の名前 色の絵の名前 [左]    → 空の映る窓の型紙 gh_<面>_pane.png と、画面の行ごとの色（assets/original/sprites/gunhazard/）
  python3 romtools/gunhazard_field.py lamp 状態.st 面の名前 色の番号…    → 時間で色の替わる灯の型紙 gh_<面>_lamp<何番めの色か>.png（色の番号は gunhazard_tables.py の lamps）と、その状態の色
  python3 romtools/gunhazard_field.py veil 状態.st 光の名前 [粒の名前]    → 画面へ足される行ごとの光 2 段（<光の名前>.png と <光の名前>veil.png）と、2 段目の出る形 ghveil.png、一緒に流れる粒の模様（assets/original/sprites/gunhazard/）
奥の景色は、始めの画面の 1 枚だけを出す。横へ送る面の奥の景色と、画面の行ごとの塗りは gunhazard_map.py。"""
import collections
import os
import struct
import sys

import numpy as np
from PIL import Image

import bg
from gunhazard import WRAM, Game, data
from gunhazard_dis import ROM
from gunhazard_map import right, tap
from snesgfx import blocks, rgb555, tile4
from valken_shots import ROOT

PARTS, SOLID, ROOMS = 0x10082, 0x11882, 0x11B82


def parts(ram):
    """部品の番号（縦, 横）。升は 16 px"""
    word = lambda a: int(ram[a]) | int(ram[a + 1]) << 8
    W, H, low, high = word(0xA5), word(0xA7), 0x10000 + word(0xA3), 0x10000 + word(0x9F)
    y, x = np.mgrid[0:H * 16, 0:W * 16]
    room = ram[ROOMS:ROOMS + W * H].reshape(H, W)[y // 16, x // 16].astype(int)
    y, x = y % 16, x % 16
    return ram[low + room * 256 + y * 16 + x].astype(int) | (ram[high + room * 64 + y * 4 + x // 4].astype(int) >> (6 - 2 * (x % 4)) & 3) << 8


def picture(state, ram, grid, only=None):
    """地図の絵。only は、色の番号のうち描く物（無ければ全部）"""
    b = blocks(state)
    colors = np.array([(*rgb555(v), 255) for v in struct.unpack('>256H', b['PPU'][63:63 + 512])], np.uint8)
    colors[::16] = 0
    if only: colors[[i for i in range(256) if i not in only]] = 0
    out = np.zeros((*(16 * n for n in grid.shape), 4), np.uint8)
    for p in np.unique(grid):
        tile = np.zeros((16, 16, 4), np.uint8)
        for i, (lo, hi) in enumerate(ram[PARTS + 8 * p:PARTS + 8 * p + 8].reshape(4, 2)):
            e = int(lo) | int(hi) << 8
            t = np.array(tile4(b['VRA'], (e & 0x3FF) * 32)).astype(int)
            t = np.where(t, t + (e >> 10 & 7) * 16, 0)
            t = t[::-1 if e & 0x8000 else 1, ::-1 if e & 0x4000 else 1]
            tile[i // 2 * 8:i // 2 * 8 + 8, i % 2 * 8:i % 2 * 8 + 8] = colors[t]
        for y, x in zip(*np.where(grid == p)):
            out[y * 16:y * 16 + 16, x * 16:x * 16 + 16] = tile
    return out


def field(stage):
    """[地図の絵, 升ごとの当たり, 奥の景色（256×256 px で一巡する）]"""
    g = Game()
    g.start(0, '1-1' if stage.endswith('.st') else stage)
    if stage.endswith('.st'): g.e.load(open(stage, 'rb').read()); g.e.step([])
    else:
        for f in range(340): g.e.step(right(f) if f < 300 else tap(f))   # 会話の窓が閉じるまで
    ram = np.frombuffer(bytes(g.e.ram()[WRAM]), np.uint8)
    grid = parts(ram)
    st = g.e.save(); print('奥の景色の送り', {k: bg.regs(bg.blocks(st)['PPU'])[0][1][k] for k in 'hv'})
    return picture(st, ram, grid), ram[SOLID + grid], bg.bgmap(st, 1)[0][:256]


WALL, LEDGE = 0x81, 0x8D   # 壁と床・下から抜けられる床
# 坂：種類 → 升の中の [左, 右, 左の端の高さ, 右の端の高さ]（升の上の端から下へ px）。面 1-3 を歩いた足もとの高さと合う。急な坂（$88・$89・$98・$99）は縦 2 升で 1 本
SLOPE = {0x82: (0, 16, 0, 16), 0x83: (0, 16, 0, 8), 0x84: (0, 16, 8, 16), 0x88: (0, 8, 0, 16), 0x89: (8, 16, 0, 16), **{0x85 + i: (0, 16, 16 * i / 3, 16 * (i + 1) / 3) for i in range(3)}}
BACK = {0x83: 0x94, 0x84: 0x93, 0x85: 0x97, 0x86: 0x96, 0x87: 0x95}   # 2 升・3 升で 1 本の坂は、上りでも左の升から順に番号が付く
SLOPE |= {BACK.get(k, k + 0x10): (16 - b, 16 - a, r, l) for k, (a, b, l, r) in SLOPE.items()}   # 上り。下りの左右を返した形
# 傾いた天井：種類 → 升の中の [左, 右, 下の面の左の端の高さ, 右の端の高さ]。まわりの升と絵から（45 度は面 1-4、横 2 升で 1 本のゆるい物と、縦 2 升で 1 本の急な物は面 3-1）。$A_ は右、$B_ は左が壁
CEIL = {0xA2: (0, 16, 0, 16), 0xA3: (0, 16, 0, 8), 0xA4: (0, 16, 8, 16), 0xB2: (0, 16, 16, 0), 0xB3: (0, 16, 16, 8), 0xB4: (0, 16, 8, 0), 0xA9: (8, 16, 16, 0), 0xA8: (0, 8, 16, 0), 0xB9: (0, 8, 0, 16), 0xB8: (8, 16, 0, 16),
        **{0xA5 + i: (0, 16, 16 * i / 3, 16 * (i + 1) / 3) for i in range(3)}, **{0xB5 + i: (0, 16, 16 * (3 - i) / 3, 16 * (2 - i) / 3) for i in range(3)}}   # 横 3 升で 1 本（面 6-6B）


def boxes(solid):
    """当たりの升を、横に長くつないだ四角 [左, 上, 右, 下（抜けられる床は、そのあとに 1。坂は 0, 左の端の縦, 右の端の縦。傾いた天井は、さらに下の面の左の端の縦, 右の端の縦）] にする。知らない種類の升は、種類と数を伝えて入れない"""
    out, other = [], collections.Counter(solid[~np.isin(solid, (0, WALL, LEDGE, *SLOPE, *CEIL))].tolist())
    if other: print('入れていない当たり', {hex(k): n for k, n in other.items()})
    for kind in (WALL, LEDGE):
        open_ = {}
        for y, row in enumerate(np.vstack([solid == kind, np.zeros(solid.shape[1], bool)])):
            edge = np.flatnonzero(np.diff(np.r_[0, row.astype(int), 0]))
            runs = set(zip(edge[::2].tolist(), edge[1::2].tolist()))
            for run in [r for r in open_ if r not in runs]:
                out.append([run[0] * 16, open_.pop(run) * 16, run[1] * 16, y * 16] + ([1] if kind == LEDGE else []))
            for run in runs: open_.setdefault(run, y)
    for kind, (a, b, l, r) in SLOPE.items():
        for y, x in np.argwhere(solid == kind).tolist():
            X, Y = x * 16, y * 16
            out.append([X + a, Y, X + b, Y + 16, 0, round(Y + l, 2), round(Y + r, 2)])
            if kind in (0x89, 0x99): out.append([X, Y, X + 8, Y + 16] if kind == 0x89 else [X + 8, Y, X + 16, Y + 16])   # 急な坂の下の升は、残りの半分が壁
    for kind, (a, b, l, r) in CEIL.items():
        for y, x in np.argwhere(solid == kind).tolist():
            X, Y = x * 16, y * 16
            out.append([X + a, Y, X + b, Y + 16, 0, Y, Y, round(Y + l, 2), round(Y + r, 2)])
            if kind in (0xA9, 0xB9): out.append([X, Y, X + 8, Y + 16] if kind == 0xA9 else [X + 8, Y, X + 16, Y + 16])   # 急な天井の上の升は、残りの半分が壁
    return sorted(out)


def opened(stage):
    """面 stage（.st なら、その状態）を開いて、会話の窓が閉じるまで撃たずに待つ（撃つと、その升はもう替わっている）"""
    g = Game(); g.start(0, '1-1' if stage.endswith('.st') else stage)
    if stage.endswith('.st'): g.e.load(open(stage, 'rb').read()); g.e.step([])
    else:
        for f in range(340): g.e.step(tap(f))
    return g


def chips(stage, name, *span):
    """弾で欠ける升：[絵を横に並べた物, 行の並び [升の縦, 始まりの升の横, 絵の番号, …（横に続く升）]]。同じ絵は 1 つにまとめる"""
    g = opened(stage)
    ram = np.frombuffer(bytes(g.e.ram()[WRAM]), np.uint8); word = lambda a: int(ram[a]) | int(ram[a + 1]) << 8; grid = parts(ram); table = 0x10000 + word(0xA1)
    kind = ram[table:table + 0x300].astype(int); after = np.array([word(table + 0x2FE + 2 * k) if k else i for i, k in enumerate(kind)])[grid]
    left, right_, low = map(int, span or (0, grid.shape[1] * 16, grid.shape[0] * 16)); was, im = (picture(g.e.save(), ram, q) for q in (grid, after))
    pics, rows = {}, []
    for y in range(low // 16):
        run = None
        for x in range(left // 16, right_ // 16):
            box = np.s_[y * 16:y * 16 + 16, x * 16:x * 16 + 16]
            if (was[box] == im[box]).all(): run = None; continue
            if run is None: run = [y, x - left // 16]; rows.append(run)
            run.append(pics.setdefault(im[box].tobytes(), len(pics)))
    strip = np.concatenate([np.frombuffer(b, np.uint8).reshape(16, 16, 4) for b in pics], 1)
    Image.fromarray(strip).save(os.path.join(ROOT, 'bg', f'gh_{name}_chip.png'))
    print(f"{name}：chip: {{ pic: 'ghchip_{name}', rows: {rows} }}".replace(' ', ''))


def doors(stage, name):
    """開く絵のある扉（係 $C1:2C24）：絵 gh_<name>_door.png（部品の組を横に並べた物）と、[扉の左, 上, 横の長さ, 縦の長さ, 組を替える間 f（どの扉も 1 つの値）, 組…] の並び。
    出入口は $F4 の指す所から $A1 の表の前まで、10 バイトずつ（左・上・右・下・番号・向き。同じ番号の 2 つのうち、狭い方は出てくる所）。扉の表 $1E68 は 6 バイトずつで、
    1 語目の bit 15 が開く絵のある印、2 語目が組の番号（音 74 が鳴る。bit 15 が立てば、残りは［間, 組］の並びの番地で、FF で終わり、音は無い）。
    組は $F6 の表の指す［横の数, 縦の数, 部品の番号（語）…］で、出入口の左上の升から置く"""
    g = opened(stage)
    ram = np.frombuffer(bytes(g.e.ram()[WRAM]), np.uint8); word = lambda a: int(ram[a]) | int(ram[a + 1]) << 8; rom = lambda a: ROM[a] | ROM[a + 1] << 8
    base, sets, pics, rows = 0x10000 + word(0xF6), [], [], []
    for at in range(0x10000 + word(0xF4), 0x10000 + word(0xA1) - 10, 10) if word(0x1E68) else ():
        l, t, r = (word(at + 2 * i) for i in range(3)); q = 0x70000 + word(0x1E68) + 6 * int(ram[at + 8] & 15)
        if not rom(q) & 0x8000 or r - l <= 16: continue
        n = rom(q + 2); s = 0x70000 + (n & 0x7FFF); beat, seq = 0, [n]
        if n & 0x8000:
            beat, seq = ROM[s], []
            while ROM[s] != 0xFF: assert ROM[s] == beat; seq.append(ROM[s + 1]); s += 2
        for k in seq:
            if k in sets: continue
            p = base + word(base + 2 * k); w, h = int(ram[p]), int(ram[p + 1]); sets.append(k)
            pics.append(Image.fromarray(picture(g.e.save(), ram, np.array([word(p + 2 + 2 * i) & 0x3FF for i in range(w * h)]).reshape(h, w))))
        rows.append([l, t, *pics[sets.index(seq[0])].size, beat, *map(sets.index, seq)])
    if not rows: return print(f'{name}：開く扉は無い')
    wide = max(q.width for q in pics); strip = Image.new('RGBA', (wide * len(pics), max(q.height for q in pics)))
    for i, q in enumerate(pics): strip.paste(q, (i * wide, 0))
    strip.save(os.path.join(ROOT, 'bg', f'gh_{name}_door.png')); print(f"{name}：door: {{ pic: 'ghdoor_{name}', wide: {wide}, at: {sorted(rows)} }}")


def flow(stage, name, beat=2, n=8):
    """動く升（滝と水たまり）：[コマを縦、升を横に並べた絵 gh_<name>_flow.png, 行の並び（形は chips と同じ）]。beat f おきに n コマで一巡する"""
    g = opened(stage); ram = np.frombuffer(bytes(g.e.ram()[WRAM]), np.uint8); grid = parts(ram); im = []
    for _ in range(int(n)):
        im.append(picture(g.e.save(), ram, grid))
        for _ in range(int(beat)): g.e.step([])
    im = np.stack(im); pics, rows = {}, []
    for y in range(grid.shape[0]):
        run = None
        for x in range(grid.shape[1]):
            box = im[:, y * 16:y * 16 + 16, x * 16:x * 16 + 16]
            if (box == box[:1]).all(): run = None; continue
            if run is None: run = [y, x]; rows.append(run)
            run.append(pics.setdefault(box.tobytes(), len(pics)))
    Image.fromarray(np.concatenate([np.frombuffer(b, np.uint8).reshape(-1, 16, 4) for b in pics], 1)).save(os.path.join(ROOT, 'bg', f'gh_{name}_flow.png'))
    print(f"flow: {{ pic: 'ghflow_{name}', n: {n}, beat: {beat}, rows: {rows} }}".replace(' ', ''))


def front(stage, name, left=0):
    g = opened(stage)
    ram = np.frombuffer(bytes(g.e.ram()[WRAM]), np.uint8); grid = parts(ram); path = os.path.join(ROOT, 'bg', f'gh_{name}'); was = np.asarray(Image.open(path + '.png').convert('RGBA'))[:, :, 3] > 0
    box = np.s_[:was.shape[0], int(left):int(left) + was.shape[1]]; on = picture(g.e.save(), ram, grid)[box][:, :, 3] > 0
    if (on != was).mean() > 0.001: raise SystemExit(f'{name}：地図の絵と形が違う（面か左の端が違う）')
    high = (ram[PARTS:PARTS + 8 * 768].reshape(768, 2, 2, 2)[..., 1] >> 5 & 1).astype(bool)   # 部品ごとの、8 px の絵 4 つの優先
    mask = high[grid].transpose(0, 2, 1, 3).reshape(2 * grid.shape[0], 2 * grid.shape[1]).repeat(8, 0).repeat(8, 1)[box] & on
    print(name, '手前の点の割合', round(mask.mean(), 4))
    if mask.any(): Image.fromarray((np.dstack([mask] * 4) * 255).astype(np.uint8)).save(path + '_front.png')


def tints(state):
    """画面の行ごとに替わる色 {色の番号: [224 行の (赤, 緑, 青)。替わらない行は None]}。HDMA（$2121・$2122 へ 4 バイトずつ。続く回路が $2122 へ 2 バイトずつ足すと、次の番号の色になる）の表から読む。表の始めは、計器の下の画面の行 23 に当たる（測）"""
    b, out = blocks(state), {}; ram, d = b['RAM'], b['DMA']
    rom = lambda bank, a: data[((bank & 0x3F) << 16 | a & 0xFFFF) % len(data)]
    at = lambda bank, a: ram[(bank - 0x7E) << 16 | a & 0xFFFF] if bank in (0x7E, 0x7F) else rom(bank, a)
    last = [0] * 224   # 行ごとに、いま書いた色の番号
    for i in range(8):
        r = d[19 * i:19 * i + 19]; size = {(3, 0x21): 4, (2, 0x22): 2}.get((r[5], r[6]))
        if not size: continue
        bank, a, y = r[9], r[7] << 8 | r[8], 23
        while y < 224 and (n := at(bank, a)):
            each, rows = n > 128, n & 127 if n > 128 else n
            src, q = (r[12], at(bank, a + 1) | at(bank, a + 2) << 8) if r[1] else (bank, a + 1)
            for k in range(min(rows, 224 - y)):
                v = [at(src, q + size * k * each + t) for t in range(size)]; c = last[y + k] = v[0] if size == 4 else last[y + k] + 1; out.setdefault(c, [None] * 224)[y + k] = rgb555(v[-2] | v[-1] << 8)
            y += rows; a += 3 if r[1] else 1 + size * (rows if each else 1)
    return out


def wide(state, name, tail='', across=512):
    """横に長い奥の景色（3-5・5-8・5-9・7-4）：VRAM には 256 px ずつしか無く、進むと書き足される。もとの並びは主記憶 $7F の、$9D の指す所で終わる表の頭（横 across × 縦 256 px）"""
    st = open(state, 'rb').read(); b = blocks(st); ram = np.frombuffer(bytes(next(v for v in b.values() if len(v) >= 0x20000)), np.uint8); word = lambda a: int(ram[a]) | int(ram[a + 1]) << 8
    end, top = 0x10000 + word(0x9D), 0x10000 + word(0xA1) + 0x300; size = (end - top) // 0x800 * 0x800   # 前にあるのは、欠ける升の表（$A1。0x300 と、替わる升 1 つに 2 バイト）
    tiles = np.frombuffer(ram[end - size:end].tobytes(), '<u2').reshape(-1, across // 8)[:32]; base = bg.regs(b['PPU'])[0][1]['nb']; memo = {}
    colors = np.array([(*rgb555(v), 255) for v in struct.unpack('>256H', b['PPU'][63:63 + 512])], np.uint8); colors[::16] = 0
    def tile(e):
        t = np.array(tile4(b['VRA'], (base + (e & 0x3FF) * 16 & 0x7FFF) * 2)).astype(int); t = np.where(t, t + (e >> 10 & 7) * 16, 0)
        return colors[t[::-1 if e & 0x8000 else 1, ::-1 if e & 0x4000 else 1]]
    for e in np.unique(tiles).tolist(): memo[e] = tile(e)
    im = np.concatenate([np.concatenate([memo[e] for e in row], 1) for row in tiles.tolist()]); print(name, im.shape)
    Image.fromarray(im).save(os.path.join(ROOT, 'bg', f'gh_{name}_far{tail}.png'))


def sky(state, *names):
    """空の色：絵の空は、表の終わりの色 1 色で塗ってある。そこを行ごとの色にする（計器に隠れる行は、表の始めの色）"""
    rows = max(tints(open(state, 'rb').read()).values(), key=lambda q: len({v for v in q if v})); have = [v for v in rows if v]; end = 23 + len(have); rows = [have[0]] * 23 + have
    for n in names:
        f = os.path.join(ROOT, 'bg', f'gh_{n}_far.png'); im = np.array(Image.open(f).convert('RGBA')); flat = (im[..., :3] == have[-1]).all(2)
        for y in range(min(end, len(im))): im[y][flat[y]] = (*rows[y], 255)
        Image.fromarray(im).save(f); print(n, '塗った点', int(flat[:end].sum()), rows[0], '→', rows[-1])


def tile(state, name):
    """奥の景色の地図 1 枚（BG2 の 256 × 256 px）を、そのまま gh_<name>_far.png に出す。雲・山・手前の森が別々に流れる面は、帯の表（主記憶 $7E:6350）が絵のどの行も出しうるので、画面の写しでは足りない"""
    im = np.roll(bg.bgmap(open(state, 'rb').read(), 1)[0], -1, 0); Image.fromarray(im[:256, :256]).save(os.path.join(ROOT, 'bg', f'gh_{name}_far.png')); print(name, im.shape)   # 画面の 1 行めは、絵の 2 行め


def pane(state, number, name, light, left=0):
    """空の映る窓（1-2 など）：地図の点のうち、画面の行ごとに替わる色の番号 number（16 進）の所を型紙 gh_<name>_pane.png（地図と同じ大きさで、その点だけ白）に、行ごとの色を light.png（横 1 × 縦 224 px）に出す"""
    st, n = open(state, 'rb').read(), int(number, 16); b = blocks(st); ram = np.frombuffer(bytes(b['RAM']), np.uint8); grid = parts(ram); path = os.path.join(ROOT, 'bg', f'gh_{name}'); size = np.asarray(Image.open(path + '.png')).shape
    on = picture(st, ram, grid, [n])[:size[0], int(left):int(left) + size[1], 3] > 0; print(name, '窓の点', int(on.sum()))
    Image.fromarray((np.dstack([on] * 4) * 255).astype(np.uint8)).save(path + '_pane.png')
    rows, last = [], next(v for v in tints(st)[n] if v)
    for v in tints(st)[n]: last = v or last; rows.append(last)
    Image.fromarray(np.array(rows, np.uint8)[:, None]).save(os.path.join(ROOT, 'sprites', 'gunhazard', f'{light}.png'))


def lamp(state, name, *numbers):
    """時間で色の替わる灯：地図の点のうち、色の番号ごとの型紙（地図と同じ大きさで、その点だけ白）"""
    st = open(state, 'rb').read(); b = blocks(st); ram = np.frombuffer(bytes(b['RAM']), np.uint8); grid = parts(ram); path = os.path.join(ROOT, 'bg', f'gh_{name}'); size = np.asarray(Image.open(path + '.png')).shape
    for i, n in enumerate(numbers):
        on = picture(st, ram, grid, [int(n, 16)])[:size[0], :size[1], 3] > 0; print(name, n, '点', int(on.sum()), '#%02x%02x%02x' % tuple(rgb555(struct.unpack('>256H', b['PPU'][63:63 + 512])[int(n, 16)])))
        Image.fromarray((np.dstack([on] * 4) * 255).astype(np.uint8)).save(f'{path}_lamp{i}.png')


def veil(state, light, grain=None):
    """雪・砂・火の面の 3 枚目の背景。番号 1・2 は画面の全部へ足す光（行ごとの色）で、2 は霧の形の模様（ghveil.png。どの面でも同じ絵）をなし、1 と少しだけ明るさが違う（雪と砂では暗く、火では明るい）。3 は流れる粒。3 つとも一緒に流れるので、光は模様の動きでゆらいで見える。<light>.png が 1、<light>veil.png が 2 の色（画面の大きさ）。粒の所は光の代わりに粒の色が足されるので、粒の絵には光より明るい分だけを入れる"""
    st = open(state, 'rb').read(); T = tints(st); V = np.frombuffer(blocks(st)['VRA'], np.uint8); E = V.view('<u2')[0x5400:0x5800].tolist(); base = min(T) - 1; num = np.zeros((256, 256), np.uint8)
    for i, e in enumerate(E):
        q = np.unpackbits(V[0x6000 + (e & 0x3FF) * 16:][:16].reshape(8, 2, 1), axis=2); y, x = divmod(i, 32)
        num[y * 8:y * 8 + 8, x * 8:x * 8 + 8] = (q[:, 0] + 2 * q[:, 1])[::-1 if e & 0x8000 else 1, ::-1 if e & 0x4000 else 1]
    def rows(i):
        out, last = [], next(v for v in T[base + i] if v)
        for v in T[base + i]: last = v or last; out.append(last)
        return np.array(out)
    def save(rgb, on, name): im = np.zeros((*on.shape, 4), np.uint8); im[on] = (*[0] * 3, 255); im[..., :3][on] = np.broadcast_to(rgb, (*on.shape, 3))[on]; Image.fromarray(im).save(os.path.join(ROOT, 'sprites', 'gunhazard', name + '.png'))
    full = np.ones((224, 256), bool)
    save(rows(1)[:, None], full, light); save(rows(2)[:, None], full, light + 'veil'); save(255, num == 2, 'ghveil'); print(light, rows(1)[::16].tolist(), rows(2)[::16].tolist())
    if grain: more = rows(3) - (rows(1) + rows(2)) // 2; save(more[int(more.sum(1).argmax())], num == 3, grain)


def main(stage, out, *span):
    im, solid, far = field(stage); stage = os.path.basename(stage).removesuffix('.st')
    left, right_, low = map(int, span or (0, im.shape[1], im.shape[0]))
    os.makedirs(out, exist_ok=True)
    Image.fromarray(im[:low, left:right_]).save(os.path.join(out, f'gh_{stage}.png')); Image.fromarray(far).save(os.path.join(out, f'gh_{stage}_far.png'))
    rects = [[max(r[0], left) - left, r[1], min(r[2], right_) - left, min(r[3], low), *r[4:]] for r in boxes(solid) if r[2] > left and r[0] < right_ and r[1] < low]
    print(f'{stage}：W {right_ - left}, H {low}, rects {rects}')


if __name__ == '__main__':
    {'chip': chips, 'flow': flow, 'front': front, 'sky': sky, 'tile': tile, 'wide': wide, 'veil': veil, 'pane': pane, 'lamp': lamp, 'door': doors}.get(sys.argv[1], lambda *a: main(sys.argv[1], *a))(*sys.argv[2:])
