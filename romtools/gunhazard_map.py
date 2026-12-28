#!/usr/bin/env python3
"""ガンハザードの面を歩いて、手前の面（BG1）と奥の面（BG2）の絵をつなぐ。出す所：assets/original/bg/
  python3 romtools/gunhazard_map.py 1-1    → gh_1-1.png（地図）・gh_1-1_far.png（奥の景色）
  python3 romtools/gunhazard_map.py solid 1-2 [フレーム]   → 右へ進んで見えた所の当たりを、16 px の升で書き出す
画面の位置は主記憶 $2C（横）・$2E（縦）。会話の窓が出ている間、PPU の値は窓の面の物になるので、送りは主記憶から、絵の置き場は窓の無いフレームの値から取る。
面 1-1 は横 1362 から 2962 まで送られ、床は画面の座標で縦 176 px。空の色と、火の照り返しは、画面の行ごとの塗りと足し算で、VRAM の絵には入っていない。画面の色と比べて行ごとの値を求め、絵に入れる（light）。"""
import collections
import os
import sys

import numpy as np
from PIL import Image

import bg
from gunhazard import WRAM, Game
from snesgfx import parse2
from valken_shots import ROOT, one

SEA = 151   # 奥の絵の、空の終わる行
EDGE = 8   # 面の地図は横 256 px で一巡するので、画面の右端の 8 px までには、まだ前の列が残る
OPEN = slice(40, 78)   # 奥の絵の、空がいちばん広く見える行（岩山の上の端より上）。空の色の番号を選ぶ所
TIDE = {'1-1': (0x1C0, 201, 256)}   # 面ごとの波：[字, 地図の縦の始まり, 絵の高さ]。横 32 px の物の絵を、画面の横いっぱいに並べてある。いちばん手前で、波の下の 1 色が岸壁の根もとを隠して海になる
TALL = 8   # 縦にこれだけ動いたら、もう 1 枚取る


def cam(w):
    return w[0x2C] + 256 * w[0x2D], w[0x2E] + 256 * w[0x2F]


def tap(f):
    return ['A'] * (f % 40 < 3)   # 会話を送る


def right(f):
    return ['RIGHT'] + ['Y'] * (f % 90 < 50) + ['B'] * (f % 130 < 40) + tap(f)


def left(f):
    return ['LEFT'] + ['Y'] * (f % 90 < 40) + ['B'] * (f % 100 < 45) + tap(f)


# 面ごとの道：[名前に足す物, 歩くフレームの数, 操作, 絵を取るか]。色が替わる所で名前を分ける
ROUTE = {'1-1': [('', 2200, right, 1), (None, 2000, tap, 0), ('_red', 4000, left, 1)], '1-2': [('', 3000, right, 1), (None, 1200, right, 0)], '1-3': [(None, 2860, right, 0)]}
HP, WALK = 0x0E24, 0x65   # 自機の耐久と、機体で動いている時の印。道の途中で倒れないよう、耐久を始めの値へ戻す


def guard(e, full):
    """自機の耐久を、始めの値 full[0] に保つ"""
    w = e.ram()[WRAM]
    if w[0x0E00] != WALK: return
    hp = w[HP] + 256 * w[HP + 1]; full[0] = full[0] or hp
    if hp < full[0]: [e.data.memory.assign(0x7E0000 + HP + i, '|u1', full[0] >> 8 * i & 255) for i in (0, 1)]


def light(shots):
    """画面の行ごとの [空の色, 照り返しで足される色]。同じ行の全部の点から、一番多い値を取る。奥の面は縦に送られないので空は全部の画面から、照り返しは、いちばん多い高さの画面から。計器に隠れる行は隣の値"""
    low = collections.Counter(q[0][1] for q in shots).most_common(1)[0][0]; sky, glow = ([collections.Counter() for _ in range(224)] for _ in range(2))
    for (x, y), st, im in shots:
        r = bg.regs(bg.blocks(st)['PPU'])[0][1]; L = []
        for k, h, v in ((0, x, y), (1, r['h'], r['v'])):   # 手前の面の送りは、計器や窓の値になっているフレームが多いので、主記憶から
            m = bg.bgmap(st, k)[0]; L.append(m[np.ix_((np.arange(224) + v) % m.shape[0], (np.arange(256) + h) % m.shape[1])].astype(int))
        far = L[1][:, :, :3]; base = collections.Counter(map(tuple, far[OPEN].reshape(-1, 3))).most_common(1)[0][0]   # 空の色の番号の、塗られる前の色
        for v in range(24, 224):
            top = L[0][v, :, 3] > 0; blue = ~top & (far[v] == base).all(1)
            sky[v].update(map(tuple, im[v][blue])); y == low and glow[v].update(map(tuple, im[v][top] - L[0][v][top][:, :3]))
    def fill(rows, least):
        have = [v for v in range(224) if rows[v] and rows[v].most_common(1)[0][1] >= least]
        return np.array([rows[min(have, key=lambda h: abs(h - v))].most_common(1)[0][0] for v in range(224)]) if have else None
    def smooth(rows, near, end):   # 色は上から下へゆっくり変わるので、数行だけ離れた値（床の縁の照り、甲板の色の拾い違い）は、まわりの行の中央の値にする
        rows = rows[:end]; return np.array([np.median(rows[max(0, min(v, end - 1) - near):v + near + 1], axis=0) for v in range(224)]).astype(int)
    return base, smooth(fill(sky, 40), 8, SEA), smooth(np.maximum(0, fill(glow, 400)), 4, 224), low   # 空の下の方は、艦の右に出る道の終わりの数枚にしか見えない


