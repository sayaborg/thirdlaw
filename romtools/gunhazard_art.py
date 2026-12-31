#!/usr/bin/env python3
"""ガンハザードの自機 5 機と主武器の絵を、原作の画面のスプライトから取る。出す所：assets/original/sprites/gunhazard/
  python3 romtools/gunhazard_art.py    このあと tools/add_gunhazard_art.py が関節で分けて art.json に入れる
機体：立ち姿（面 5-1、バルカン）の部品ごとに 1 枚。g<番号>_arm 手前の腕と武器・_torso 体・_legn 手前の脚・_legf 奥の脚・_guards と _guardl 短い盾と長い盾を構えた上半身・_punch ハードナックルで殴る上半身（表 PUNCH の順に横へ並べた物）。番号は src/sim.js の表 GHBODY。
  body.json：部品の左上の、床に立つ足の裏のまん中から見た置き場 [右, 下]（px）
弾：ghvul・ghsg（バルカン・ショットガンの弾。段ごと、右向き）、ghla（レーザーの始めの形と線の切り口。段ごと）、ghnap（ナパームの弾）、ghmuz（銃口の光）、ghcase（薬莢）
特殊武器の弾（段で形と色が替わる物は、名前に 2〜5）：ghsps（スパークショットの放電の粒 4 枚と、両端の光）、ghdcy（デコイ。本体・小さい光・大きい光）、ghrep（リペアフィールド。輪 3 枚・光・無し）、ghprl（パラライザー）・ghprz（刺さった後）、ghmis（ホーミングとポッド。右向き）、ghbaz（バズーカと後ろの炎。右向き。炎 2 枚と無しの 3 f の繰り返し）、ghring（その後ろに広がる煙の輪。8 f）、ghlob（グレネード。右向きから時計回りに 1 周する 22 f）、ghup・ghupm（アッパーバルカンの弾と、撃つ所の炎。上向き）、ghpuff（ホーミングの煙。12 f）、ghbnc・ghbnt（バウンスの球と、残る跡 8 f）、ghmina・ghminb（投げた地雷と、床で開いた形 24 f）、ghflam（火炎。16 f）、ghseek（シーカー。右向き）
足もとの土ぼこり：ghstep（着地とダッシュ。升の中の置き場のまま 3・4・7 f。煙と同じ字）
スプライトの絵の置き場は VRAM の $C000（バイト）。"""
import json, os
from PIL import Image
from gunhazard import SPECIAL, WRAM, Game
from valken_shots import ROOT, one, parse2
OUT = os.path.join(ROOT, 'sprites', 'gunhazard')
BODY = {1: 5, 2: 0, 3: 1, 4: 2, 5: 3}   # GHBODY の番号 → デバッグ画面の番号
WX, FLOOR = 78, 172   # 面 5-1 の始めの自機の横と、足の裏の縦（スプライトの座標）

# 殴る動きの絵：機体 → [(絵の番地, 部品のうち脚でない物)]。並びは GHBODY の swing の絵の番号
PUNCH = {1: [(0xE601, (0, 1, 3, 5)), (0xE699, (0, 1, 3, 5, 6)), (0xE6ED, (0, 1, 3, 5, 6)), (0xE648, (0, 1, 3, 5, 6))],
         2: [(p, (0, 1, 4, 7, 8)) for p in (0xDA41, 0xDAFE, 0xDAA3, 0xD9E6)],
         3: [(0xCCD3, (0, 1, 4, 5, 8)), (0xCD98, (0, 1, 4, 5, 8)), (0xCD39, (2, 3, 6, 7, 8)), (0xCC82, (0, 1, 4, 7))],
         4: [(0xBDBE, (0, 1, 4, 7))] + [(p, (0, 1, 4, 7, 8)) for p in (0xBE6A, 0xBF27, 0xBECC, 0xBE0F)],
         5: [(0xAECE, (0, 1, 4, 7)), (0xAF77, (2, 3, 4, 7)), (0xB02A, (2, 3, 4, 7, 8)), (0xB08C, (2, 3, 4, 7, 8)), (0xAFCF, (2, 3, 4, 7, 8)), (0xAF1F, (0, 1, 4, 7))]}