SKY = {}   # 色の組 → 奥の絵の空の点と、行ごとの空の色


def join(stage, tail, shots, base, every=48):
    """画面の並び（位置, 状態）から、手前と奥の 1 枚の絵を作る"""
    def steady(ppu):
        R, mode = regs(ppu)
        for r, nb in zip(R, base): r['nb'] = nb
        return R, mode
    regs, far = bg.regs, [bg.regs(bg.blocks(st)['PPU'])[0][1] for _, st, _ in shots]   # 奥の面の送りは、窓が出ていても PPU の値のまま
    bg.regs = steady
    air, sky, glow, low = light(shots); d = os.path.join(ROOT, 'bg'); os.makedirs(d, exist_ok=True)
    for layer, name, at in ((0, '', [q[0] for q in shots]), (1, '_far', [(r['h'], r['v']) for r in far])):
        x0, wide = min(x for x, _ in at), max(x for x, _ in at) - min(x for x, _ in at) + 256 - EDGE; out = np.zeros((max(y for _, y in at) + 224, wide, 4), np.uint8)
        back = shots[-1][0][0] < shots[0][0][0]   # 左へ歩いた時は、画面の左の端に前の列が残る
        for (x, y), (_, st, _) in zip(at, shots):
            im = bg.bgmap(st, layer)[0]; a, b = (0, 256 - EDGE) if back or x == x0 else (EDGE, 256 - EDGE)
            if back and x > x0: a = EDGE
            if layer: own = collections.Counter(map(tuple, im[OPEN][:, :, :3].reshape(-1, 3))).most_common(1)[0][0]; im[:SEA][(im[:SEA, :, :3] == own).all(2), :3] = air   # 空の色の番号の値は、画面を写した時の行で違う
            ys, xs = (np.arange(224) + y) % im.shape[0], (np.arange(a, b) + x) % im.shape[1]
            out[y:y + 224, x - x0 + a:x - x0 + b] = im[np.ix_(ys, xs)]
        n = out.shape[0]; on = out[:, :, 3] > 0; at_row = np.clip(np.arange(n) - (low if layer == 0 else 0), 0, 223)
        flat = (out[:, :, :3] == air).all(2) & (np.arange(n) < SEA)[:, None] if layer else np.zeros_like(on)
        if layer: SKY[tail] = flat, sky
        lit = np.where(flat[:, :, None], sky[at_row][:, None], out[:, :, :3] + glow[at_row][:, None]); out[:, :, :3] = np.where(on[:, :, None], np.clip(lit, 0, 248), out[:, :, :3])
        Image.fromarray(out).save(os.path.join(d, f'gh_{stage}{name}{tail}.png')); print(stage + name + tail, '画面', len(shots), '枚、絵', wide, '×', out.shape[0], '、横の始まり', x0)
    bg.regs = regs


def under(a):
    """地面の下の、いちばん下から続く 1 色の行は、画面に入らなかった横の所も同じ色で埋める（窓に隠れて、縦の下の端が取れない道がある）"""
    for y in range(a.shape[0] - 1, -1, -1):
        c = np.unique(a[y][a[y, :, 3] > 0], axis=0)
        if len(c) != 1: return a
        a[y] = c[0]
    return a