def tile(P, v, n=2):
    q = dict(P); q['vram'] = bytes(0x8000) + bytes(P['vram'][0xC000:0xE000]) + bytes(0x6000)
    return one(q, v, n)


def sprites(P, count):
    O = P['oam']
    for i in range(count):
        x, y, t, a = O[4 * i:4 * i + 4]; big = O[512 + i // 4] >> (2 * (i % 4)) & 2
        yield tile(P, t | a << 8, 4 if big else 2), x - WX, y - FLOOR


def join(parts):
    x0, y0 = min(p[1] for p in parts), min(p[2] for p in parts)
    im = Image.new('RGBA', (max(p[1] + p[0].width for p in parts) - x0, max(p[2] + p[0].height for p in parts) - y0))
    for q, x, y in parts: im.alpha_composite(q, (x - x0, y - y0))
    return im, [x0, y0]


def middle(im, n):
    """絵を n × n の紙のまん中へ"""
    o = Image.new('RGBA', (n, n)); b = im.getbbox(); q = im.crop(b); o.paste(q, ((n - q.width + 1) // 2, (n - q.height + 1) // 2)); return o


def strip(ims): return join([(im, i * im.width, 0) for i, im in enumerate(ims)])[0]


def scene(P, at, n, skip=()):
    """画面に出ている、特殊武器の色の組（1）の絵を全部重ねて、画面の点 at をまん中にした n × n の紙に置く。何枚かで 1 つになる炎と光に使う。skip：入れない絵の番号"""
    O, big = P['oam'], Image.new('RGBA', (512, 512))
    for i in reversed(range(128)):
        x, y, t, a = O[4 * i:4 * i + 4]; h = O[512 + i // 4] >> (2 * (i % 4)) & 3
        if a >> 1 & 7 == 1 and y < 224 and (t | (a & 1) << 8) not in skip: big.alpha_composite(tile(P, t | a << 8, 4 if h & 2 else 2), (x + (h & 1) * -256 + 128, y + 64))
    x, y = at[0] + 128 - n // 2, at[1] + 64 - n // 2; return big.crop((x, y, x + n, y + n))


def punches(g):
    """殴る上半身：1 枚 96 × 60 の紙に、床に立つ足の裏のまん中を (28, 56) に置く。絵の中身が VRAM に届くのは 1 f 遅れるので、続けて出ている終わりの f を撮る"""
    hand = SPECIAL.index('ハードナックル')
    for n, body in BODY.items():
        g.special(0, body=body, only=hand)(0); log = []; o = Image.new('RGBA', (96 * len(PUNCH[n]), 60))
        for f in range(26): g.e.step(['A'] if f < 4 else []); w = g.e.ram()[WRAM]; log.append((w[0xE08] | w[0xE09] << 8, g.e.save()))
        for k, (pic, ix) in enumerate(PUNCH[n]):
            f = max(f for f in range(1, 25) if log[f][0] == log[f - 1][0] == pic); S = list(sprites(parse2(log[f][1]), 9))
            for i in reversed(ix): o.alpha_composite(S[i][0], (96 * k + S[i][1] + 28, S[i][2] + 56))
        o.save(os.path.join(OUT, 'g%d_punch.png' % n))


def main():
    os.makedirs(OUT, exist_ok=True); g = Game(); at = {}
    save = lambda name, im: im.save(os.path.join(OUT, name + '.png'))
    for n, body in BODY.items():
        g.start(body, '5-1'); S = list(sprites(parse2(g.e.save()), 7))
        rows = dict(arm=(0, 1), torso=(3,), legn=(2,), legf=(4,)) if n == 1 else dict(arm=(0, 1), torso=(4,), legn=(2, 3), legf=(5, 6))   # ハービーG の脚は 16 px 角 1 枚
        for k, ix in rows.items(): im, at['g%d_%s' % (n, k)] = join([S[i] for i in ix]); save('g%d_%s' % (n, k), im)
    # 盾を構えた上半身（腕と武器・体・盾。脚は除く）：64 × 60 の紙に、床に立つ足の裏のまん中を (24, 56) に置く。s 短い盾、l 長い盾。部品の並びは機体で違う
    for n, ix in {1: (0, 1, 3, 4, 6, 7, 8), 2: (0, 1, 4, 7, 8, 9), 3: (2, 3, 6, 7, 8, 9), 4: (0, 1, 4, 7, 8, 9), 5: (0, 1, 4, 7, 8, 9)}.items():
        for size, no in (('s', 1), ('l', 2)):
            g.start(BODY[n], '5-1', shield=no)
            for f in range(25): g.e.step(['R'])
            S = list(sprites(parse2(g.e.save()), 10)); o = Image.new('RGBA', (64, 60))
            for i in reversed(ix[:len(ix) - (size == 's')]): o.alpha_composite(S[i][0], (S[i][1] + 24, S[i][2] + 56))
            save('g%d_guard%s' % (n, size), o)
    punches(g)
    shots = [[], []]; beam = []
    for lv in range(5):
        for kind in (0, 1, 2):
            g.start(0, '5-1', arm=(kind, lv)); P = None
            for f in range(4 if kind == 2 else 3): g.e.step(['Y'] if kind == 2 or f < 2 else [])
            P = parse2(g.e.save())
            if kind < 2: shots[kind].append(middle(tile(P, 0x288C), 16))
            else:
                ball, line = tile(P, 0x288A), tile(P, 0x288E); q = Image.new('RGBA', (9, 17)); q.paste(ball.crop((0, 0, 8, 16)), (0, 0)); q.paste(line.crop((8, 0, 9, 16)), (8, 0)); save('ghla%d' % (lv + 1), q)
            if (kind, lv) == (0, 0): save('ghcase', middle(tile(P, 0x226C), 16)); m = [tile(P, v) for v in (0x626E, 0x226E)]
    for k, name in enumerate(('ghvul', 'ghsg')):
        for lv, im in enumerate(shots[k]): save('%s%d' % (name, lv + 1), im)
    save('ghmuz', strip([m[0], m[1]] * 2))
    g.start(0, '5-1', arm=(3, 0))
    for f in range(19): g.e.step(['Y'] if f < 2 else [])
    P = parse2(g.e.save()); save('ghnap', tile(P, 0x22A2))
    json.dump(at, open(os.path.join(OUT, 'body.json'), 'w')); print(at)

    for lv in range(5): special(g, lv)


def special(g, lv):
    """特殊武器の弾を、武器の段 lv（0〜4）で。段 1 の絵は番号なし、上の段は、段 1 と違う絵だけを名前に段の番号を付けて置く（形も色も替わる。色の組は武器の記録の ＋20）"""
    path = lambda name, n: os.path.join(OUT, name + (str(n + 1) if n else '') + '.png')
    def save(name, im):
        if not lv or Image.open(path(name, 0)).convert('RGBA').tobytes() != im.convert('RGBA').tobytes(): im.save(path(name, lv))
    def at(hold, i, f):
        hold(i)
        for k in range(f): g.e.step(['A'] if k < 3 else [])
        return parse2(g.e.save())
    def four(q):   # 4 分の 1 の絵を、左右と上下に返して 1 つの円にする（紙のまん中が円の中心）
        im = Image.new('RGBA', (32, 32))
        for a in range(4): c = q.transpose(Image.FLIP_LEFT_RIGHT) if a & 1 else q; im.alpha_composite(c.transpose(Image.FLIP_TOP_BOTTOM) if a & 2 else c, (16 * (a & 1), 16 * (a >> 1)))
        return im
    hold = g.special(0, lv=lv); P = at(hold, 0, 5); save('ghmis', middle(tile(P, 0x2288), 16)); P = at(hold, 0, 13)
    save('ghpuff', strip([middle(tile(P, v), 16) for v in (0x22AA, 0x22AC, 0x22AE) for _ in range(4)]))
    save('ghstep', strip([tile(P, v) for v, n in ((0x22AA, 3), (0x22AC, 4), (0x22AE, 7)) for _ in range(n)]))
    P = at(hold, 3, 50); ball = Image.new('RGBA', (32, 32)); ball.alpha_composite(tile(P, 0x2280), (8, 8)); save('ghdcy', strip([ball, four(tile(P, 0x2284)), four(tile(P, 0x2282))]))
    def run(i, first, count, n, still=0, skip=()):   # 枠 i を撃って first f 目から count f の間を、弾の点（使っている弾の枠 $7E0800〜 の始めの物）をまん中に撮る。still：まん中を、始めの点のまま動かさない
        hold(i); out, mid = [], None
        for f in range(first + count):
            g.e.step(['A'] if f < 3 else []); w = g.e.ram()[WRAM]; u = lambda b: int(w[b]) | int(w[b + 1]) << 8
            if f < first: continue
            if not (still and mid): a = next(a for a in range(0x800, 0xE00, 0x40) if u(a)); mid = u(a + 0x16), u(a + 0x1A)
            out.append(scene(parse2(g.e.save()), mid, n, skip))
        return strip(out)
    P = at(hold, 2, 5); save('ghbaz', run(2, 4, 3, 80, skip=(0x82,))); puff, ring = tile(P, 0x2282), []
    for f in range(8):   # 後ろに広がる輪：同じ絵を上下に裏返した 2 つが、弾の ∓6 px から 1 px/f で離れる（$C4:3839・$C1:C601）
        im = Image.new('RGBA', (48, 48))
        for s, q in ((-1, puff), (1, puff.transpose(Image.FLIP_TOP_BOTTOM))): im.alpha_composite(q, (16, 16 + s * (6 + f)))
        ring.append(im)
    save('ghring', strip(ring))
    hold = g.special(1, lv=lv); P = at(hold, 0, 12); save('ghdrone', middle(tile(P, 0x2286), 16).transpose(Image.FLIP_LEFT_RIGHT)); save('ghdroneb', middle(tile(P, 0x228C), 8)); P = at(hold, 1, 5); turn = []
    for f in range(22):   # 1 周 256 で、1 f に 11.5 ずつ回る（$C1:BD53）。絵は 16 向き：上から右まで 5 枚と、その裏返し
        k = round(f * 16 / 22) % 16; q, r = divmod(k, 4); n = (4 - r, r, 4 - r, r)[q]; im = tile(P, 0x2280 + 2 * n)
        if q in (0, 1): im = im.transpose(Image.FLIP_TOP_BOTTOM) if k else im
        if q in (1, 2) and k != 4: im = im.transpose(Image.FLIP_LEFT_RIGHT)
        turn.append(im)
    save('ghlob', strip(turn)); P = at(hold, 3, 3); save('ghup', tile(P, 0x2280)); save('ghupm', run(3, 1, 6, 48, still=1, skip=(0x80,))); P = at(hold, 2, 12)
    save('ghbnc', middle(tile(P, 0x2288), 16)); save('ghbnt', strip([middle(tile(P, v), 16) for v in (0x2280, 0x2282, 0x2284, 0x2286) for _ in range(2)]))
    hold = g.special(2, lv=lv); P = at(hold, 2, 60); 
    def lie(v): im = Image.new('RGBA', (32, 32)); im.paste(tile(P, v), (8, 0)); return im   # 置き場は絵の下の端（床）
    save('ghmina', lie(0x2280)); save('ghminb', strip([lie(v) for v in (0x2286, 0x2288) for _ in range(12)])); save('ghflam', run(3, 2, 16, 48))
    rep = at(hold, 0, 12)
    save('ghrep', strip([four(tile(rep, v)) for v in (0x2282, 0x2284, 0x2286, 0x2280)] + [Image.new('RGBA', (32, 32))]))
    P = at(hold, 1, 4); save('ghsps', strip([tile(P, 0x2280 + 2 * i) for i in range(5)]))
    hold = g.special(3, lv=lv); save('ghseek', middle(tile(at(hold, 0, 5), 0x2284), 16)); save('ghprl', tile(at(hold, 1, 4), 0x2280)); save('ghprz', run(1, 30, 32, 48))   # 面に当たってからの光と火花（32 f の繰り返し）


if __name__ == '__main__': main()