def tide(stage, tail, state):
    """波と、その下の海の色：くり返しの 1 つ分（横 32 px）を、地図と同じ縦の置き方で gh_<面>sea_far.png に出す"""
    no, top, high = TIDE[stage]; P = parse2(state); O = P['oam']; i = next(i for i in range(128) if O[4 * i + 2] | (O[4 * i + 3] & 1) << 8 == no)
    im = one({**P, 'vram': bytes(0x8000) + bytes(P['vram'][0xC000:]) + bytes(0x4000)}, O[4 * i + 2] | O[4 * i + 3] << 8, 4).convert('RGBA')
    o = Image.new('RGBA', (32, high), im.getpixel((16, 24))); o.paste((0, 0, 0, 0), (0, 0, 32, top)); o.paste(im, (0, top)); o.save(os.path.join(ROOT, 'bg', f'gh_{stage}sea_far{tail}.png'))


def even(stage):
    """色の組ごとの絵を、右の端をそろえて同じ大きさにする（歩いていない所は透明）。画面は、同じ大きさの絵どうしで色を替えていく"""
    for name in ('', '_far'):
        P = [os.path.join(ROOT, 'bg', f'gh_{stage}{name}{t}.png') for t, *_, take in ROUTE[stage] if take]; ims = [Image.open(p).copy() for p in P]; W, H = (max(getattr(i, k) for i in ims) for k in ('width', 'height'))
        outs = [Image.new('RGBA', (W, H)) for _ in P]; air = np.zeros((H, W), bool)
        for o, i in zip(outs, ims): o.paste(i, (W - i.width, 0))
        if name:   # 空の形はどの色の組でも同じ。空の色が 2 つの番号に分かれて見える組があるので、形は全部の組を合わせて決める
            for flat, _ in SKY.values(): air[:, W - flat.shape[1]:] |= flat
            for n, (_, sky) in enumerate(SKY.values()): q = np.array(outs[n]); m = air & (q[:, :, 3] > 0); q[m, :3] = np.broadcast_to(sky[:H, None], (H, W, 3))[m]; outs[n] = Image.fromarray(q)
        else: outs = [Image.fromarray(under(np.array(o))) for o in outs]
        for p, o in zip(P, outs): o.save(p)


def main(stage, every=48):
    g = Game(); g.start(0, stage); e, base, full = g.e, [], [0]
    for tail, frames, keys, take in ROUTE[stage]:
        shots, last = [], None
        for f in range(frames):
            at = cam(e.ram()[WRAM]); e.step(keys(f))   # 画面に出るのは、1 つ前のフレームが決めた位置
            guard(e, full)
            if take and (last is None or abs(at[0] - last[0]) >= every or abs(at[1] - last[1]) >= TALL):
                last = at; shots.append((at, e.save(), np.array(e.img())[:224, :256].astype(int))); R = bg.regs(bg.blocks(shots[-1][1])['PPU'])[0]
                if not base and R[0]['h']: base = [r['nb'] for r in R]   # 絵の置き場は、窓の無いフレームから
        if take: join(stage, tail, shots, base)
        if take and stage in TIDE: tide(stage, tail, shots[-1][1])
    even(stage)


SOLID, KIND = 0x1F000, {0x00: '.', 0x81: '#', 0x8D: '='}   # 当たりの表（主記憶 $7F:F000）：1 升 16 px・2 バイト（はじめの 1 つが種類）、横 64 × 縦 32 升で一巡。#：壁と床、=：下から抜けられる床


def solid(stage, frames=3300):
    """右へ進みながら、画面に入った升の当たりを集める。{(世界の横の升, 縦の升): 種類}"""
    g = Game(); g.start(0, stage, wait=300); e, full, out = g.e, [0], {}
    for f in range(int(frames)):
        e.step(right(f)); guard(e, full)
        if f % 4: continue
        w = e.ram()[WRAM]; x, y = cam(w)
        for Y in range((y + 31) // 16, (y + 208) // 16):
            for X in range((x + 15) // 16, (x + 240) // 16):
                v = w[SOLID + Y % 32 * 128 + X % 64 * 2]
                if out.setdefault((X, Y), v) != v: print('途中で替わった升', X, Y, hex(out[X, Y]), hex(v)); out[X, Y] = v
    return out


def draw(cells):
    xs, ys = ([q[i] for q in cells] for i in (0, 1))
    print('横の升', min(xs), '〜', max(xs), '、種類', {hex(k): n for k, n in collections.Counter(cells.values()).items()})
    for Y in range(min(ys), max(ys) + 1): print(str(Y).rjust(3), ''.join(KIND.get(cells[X, Y], '?') if (X, Y) in cells else ' ' for X in range(min(xs), max(xs) + 1)))


if __name__ == '__main__':
    draw(solid(*sys.argv[2:])) if sys.argv[1] == 'solid' else main(*sys.argv[1:])
