#!/usr/bin/env python3
"""ガンハザード面 1-1 の敵・車・人の絵と、話し手の顔を、原作の画面から取る。
  python3 romtools/gunhazard_stage.py units   → assets/original/sprites/gunhazard/gh….png（コマを横に並べた 1 枚。左向き。物の位置が紙の決まった点に来る）
  python3 romtools/gunhazard_stage.py cars    → ghcar.png（面 1-2 の街の車。右向き）
  python3 romtools/gunhazard_stage.py hurt    → faces/g_ark3.png
  python3 romtools/gunhazard_stage.py hill    → 面 1-3：ghshd.png（盾を持つ敵機）・ghman.png（歩兵）。このあと raised
  python3 romtools/gunhazard_stage.py raised  → 盾を構えた姿を ghshd.png・ghraid.png・ghldr.png の 7 コマ目に足す（先に ghelene.py）
  python3 romtools/gunhazard_stage.py ship    → ghtad.png（面 1-3 のタッドポール。ほかの敵の絵と同じ左向きに返す）・ghbomb.png（爆弾）
  python3 romtools/gunhazard_stage.py foot    → 機体を降りた人：ghal.png（アルベルト）・ghbren.png（ブレンダ）。先に romtools/scratch/verify/ghfoot.py で、面 1-5 の状態を作る
  python3 romtools/gunhazard_stage.py heli    → 面 3-2：ghheli.png（ヘリ）・ghlight.png（探照灯の光）・ghcall.png（呼ばれるロケット）・faces/g_yako.png。先に romtools/scratch/verify/ghheli.py
  python3 romtools/gunhazard_stage.py camp    → 面 3-3：ghmend.png（エミルの補給機）・ghemil.png（エミル）・faces/g_emil*.png。先に romtools/scratch/verify/ghcamp.py
  python3 romtools/gunhazard_stage.py city    → 面 3-5：ghmihail.png（少年）・ghpapa.png（父）・faces/g_mihail*.png・g_papa*.png。先に romtools/scratch/verify/ghcity.py
  python3 romtools/gunhazard_stage.py lair    → 面 8-1 の 2 回目：ghbsn.png（ビショップの新型）・ghlukd.png（倒れたルーク）・ghdock.png（輸送機の台）・ghruin23.png（監房の柱の跡）。先に romtools/scratch/verify/ghlair.py
  python3 romtools/gunhazard_stage.py mine    → 面 3-6 の罠：ghleap.png・ghtube.png・ghpel.png・ghroof.png・ghwall.png
  python3 romtools/gunhazard_stage.py lowgun  → 面 3-1：ghlow.png（背の低い砲撃機）・ghkeg.png（その砲弾）
  python3 romtools/gunhazard_stage.py dura    → 面 2-6：ghgru2.png（緑色の重い機体）
  python3 romtools/gunhazard_stage.py vent    → 面 2-5：ghquad.png（4 本足の機体）・ghgren.png（擲弾）・ghcan3.png（緑色の大砲の機体）・ghtank.png（戦車。大砲の向き 3 つ）・ghdisc.png・ghtmin.png（跳ねる弾と時限の地雷）・ghcore.png（制御装置）・faces/g_guc.png・g_guc2.png（ゲリラ隊長）。先に romtools/scratch/verify/ghvent.py と、面の地図 bg/gh_2-5c.png
  python3 romtools/gunhazard_stage.py atlas   → アトラスの面 11-4C：ghroot.png（綱の根元の球）
  python3 romtools/gunhazard_stage.py cell    → 面 1-5 の監房：ghdoor.png（扉）・ghlie.png（倒れた兵）・faces/g_albert3.png・g_brenda4.png
  python3 romtools/gunhazard_stage.py base    → 面 1-4：ghpres.png・ghgi.png・ghcap.png・faces/g_gi.png・g_trooper.png
  python3 romtools/gunhazard_stage.py wall    → 面 1-5c：ghgun.png（回る砲台。向き 16 コマ）・ghbig.png（重い機体）・ghhop.png（跳ぶ機体）・ghnade.png・ghshell.png（弾）・ghcrate.png・ghcase1.png・ghcan.png（箱と缶）・ghship.png（輸送機）。先に romtools/scratch/verify/ghwall.py
  python3 romtools/gunhazard_stage.py sankt   → 面 2-1：ghraid.png（奇襲の敵）・ghrand.png（ランドルフ）・ghgi2.png（門番とクラーク）・faces/g_albert5.png・g_gi2.png・g_randolph.png・g_clark.png。先に romtools/scratch/verify/ghsankt.py
  python3 romtools/gunhazard_stage.py osten   → 面 2-4：ghvil.png（村人）・ghpod.png（毒ガスの容器）・ghgas.png（毒ガスの模様。点の色は、画面から引く量）・faces/g_vil….png・g_mask.png。先に romtools/scratch/verify/ghosten.py
  python3 romtools/gunhazard_stage.py items   → ghitem.png（箱から出る 7 種の品）
  python3 romtools/gunhazard_stage.py quay    → 面 1-1 の襲撃：ghcru.png（巡航ミサイル）・ghlimo.png（大統領の車）・ghsec.png（付きの者）・ghember.png（火の粉）
  python3 romtools/gunhazard_stage.py sun     → ghsun.png（面 1-2 の太陽と、レンズに入る光）
  python3 romtools/gunhazard_stage.py dusk    → ghdusk.png（面 4-2 の夕日の光）。先に romtools/scratch/verify/ghbarak.py
  python3 romtools/gunhazard_stage.py lamp    → ghbeam.png（面 4-5c の、上から差す灯）。先に romtools/scratch/verify/ghcore.py
  python3 romtools/gunhazard_stage.py ray     → ghray.png（面 2-1 の光の帯。先に ghsankt.py）
  python3 romtools/gunhazard_stage.py horn    → 面 2-3：ghmine.png（地雷）・ghcase2.png（箱）・ghcard.png（ID カードの箱）・ghcan2.png（大砲の機体）・ghcsh.png・ghbit.png（割れる砲弾と、割れた弾）。先に romtools/scratch/verify/ghhorn.py
  python3 romtools/gunhazard_stage.py brenda  → faces/g_brenda….png
  python3 romtools/gunhazard_stage.py faces   → assets/original/sprites/faces/g_….png
  python3 romtools/gunhazard_stage.py home    → 面 5-6：ghlav.png（政府軍の可変機）・ghgen.png の 7〜10 コマ目・faces/g_linker*.png・g_pilot.png・g_genos2.png・g_albert6.png。先に romtools/scratch/verify/ghhome.py
  python3 romtools/gunhazard_stage.py base    → 面 5-4：ghgun2.png（色違いの砲台）。先に romtools/scratch/verify/ghbase.py
  python3 romtools/gunhazard_stage.py capital → 面 5-8：ghbru.png（殴る機体）と、アーク・ジェノス・フェルダー・ルークの顔。先に romtools/scratch/verify/ghcap.py
  python3 romtools/gunhazard_stage.py palace  → 面 5-7：ghgrd.png（官邸の守備隊の機体）・ghfake.png（偽の大統領）・ghfel.png（フェルダー）・ghsol.png（官邸の兵）と、その顔。先に romtools/scratch/verify/ghpal.py
  python3 romtools/gunhazard_stage.py den → 面 6-3 の地下の基地：ghrok.png（肩にロケット砲の機体）。先に romtools/scratch/verify/ghden.py
  python3 romtools/gunhazard_stage.py crash B2AA・B056・face、続けて slug → 面 6-1：ghchf.png（隊長機）・ghjun.png（迷彩の機体）・隊長の顔・ghslug.png（大砲の弾）
  python3 romtools/gunhazard_stage.py wood     → 面 6-2：ghbom.png（自爆する機体）と、副首相・パイロットの顔。先に romtools/scratch/verify/ghcrash.py
  python3 romtools/gunhazard_stage.py command → 面 5-5：ghslp.png・ghslh.png（スレイプニルと、その頭）・ghcol.png（機体を降りたアーク）。先に romtools/scratch/verify/ghcommand.py
このあと tools/add_gunhazard_art.py と tools/add_faces_art.py が art.json に入れる。
物の枠は $0E00 から 0x40 おき（+16 横・+1A 縦、画面の px）。絵の置き場は VRAM の $C000（バイト）。"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

import bg
from gunhazard import WRAM, Game, data
from gunhazard_map import ROUTE, cam, guard, right, tap
from snesgfx import obj_list, parse2, render2, rgb555
from valken_shots import ROOT

VAN, FRIEND, ARK, FOE, BOX = 0x0E80, 0x0EC0, 0x0F40, 0x0F80, 0x1180   # 枠：トレーラー・レロス・アーク・緑の敵機・壊せる箱
SIZE = {'ghvan': 84, 'ghleros': 48, 'gharc': 80, 'ghfoe': 48, 'ghbox': 48}   # 紙の一辺（px）。物の位置がまん中
# [道の始めからのフレーム, 枠, 名前, 左右を返すか]。コマは並べた順
PICK = [(7032, VAN, 'ghvan', 0), (1980, FRIEND, 'ghleros', 0), (728, BOX, 'ghbox', 0),
        *((f, FOE, 'ghfoe', 1) for f in (4008, 4026, 4038, 4044, 4098, 4002)),                       # 立ち・歩き 3 枚・ダッシュ・着地
        *((f, ARK, 'gharc', 0) for f in (3000, 2994, 2964, 2988, 3546, 3570, 3624, 3684, 3996))]     # 立ち・歩き 3 枚・ダッシュ・上がる・飛ぶ 2 枚・向き替え


DECK = 176   # 面 1-1 の床の高さ（地図の縦 px）


def units():
    g = Game(); g.start(0, '1-1'); e, F, out, full = g.e, 0, {}, [0]; want = {q[0] for q in PICK}
    for _, n, keys, _ in ROUTE['1-1']:
        for f in range(n):
            e.step(keys(f)); F += 1; guard(e, full)
            if F not in want: continue
            P, w = parse2(e.save()), e.ram()[WRAM]; im = Image.fromarray(render2(P, 3, 0x6000)); at = lambda a: int(np.frombuffer(w[a:a + 2], '<i2')[0])
            for q, slot, name, flip in PICK:
                if q != F: continue
                n2 = SIZE[name] // 2; x, y = at(slot + 0x16), at(slot + 0x1A); c = im.crop((x - n2, y - n2, x + n2, y + n2)); c.paste((0, 0, 0, 0), (0, min(2 * n2, n2 + DECK - cam(w)[1] - y), 2 * n2, 2 * n2)); c = alone(c)   # 甲板より下は岸壁の波の絵。離れた点は、ほかの物の絵
                out[q, name] = c.transpose(Image.FLIP_LEFT_RIGHT) if flip else c
            if F >= max(want): break
    for name in SIZE: fr = [out[q, n] for q, _, n, _ in PICK if n == name]; o = Image.new('RGBA', (len(fr) * fr[0].width, fr[0].height)); [o.paste(q, (i * q.width, 0)) for i, q in enumerate(fr)]; o.save(os.path.join(ROOT, 'sprites', 'gunhazard', name + '.png')); print(name, len(fr), 'コマ', fr[0].size)


WHO = {'leros': 0, 'albert': 2, 'albert2': 10, 'president': 21, 'ark': 25, 'ark2': 35}   # 話し手 → その顔が出る頁（下の頁の数え方で）


def faces():
    """会話の窓の文字が 14 f 替わらなければ 1 頁と数え、A で送りながら右端まで歩く"""
    g = Game(); g.start(0, '1-1'); e, full, last, still, n = g.e, [0], None, 0, -1; done = None
    for f in range(5000):
        im = np.array(e.img())[:224, :256].astype(int); text = im[172:216, 52:230].max(2) > 200; q = im[172:216, 60:230]
        still = still + 1 if last is not None and (text == last).all() else 0; last = text
        if still == 14 and text.sum() > 30 and ((q[..., 0] < 24) & (q[..., 1] > 20) & (q[..., 1] < 64) & (q[..., 2] < 48)).mean() > .5 and (done is None or (text != done).any()):
            n += 1; done = text
            for name, k in WHO.items():
                if k == n: Image.fromarray(im[175:215, 16:48].astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', 'g_%s.png' % name)); print(name, f)
        w = e.ram()[WRAM]; ark = w[ARK + 4] == 0xCE or f > 4000 and w[ARK]
        go = [] if f <= 620 else ['LEFT'] + ['B'] * (f % 100 < 45) if ark else ['RIGHT'] + ['Y'] * (f % 60 < 30) + ['B'] * (f % 130 < 40)
        e.step((['A'] if still >= 14 and f % 6 < 2 else []) + go); guard(e, full)


# 面 1-2 の街の車：会話を送ったあと右へ歩くだけの道で [フレーム, 枠]。コマは赤・青・黄・踏切の柵（どれも当たりは無く、通り抜けられる）
CARS, CAR, TALK = ((330, 0x1180), (540, 0x1140), (1290, 0x1180), (990, 0x1140)), 24, 385


def cars():
    g = Game(); g.start(0, '1-2', wait=1); e, full, out = g.e, [0], {}
    for f in range(1, max(q[0] for q in CARS) + 1):
        e.step(['RIGHT'] * (f > 300) + (tap(f) if f < TALK else [])); guard(e, full)
        for q, slot in CARS:
            if q != f: continue
            P, w = parse2(e.save()), e.ram()[WRAM]; x, y = (int(np.frombuffer(w[slot + a:slot + a + 2], '<i2')[0]) for a in (0x16, 0x1A))
            out[q] = Image.fromarray(render2(P, 3, 0x6000)).crop((x - CAR, y - CAR, x + CAR, y + CAR))
    o = Image.new('RGBA', (2 * CAR * len(CARS), 2 * CAR)); [o.paste(out[q], (i * 2 * CAR, 0)) for i, (q, _) in enumerate(CARS)]; o.save(os.path.join(ROOT, 'sprites', 'gunhazard', 'ghcar.png')); print('ghcar', o.size)


HURT = 6   # アークの傷ついた顔が出る頁（下の数え方で）


def hurt():
    """傷ついたアークの顔 ark3：面 1-2 の終わりの戦いで、アークの耐久を 0 にした後の頁。通信の乱れの線が毎フレーム動くので、点ごとに中央の値を取る"""
    g = Game(); g.start(0, '1-2', wait=1); e, full, last, still, page, hit, seen = g.e, [0], None, 0, 0, False, []
    for f in range(9000):
        w = e.ram()[WRAM]; hp = w[ARK + 0x24] + 256 * w[ARK + 0x25]; im = np.array(e.img())[:224, :256]; q = im[172:216, 60:230].astype(int)
        window = ((q[..., 0] < 24) & (q[..., 1] > 20) & (q[..., 1] < 64) & (q[..., 2] < 48)).mean() > .5; text = q.max(2) > 200
        still = still + 1 if window and last is not None and (text == last).all() else 0; last = text
        if not hit and hp == 40 and not window: e.data.memory.assign(0x7E0000 + ARK + 0x24, '|u1', 0); hit = True
        if hit and still == 14: page += 1
        if page == HURT and still > 14: seen.append(im[175:215, 16:48])
        if len(seen) == 40: Image.fromarray(np.median(seen, axis=0).astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', 'g_ark3.png')); print('ark3', f); return
        send = still > 14 and f % 6 < 3 and page != HURT
        e.step(['A'] * send if window else right(f) if not hit and hp != 40 else []); guard(e, full)


# 面 1-3：撃たずに右へ進み、盾の機体が近くに居る間は止まる道で [フレーム, 枠]。コマは立ち・歩き 3 枚・ダッシュ・宙（どちらも左向き）
SHIELD, MEN = [(2120, 0xF80), (1970, 0xF80), (1980, 0xF80), (1985, 0xF80), (1795, 0xF80), (1790, 0xF80)], [(1000, 0xF80), (995, 0xF80), (1055, 0xF80), (460, 0xF80)]
SHIP, BOMB = 0xF40, (7090, (146, 45), 20)   # 爆弾が横を向くフレームと、その左上、紙の一辺の半分
OUT = os.path.join(ROOT, 'sprites', 'gunhazard')
word = lambda w, a: int(np.frombuffer(bytes(w[a:a + 2]), '<i2')[0])


def paper(frames, name): o = Image.new('RGBA', (sum(q.width for q in frames), frames[0].height)); [o.paste(q, (i * q.width, 0)) for i, q in enumerate(frames)]; o.save(os.path.join(OUT, name + '.png')); print(name, o.size)


def joined(op):
    """まん中にいちばん近い点から、つながった所だけ（よその物や煙を落とす）"""
    H, W = op.shape; body, at = np.zeros_like(op), np.argwhere(op); todo = [tuple(at[np.abs(at - [H // 2, W // 2]).sum(1).argmin()])]
    while todo:
        v, u = todo.pop()
        if 0 <= v < H and 0 <= u < W and op[v, u] and not body[v, u]: body[v, u] = True; todo += [(v + a, u + b) for a in (-1, 0, 1) for b in (-1, 0, 1)]
    return body


def alone(im): a = np.array(im); a[~joined(a[..., 3] > 0)] = 0; return Image.fromarray(a)


def hill():
    g = Game(); g.start(0, '1-3', 30); e, full, out = g.e, [0], {}
    for f in range(1, 2200):
        w = e.ram()[WRAM]; near = any((w[a] or w[a + 1]) and w[a + 5] == 0xA8 and w[a + 7] == 0 and word(w, a + 0x24) == 47 and abs(word(w, a + 0x16) - word(w, 0xE16)) < 230 for a in (0xF80, 0xFC0))
        e.step(tap(f) if f < 300 else [] if near and f <= 2000 else ['LEFT'] if near and f % 300 < 60 else ['RIGHT'] if near and f % 300 < 120 else [] if near else [q for q in right(f) if q != 'Y']); guard(e, full); w = e.ram()[WRAM]
        for q, n in ((q, n) for n, L in ((40, SHIELD), (16, MEN)) for q in L):
            if q[0] == f: x, y = word(w, q[1] + 0x16), word(w, q[1] + 0x1A); out[q, n] = Image.fromarray(render2(parse2(e.save()), 3, 0x6000)).crop((x - n, y - n, x + n, y + n))
    paper([alone(out[q, 40]) for q in SHIELD], 'ghshd'); paper([alone(out[q, 16]) for q in MEN], 'ghman')


def ship():
    """タッドポールは背景の面で描かれる。画面から奥の景色（BG2）と違う点を拾い、上下に動く間の何枚もを、物の位置をそろえて重ねる。紙は正方形（コマの幅は紙の高さと同じ決まり）"""
    g = Game(); g.start(0, '1-3', 30); e, full, H, W = g.e, [0], 240, 240; val, op = np.zeros((H, W, 3), np.uint8), np.zeros((H, W), bool)
    for f in range(1, BOMB[0] + 1):
        t = f // 140 % 2; e.step(right(f) if f <= 6218 else (['RIGHT'] if t else ['LEFT']) * (f % 140 < 70)); guard(e, full); w = e.ram()[WRAM]; x, y = word(w, SHIP + 0x16), word(w, SHIP + 0x1A)
        if f <= 3050 or f >= 3700 or f % 7 or y < 40: continue
        s = e.save(); scr = np.array(e.img())[:224, :256, :3]; r = bg.regs(bg.blocks(s)['PPU'])[0][1]; far = bg.bgmap(s, 1)[0][np.ix_((np.arange(224) + r['v'] + 1) % 256, (np.arange(256) + r['h']) % 256)][..., :3]
        new = (np.abs(scr.astype(int) - far).max(2) > 8) & (render2(parse2(s), 3, 0x6000)[..., 3] == 0); v, u = np.nonzero(new[24:160, 8:248]); v, u = v + 24, u + 8; V, U = v - y + H // 2, u - x + W // 2; ok = (V >= 0) & (V < H) & (U >= 0) & (U < W)
        op[V[ok], U[ok]] = True; val[V[ok], U[ok]] = scr[v[ok], u[ok]]
    paper([Image.fromarray(np.dstack([val, joined(op) * np.uint8(255)])).transpose(Image.FLIP_LEFT_RIGHT)], 'ghtad')
    (x, y), n = BOMB[1:]; paper([Image.fromarray(render2(parse2(e.save()), 3, 0x6000)).crop((x - 4, y - 13, x - 4 + 2 * n, y - 13 + 2 * n))], 'ghbomb')


# 機体を降りた人：[状態, 押し続ける釦, 何フレーム目, 枠, 左右を返すか]。コマは、立つ・歩く 4 枚・しゃがむ・上がる・落ちる・構える・宙で構える（左向き）。ブレンダは原作でしゃがまず跳ばないので、立つ・歩くコマで埋める
MAN, BREN = 0xE40, 0x11C0
FOOT = {'ghal': [('gun', [], 6, MAN, 1), *(('down', ['LEFT'], t, MAN, 0) for t in (4, 12, 20, 28)), ('cell', ['DOWN'], 12, MAN, 1), ('cell', ['B'], 8, MAN, 1), ('cell', 'hop', 40, MAN, 1), ('gun', ['Y'], 12, MAN, 1), ('gun', ['B', 'Y'], 12, MAN, 1)],
        'ghbren': [('down', ['RIGHT'], t, BREN, 1) for t in (80, 64, 72, 80, 72, 80, 64, 64, 56, 56)]}


def foot():
    g = Game(); g.start(0, '1-1', 1); e = g.e
    for name, L in FOOT.items():
        out = []
        for st, keys, at, slot, flip in L:
            e.load(open(f'/tmp/ghfoot_{st}.st', 'rb').read())
            for t in range(at + 1): e.step(['B'] * (t < 4) if keys == 'hop' else keys)
            w = e.ram()[WRAM]; x, y = word(w, slot + 0x16), word(w, slot + 0x1A); im = alone(Image.fromarray(render2(parse2(e.save()), 3, 0x6000)).crop((x - 16, y - 16, x + 16, y + 16))); out.append(im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im)
        paper(out, name)


def cell():
    """監房：扉（閉じた絵。壊れた後の絵は地図に入っている）と、扉と一緒に倒れた兵と、会話の顔 2 つ。先に ghfoot.py"""
    from gunhazard_field import field
    paper([Image.fromarray(field('/tmp/ghfoot_cell.st')[0]).crop((168, 89, 232, 153))], 'ghdoor')
    g = Game(); g.start(0, '1-1', 1); e = g.e; e.load(open('/tmp/ghfoot_gun.st', 'rb').read()); e.step([]); w = e.ram()[WRAM]; x, y = word(w, 0x1200 + 0x16), word(w, 0x1200 + 0x1A)
    paper([alone(Image.fromarray(render2(parse2(e.save()), 3, 0x6000)).crop((x - 16, y - 16, x + 16, y + 16)))], 'ghlie')
    e.load(open('/tmp/ghfoot_cell.st', 'rb').read()); [e.step(['LEFT'] * (f < 400) + tap(f)) for f in range(5341)]   # 会話を送り終え、ブレンダが爆弾を投げた 1 枚
    paper([alone(Image.fromarray(render2(parse2(e.save()), 3, 0x6000)).crop((120, 74, 136, 90)))], 'ghstick')
    e.load(open('/tmp/ghfoot_cell.st', 'rb').read()); [e.step(['LEFT']) for _ in range(400)]; last, still, page, f = None, 0, 0, 0
    SHOW = {6: 'brenda4', 21: 'albert3'}
    while page < 21:   # 文字のある頁を数える。6 頁目が「うまく　アークに近づこうと」、21 頁目が「なにっ？」
        im = np.array(e.img())[:224, :256].astype(int); text = im[172:216, 52:230].max(2) > 200; still = still + 1 if last is not None and (text == last).all() else 0; last = text
        if still == 14 and text.sum() > 30:
            page += 1
            if page in SHOW: Image.fromarray(im[175:215, 16:48].astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{SHOW[page]}.png'))
        e.step(['A'] if still >= 14 and f % 6 < 2 else []); f += 1


TALKS = lambda f: ['A'] * (f % 40 < 3)
BASE = {'ghpres': (0x11C0, 16, [('s2', TALKS, 1301), ('s2', TALKS, 1427), ('s2', TALKS, 1437), ('s2', TALKS, 1445), ('s14', None, 60)]),   # 大統領：立つ・歩く 3 枚（右向きなので返す）・ひざまずく
        'ghgi': (0x1200, 16, [('s9', 'down', t) for t in (319, 322, 327)]),   # 基地の兵：歩く 3 枚（始めの 1 枚を、立つ姿にも使う）
        'ghcap': (0xF80, 24, [('s14', None, t) for t in (105, 98, 101, 103)])}   # 大統領を捕らえた機体：立つ・歩く 3 枚


def base():
    """面 1-4 の人と機体と、兵 2 人の顔。先に ghfoot.py と ghgi.py"""
    g = Game(); g.start(0, '1-1', 1); e = g.e
    def run(st, keys, n):
        e.load(open(f'/tmp/ghfoot_{st}.st', 'rb').read())
        for f in range(n + 1): e.step((['DOWN'] + ['B'] * (f % 60 < 8)) if keys == 'down' else keys(f) if keys else [])
        return e.ram()[WRAM]
    for name, (a, n, L) in BASE.items():
        P = []
        for q in L: w = run(*q); x, y = word(w, a + 0x16), word(w, a + 0x1A); P.append(alone(Image.fromarray(render2(parse2(e.save()), 3, 0x6000)).crop((x - n, y - n, x + n, y + n))))
        paper([p.transpose(Image.FLIP_LEFT_RIGHT) if q[0] == 's2' else p for p, q in zip(P, L)], name)
    e.load(open('/tmp/ghfoot_shot.st', 'rb').read()); w = e.ram()[WRAM]; x, y = word(w, 0xD96), word(w, 0xD9A); paper([alone(Image.fromarray(render2(parse2(e.save()), 3, 0x6000)).crop((x - 8, y - 8, x + 8, y + 8)))], 'ghtrc')   # 兵を撃つ弾（ghgi.py が状態を書く）
    for name, q in {'gi': ('s9', 'down', 400), 'trooper': ('s14', TALKS, 540)}.items():   # 顔は、窓の継ぎ目の行が毎 f 動くので、続く 9 枚のまん中の値を取る
        run(*q); F = []
        for _ in range(9): e.step([]); F.append(np.array(e.img())[175:215, 16:48])
        Image.fromarray(np.median(F, 0).astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{name}.png'))


WALL = {'ghbig': (24, [('big', 0xF80, 88, 0), ('big', 0xF80, 98, 0)]),   # 重い機体：立つ・撃つ（左手を伸ばす）
        'ghhop': (24, [('hop', 0xF40, t, m) for t, m in ((80, 0), (288, 1), (336, 1), (192, 0), (16, 0), (32, 0))]),   # 立つ・歩く 3 枚・宙 2 枚
        'ghcrate': (24, [('crate', 0x1140, 10, 0)]), 'ghcase1': (24, [('box', 0x1100, 20, 0)]), 'ghcan': (24, [('can', 0x1180, 8, 0)])}
GUNS = [('gun', 0x1140, 60, range(80, 180)), ('low', 0x1140, 30, range(-52, 52))]   # 天井の砲台と床の砲台：[状態, 枠, 右へ進む f, 向けられる向き（上から時計回り、1 周 256）]
SHIP6 = (2301, 368, 240, 2425)   # 輸送機の前で画面が止まる所・床・紙の一辺・機首の横
AIM = (0x37, 0x3C)   # 今の向きと、目当ての向き


def guns(e, shot, L, name):
    """回る砲台の向き 16 コマ。L：[状態の名前, 枠, 向けられる向き（上から時計回り、1 周 256）, 状態を読む係]"""
    gun = {}
    for st, a, turn, load in L:
        load(); s = e.save()
        for k in range(16):   # コマ k は、真下から反時計回りに 22.5° ずつ
            v = (128 - 16 * k) % 256
            if v not in {q % 256 for q in turn}: continue
            e.load(s)
            for _ in range(4): [e.data.memory.assign(0x7E0000 + a + q, '|u1', v) for q in AIM]; e.step([])
            gun[k] = alone(shot(a, 64))
    for k in (9, 10, 11): gun[k] = gun[16 - k].transpose(Image.FLIP_LEFT_RIGHT)   # 左上は自機が重なるので、右上を返す
    gun[4] = gun[0].rotate(90); gun[12] = gun[4].transpose(Image.FLIP_LEFT_RIGHT)   # 真横：真下の絵を回す（天井の砲台は向かない）
    paper([gun[k] for k in range(16)], name)


def wall():
    g = Game(); g.start(0, '1-1', 1); e = g.e
    def shot(a, n, dy=0): w = e.ram()[WRAM]; x, y = word(w, a + 0x16) + 192, word(w, a + 0x1A) + 192 + dy; im = Image.new('RGBA', (640, 640)); im.paste(Image.fromarray(render2(parse2(e.save()), 3, 0x6000)), (192, 192)); return im.crop((x - n, y - n, x + n, y + n))
    def load(st, n, keys=()): e.load(open(f'/tmp/ghwall_{st}.st', 'rb').read()); [e.step(list(keys)) for _ in range(n)]
    for name, (n, L) in WALL.items():
        P = []
        for st, a, t, flip in L: load(st, t); q = alone(shot(a, n)); P.append(q.transpose(Image.FLIP_LEFT_RIGHT) if flip else q)
        paper(P, name)
    guns(e, shot, [(st, a, turn, lambda st=st, n=n: load(st, n, ['RIGHT'])) for st, a, n, turn in GUNS], 'ghgun')
    for name, st, t in (('ghshell', 'gun', 20), ('ghnade', 'big', 110)): load(st, t); q = alone(shot(0xBC0, 16)); x0, y0, x1, y1 = q.getbbox(); x, y = (x0 + x1) // 2 - 12, (y0 + y1) // 2 - 12; paper([q.crop((x, y, x + 24, y + 24))], name)
    # 輸送機は背景の面なので、画面が横に止まっている間の何枚もから、奥の景色・機体と人・床を除いて重ねる
    load('hop', 0); f, (L, floor, side, left), seen = 2060, SHIP6, []
    while f < 2225:
        w = e.ram()[WRAM]; e.data.memory.assign(0x7E0E24, '<u2', 480); e.step(right(f) + (tap(f) if f % 3 else [])); f += 1; w = e.ram()[WRAM]; c = cam(w)
        if c[0] != L: continue
        s = e.save(); scr = np.array(e.img())[24:216, 8:248, :3]; r = bg.regs(bg.blocks(s)['PPU'])[0][1]; far = bg.bgmap(s, 1)[0][np.ix_((np.arange(24, 216) + r['v'] + 1) % 256, (np.arange(8, 248) + r['h']) % 256)][..., :3]
        q = np.full((side, side, 4), -1, np.int16); V = np.arange(24, 216) + c[1] - floor + side; ok = (V >= 0) & (V < side); q[V[ok]] = np.dstack([scr, 255 * (np.abs(scr.astype(int) - far).max(2) > 8)])[ok]; seen.append(q)
    seen = np.ma.masked_less(seen, 0); im = np.ma.median(seen, axis=0).filled(0).astype(np.uint8); im[..., 3] = np.where(im[..., 3] > 127, 255, 0); im[:, :left - L - 8] = 0
    q = Image.fromarray(np.pad(joined(im[..., 3] > 0) * np.uint8(255), 1)).copy(); ImageDraw.floodfill(q, (0, 0), 128); im[..., 3] = np.where(np.array(q)[1:-1, 1:-1] == 128, 0, 255); im[im[..., 3] == 0] = 0   # 奥の景色と同じ色の点は、囲まれていれば機体の内
    paper([Image.fromarray(im)], 'ghship')


BRENDA = {5: 'brenda2', 13: 'brenda', 37: 'brenda3'}   # 会話の頁 → 顔（叫ぶ・横顔・正面）


def brenda():
    """頁が止まるまで待ってから A で送る。通信の乱れの線が動くので、待つ間の中央の値を取る"""
    g = Game(); g.start(0, '1-3', wait=1); e, full, old, page, f = g.e, [0], None, 0, 0
    while page < max(BRENDA):
        im = np.array(e.img())[168:224, 8:248].astype(int)
        if (np.abs(im[3:50, 60:230] - [0, 33, 16]).sum(2) < 40).mean() <= .45: [e.step(['RIGHT'] + ['Y'] * (f % 90 < 50) + ['B'] * (f % 130 < 40)) for _ in range(10)]; f += 10; guard(e, full); continue
        seen = []
        for _ in range(50): e.step([]); seen.append(np.array(e.img())[175:215, 16:48])
        c = np.array(e.img())[168:224, 8:248]
        if old is None or (c != old).mean() > .01: page += 1
        old = c; f += 59; [e.step(['A']) for _ in range(3)]; [e.step([]) for _ in range(6)]
        if page in BRENDA: Image.fromarray(np.median(seen, axis=0).astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{BRENDA[page]}.png'))


RAID = (0xF40, 32, (256, 219, 221, 227, 114, 285))   # 奇襲の敵：立つ・歩く 3 枚・斜め下と斜め上へ構える（状態 raid からのフレーム。右を向いているので返す）
MEN = {'ghrand': (0x11C0, (0, 840, 842, 850)), 'ghgi2': (0x1200, (752, 769, 774))}   # ランドルフ（立つ・走る 3 枚）と、クラーク（走る 3 枚。立つ姿は同じ絵の門番から）
SANKT = {'gi2': 16, 'randolph': 19, 'clark': 39, 'albert5': 40}   # 会話の頁 → 顔


def sankt():
    """面 2-1 の敵と、門番・クラーク・ランドルフと、会話の顔。先に ghsankt.py"""
    g = Game(); g.start(0, '1-1', 1); e = g.e; a, n, at = RAID; out = {}
    def shot(a, n): w = e.ram()[WRAM]; x, y = word(w, a + 0x16), word(w, a + 0x1A); return alone(Image.fromarray(render2(parse2(e.save()), 3, 0x6000)).crop((x - n, y - n, x + n, y + n)))
    e.load(open('/tmp/ghsankt_raid.st', 'rb').read()); e.step([])
    for f in range(max(at) + 1):   # 自機を左右へ歩かせ、敵に追わせる
        e.step((['LEFT'] if f % 240 < 90 else ['RIGHT'] if f % 240 < 180 else []) + ['B'] * (f % 120 < 25))
        if word(e.ram()[WRAM], 0xE24) < 900: e.data.memory.assign(0x7E0E24, '<u2', 7000)
        if f in at: out[f] = shot(a, n).transpose(Image.FLIP_LEFT_RIGHT)
    paper([out[f] for f in at], 'ghraid'); men = {}
    e.load(open('/tmp/ghsankt_men.st', 'rb').read()); e.step([])
    for f in range(46): e.step(['RIGHT'] if f < 30 else ['A'] * (f % 30 < 3))
    men['ghgi2'] = [shot(0x11C0, 16)]
    e.load(open('/tmp/ghsankt_raid.st', 'rb').read()); e.step([])
    for f in range(851):   # 会話が済むと、2 人は右の扉へ走る。敵は消しておく
        for q in (0xF40, 0xF80): e.data.memory.assign(0x7E0000 + q, '<u2', 0)
        e.step(['LEFT'] if f < 55 else [])
        for name, (a, L) in MEN.items():
            if f in L: men.setdefault(name, []).append(shot(a, 16) if f else shot(a, 16).transpose(Image.FLIP_LEFT_RIGHT))
    for name, L in men.items(): paper(L, name)
    P = np.load('/tmp/ghsankt_talk.npy')
    for k, i in SANKT.items(): Image.fromarray(P[i - 1][7:47, 16:48]).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{k}.png'))


VIL = [('ph8', 0x1200, (988, 980, 984, 993)), ('ph12', 0x1240, (578, 620))]   # 村人：立つ・歩く 3 枚・倒れる・倒れた姿（左を向いている）
POD = (0, 12, 18, 24, 33)   # 容器：閉じた姿から、ふたが上がって噴き出すまで（状態 ph12 からのフレーム）
GAS = (0x5400, 0x3000, {1: (3, 7, 2), 2: (1, 6, 1), 3: (0, 5, 0)}, 9, 144)   # ガスの面：並びと絵の番地（語）、色の番号 → 画面から引く量（32 段階。空の色の変わり方から。照合で全点一致）、使う行
OSTEN = {'vil': 32, 'vil2': 24, 'vil3': 44, 'vil4': 47, 'vil5': 49, 'mask': 60}   # 会話の頁 → 顔（ひげ・ひげの叫び・茶のひげ・黒い髪・老人・ガスマスク）


def osten():
    """面 2-4 の村人と容器と、会話の顔。先に ghosten.py"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play, two
    p = Play('/tmp/ghosten_ph8.st', 'ghosten_art'); p.save = lambda *a: None; face = lambda q, k: Image.fromarray(q[7:47, 16:48]).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{k}.png'))
    def shots(st, slot, at, n, keys):
        p.e.load(open(f'/tmp/ghosten_{st}.st', 'rb').read()); p.e.step([]); out = []
        for f in range(max(at) + 1):
            k = p.talk(); p.step(k if k is not None else keys + ['B'] * (f % 130 < 40 and bool(keys)))
            if two(p.w(), 0xE64) < 60: p.put(0xE64, 200)   # 降りた人の耐久
            if f in at: x, y = (two(p.w(), slot + a) for a in (0x16, 0x1A)); im = Image.new('RGBA', (400, 400)); im.paste(Image.fromarray(render2(parse2(p.e.save()), 3, 0x6000)), (72, 72)); out.append(im.crop((x - n + 72, y - n + 72, x + n + 72, y + n + 72)))
        return [out[sorted(at).index(f)] for f in at]
    paper([alone(q) for st, slot, at in VIL for q in shots(st, slot, at, 16, ['RIGHT'] if st == 'ph8' else ['LEFT'])], 'ghvil')
    face(p.pages[-1][0], 'vil6')   # 苦しむ村人。容器の前から戻る道の、始めの会話
    paper(shots('ph12', 0x1180, POD, 40, []), 'ghpod')
    for _ in range(300): p.step(p.talk() or [])   # 模様の絵が全部送られるまで
    b = bg.blocks(p.e.save()); v = np.frombuffer(b['VRA'], np.uint8)[GAS[0] * 2:][:0x800].reshape(32, 32, 2).astype(int); e = v[..., 0] | v[..., 1] << 8; out = np.zeros((256, 64, 4), np.uint8)   # 横 64 px でくり返す
    for y, x in np.ndindex(32, 8):
        t = bg.tile2(b['VRA'], (GAS[1] + (e[y, x] & 0x3FF) * 8) * 2)[::-1 if e[y, x] & 0x8000 else 1, ::-1 if e[y, x] & 0x4000 else 1]
        for i, c in GAS[2].items(): out[y * 8:y * 8 + 8, x * 8:x * 8 + 8][t == i] = (*(8 * q for q in c), 255)
    Image.fromarray(out[GAS[3]:GAS[4]]).save(os.path.join(OUT, 'ghgas.png'))
    P = np.load('/tmp/ghosten_talk.npy')
    for k, i in OSTEN.items(): face(P[i - 1], k)



ELENE = {'ghgru': ('in', 80, (1702, 440, 442, 1704, 1092, 1656, 452), 0), 'ghldr': ('ph2', 160, (414, 420, 330, 412, 566, 546), 1)}   # 絵 → 状態・始めの耐久（その物を探す）・フレーム（立つ・歩く 3 枚・斜め下と斜め上へ構える・宙）・右を向いているか


def elene():
    """面 2-7 の敵 2 種と、隊長の顔。先に ghelene.py。ほかの敵と弾を消し、近づいたり離れたりして動きを引き出す"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play, two, u, cam
    p = Play('/tmp/ghelene_in.st', 'ghelene_art'); p.save = lambda *a: None; slots = range(0xF00, 0x1100, 0x40)
    for name, (st, hp, at, right) in ELENE.items():
        p.e.load(open(f'/tmp/ghelene_{st}.st', 'rb').read()); p.e.step([]); a, out = None, {}
        for f in range(max(at) + 1):
            w = p.w(); p.guard()
            if a is None or not u(w, a): a = next((q for q in slots if u(w, q) and two(w, q + 0x24) == hp), None)
            k = p.talk()
            if k is None:
                d = two(w, a + 0x16) - two(w, 0xE16) if a else 0
                k = (['RIGHT'] + ['B'] * (f % 130 < 40)) if a is None else (['LEFT'] if d > 0 else ['RIGHT']) * (abs(d) < 70 and f % 300 < 200 or d != 0 and 900 < f % 1500 < 1300) + ['B'] * (f % 400 < 30)
            for q in range(0xBC0, 0xE00, 0x40): p.put(q, 0)
            p.step(k); w = p.w()
            for q in slots:
                if a and q != a and u(w, q) and 0 < two(w, q + 0x24) < 300: p.put(q, 0)
            if f in at: x, y = two(w, a + 0x16) + 72, two(w, a + 0x1A) + 72; im = Image.new('RGBA', (400, 400)); im.paste(Image.fromarray(render2(parse2(p.e.save()), 3, 0x6000)), (72, 72)); im = alone(im.crop((x - 32, y - 32, x + 32, y + 32))); out[f] = im.transpose(Image.FLIP_LEFT_RIGHT) if right else im
        paper([out[f] for f in at], name)
    Image.fromarray(np.load('/tmp/ghelene_talk.npy')[11][7:47, 16:48]).save(os.path.join(ROOT, 'sprites', 'faces', 'g_gi3.png'))



PORTER = (162, 178, 148, 134, 170)   # ポッドを運ぶ機体：立つ・歩く 3 枚・宙（状態 ghsteal_hp52 からのフレーム。右を向いているので返す）
ALP = {'gue': 19, 'gue2': 21}   # 会話の頁 → 顔（鉢巻きと、鉄かぶとのゲリラ兵）


def veil(state, name, only=(1, 2, 3), rows=None):
    """画面に足し算で重なる 3 枚目の背景（地図は VRAM の $5400 語、字は $3000 語。PPU の状態にある $44・$03 の設定は計器の行の物）を、そのまま 256×256 の絵にする。only：絵にする色の番号、rows：画面の行ごとに替わる色（gunhazard_field.py の tints）。縦に動かない絵だけに使う"""
    import struct
    from snesgfx import blocks, rgb555
    b = blocks(state); V = np.frombuffer(b['VRA'], np.uint8); cg = np.frombuffer(b['PPU'][63:575], '>u2'); im = np.zeros((256, 256, 4), np.uint8)
    for i, e in enumerate(V.view('<u2')[0x5400:0x5800].tolist()):
        q = np.unpackbits(V[0x6000 + (e & 0x3FF) * 16:][:16].reshape(8, 2, 1), axis=2); t = q[:, 0] + 2 * q[:, 1]; y, x = divmod(i, 32)
        if e & 0x4000: t = t[:, ::-1]
        if e & 0x8000: t = t[::-1]
        for c in only: im[y * 8:y * 8 + 8, x * 8:x * 8 + 8][t == c] = (*rgb555(int(cg[(e >> 10 & 7) * 4 + c])), 255)
        for c, L in (rows or {}).items():
            if c >> 2 != (e >> 10 & 7) or c & 3 not in only: continue
            first = next(v for v in L if v)
            for k in range(8): im[y * 8 + k, x * 8:x * 8 + 8][t[k] == c & 3] = (*((L[y * 8 + k] or first) if y < 28 else (0, 0, 0)), 255)
    im[im[..., :3].max(2) == 0] = 0; Image.fromarray(im).save(os.path.join(OUT, name + '.png'))


def dusk():
    """面 4-2 の夕日の光。面 1-2 の太陽と同じ決まりで照る（光源の点だけが違う。scratch/verify/ghsun.py）"""
    veil(open('/tmp/ghbarak_ph2.st', 'rb').read(), 'ghdusk')


def lamp():
    """面 4-5c の、上から差す灯。原作は、地図の送りの横 6/5 で動かす。明るさは画面の行で決まり、下へ行くほど暗い"""
    from gunhazard_field import tints
    st = open('/tmp/ghcore_boss.st', 'rb').read(); veil(st, 'ghbeam', rows=tints(st))


def ray():
    """面 2-1 の手前の光の帯。原作は、地図の送りの横 1/2・縦 1/16 で動かす"""
    veil(open('/tmp/ghsankt_in.st', 'rb').read(), 'ghray')


def sun():
    """面 1-2 の太陽と、レンズに入る光。画面に止まっていて、太陽が手前の絵に隠れると消える（決まりは docs/GUNHAZARD.md。確かめるのは scratch/verify/ghsun.py）。明るくなりきった時（始めから 170 f 右へ進んだ所）の絵"""
    from gunhazard import Game; from gunhazard_map import right, guard
    g, full = Game(), [0]; g.start(0, '1-2')
    for f in range(170): guard(g.e, full); g.e.step(right(f))
    veil(g.e.save(), 'ghsun')


CRUISE = (2600, 2604, 2628, 2486)   # 巡航ミサイルのコマ：水平に飛ぶ 2 枚・降りる 2 枚（炎の形だけが違う）を取るフレーム


def quay():
    """面 1-1 の襲撃の絵。右の端まで進み、会話を送って、決まったフレームの物の絵だけを名前で選んで切り出す。火の粉は、雲の形の色 1・2 が画面に出ない（実）ので、色 3 だけ"""
    from gunhazard import Game; from gunhazard_map import right, tap, guard; from snesgfx import obj_list
    g, full, out = Game(), [0], {}; g.start(0, '1-1')
    def cut(P, names, box):
        L = [o for o in obj_list(P, 3) if o['name'] in names and 0 < o['x'] < 256]; at = min(L, key=lambda o: o['x']); im = Image.fromarray(render2(P, 3, 0x6000, sel=lambda o: o['name'] in names))
        return im.crop((at['x'] + box[0], at['y'] + 1 + box[1], at['x'] + box[2], at['y'] + 1 + box[3]))
    for f in range(3000):
        guard(g.e, full); g.e.step(right(f) if f < 2200 else tap(f))
        if f in CRUISE: out[f] = cut(parse2(g.e.save()), {256, 258, 260, 262, 288, 290, 292, 294}, (0, -16, 48, 32) if f < CRUISE[2] and f > CRUISE[3] else (0, -23, 48, 25))   # 降りる絵は、まん中の 16 px が機首より 7 px 上
        if f == 2400: P = parse2(g.e.save()); paper([cut(P, {102, 104}, (0, -16, 32, 16))], 'ghlimo'); paper([cut(P, {n}, (0, 0, 16, 16)) for n in (266, 296)], 'ghsec')
    paper([out[f] for f in CRUISE], 'ghcru'); veil(g.e.save(), 'ghember', (3,))


def fall(p, name):
    """雨・雪：止まった画面を並べ、いちばん暗い色との差（雨や雪が足す色）を、その面の送りで元の並びへ戻す。送りの 1 f の平均 px も書く"""
    F, S = [], []
    for n in range(186):
        if n >= 90: [p.put(a, 0) for a in range(0xE40, 0x1240, 0x40)]
        p.step([])
        if n >= 90: r = bg.regs(bg.blocks(p.e.save())['PPU'])[0][2]; S.append((r['h'], r['v'])); F.append(np.array(p.e.img())[32:216, 16:240, :3].astype(np.int16))
    R = np.stack(F); R -= R.min(0); cube = np.full((256, 256, len(S), 3), -1, np.int16)
    for i, (h, v) in enumerate(S): cube[np.ix_((np.arange(32, 216) + v) % 256, (np.arange(16, 240) + h) % 256, [i])] = R[i][:, :, None]
    im = np.ma.median(np.ma.masked_less(cube, 0), axis=2).filled(0).astype(np.uint8); im = np.dstack([im, np.where(im.max(2) > 8, 255, 0).astype(np.uint8)]); im[im[..., 3] == 0] = 0
    Image.fromarray(im).save(os.path.join(OUT, name + '.png')); print(name, '1 f の送り', [float(((np.diff([q[k] for q in S]) + 128) % 256 - 128).mean()) for k in (0, 1)])


def alp():
    """面 2-2 のポッドを運ぶ機体・雨の模様・会話の顔・奥の景色。先に ghalp.py と ghalp.py steal。ほかの物を消し、載せたポッドも消して、機体だけを取る"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play, two, u, cam
    p = Play('/tmp/ghsteal_hp52.st', 'ghalp_art'); p.save = lambda *a: None; out = {}
    for f in range(max(PORTER) + 1):
        p.guard(); w = p.w(); mx = two(w, 0xE16) + cam(w)[0]; k = p.talk(); p.step(k if k is not None else ['LEFT'] if mx > 1680 and f < 70 else ['RIGHT'] if f < 76 else [])
        w = p.w(); p.put(0xF40, 0); p.put(0x1140, 0)
        if u(w, 0x1180) == 0x88A5: p.put(0x1180, 0)
        if f in PORTER: x, y = two(w, 0xF96) + 100, two(w, 0xF9A) + 100; im = Image.new('RGBA', (500, 500)); im.paste(Image.fromarray(render2(parse2(p.e.save()), 3, 0x6000)), (100, 100)); out[f] = alone(im.crop((x - 40, y - 40, x + 40, y + 40))).transpose(Image.FLIP_LEFT_RIGHT)
    paper([out[f] for f in PORTER], 'ghpor')
    p.e.load(open('/tmp/ghalp_ph5.st', 'rb').read()); fall(p, 'ghrain')
    Image.fromarray(bg.bgmap(p.e.save(), 1)[0]).crop((0, 0, 256, 256)).save(os.path.join(ROOT, 'bg', 'gh_2-2_far.png'))   # 縦にも少し動くので、くり返しの 256 行を全部
    P = np.load('/tmp/ghalp_talk.npy')
    for k, i in ALP.items(): Image.fromarray(P[i - 1][7:47, 16:48]).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{k}.png'))



BIKE = (32, 72, 152); SHELL = (28, 36, 44, 52)   # 状態 ghlubon_hp40 からのフレーム：浮く車両（横・斜め・正面）と、回りながら飛ぶ砲弾の 4 つの向き


def lubon():
    """面 2-8 の浮く車両と、その砲弾。先に ghlubon.py。ほかの敵を消し、自機を 90 px 離して取る"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play, two, u
    p = Play('/tmp/ghlubon_hp40.st', 'ghlubon_art'); p.save = lambda *a: None; car, shell = [], []
    def cut(a, n):
        w = p.w(); x, y = two(w, a + 0x16) + 100, two(w, a + 0x1A) + 100; im = Image.new('RGBA', (500, 500)); im.paste(Image.fromarray(render2(parse2(p.e.save()), 3, 0x6000)), (100, 100)); return alone(im.crop((x - n, y - n, x + n, y + n)))
    for f in range(max(BIKE) + 1):
        p.guard(); w = p.w(); d = two(w, 0xF56) - two(w, 0xE16); p.step([] if abs(d - 90) < 8 else ['RIGHT'] if d > 90 else ['LEFT'])
        for a in range(0xE80, 0x1240, 0x40):
            if a != 0xF40 and u(p.w(), a) and 0 < two(p.w(), a + 0x24) < 600: p.put(a, 0)
        if f in BIKE: car.append(cut(0xF40, 24))
        if f in SHELL: shell += [cut(0xBC0, 8)] * 8   # 1 f に 1 コマなので、向きごとに 8 コマ並べる（原作は 8 f で 90 度回る）
    paper(car, 'ghbike'); paper(shell, 'ghmort')


def fire():
    """爆発の絵（1 f に 1 コマ）：火の玉 ghfire（並び $C4:A389）、歩兵の小さい火の玉 ghpop（$C2:E572）、続く爆発の火の粉 ghspk（札 024A）、弾が当たった時の ghglow・ghflash・ghspark（$C2:E58C・E59A・E5A8）、殴った時の破片 ghgrit。先に ghosten.py。飾りの枠を 1 つ借り、空の上で 1 枚ずつ出す"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play, u
    p = Play('/tmp/ghosten_ph15.st', 'fire'); p.save = lambda *a: None
    def one(code, at, n, tile=0x200):   # 係・絵の並び・半分の大きさ・札
        w = p.w(); p.guard(); [p.put(q, 0) for q in range(0x2C0, 0x740, 0x30)]
        for k, v in ((0, code), (4, 0x8300), (0xA, tile + u(w, 0x1BAF)), (0x1E, 0), (0x2C, 0), (0x2A, at), (0x16, 200), (0x1A, 60)): p.put(0x2C0 + k, v)
        p.step([]); return Image.fromarray(render2(parse2(p.e.save()), 3, 0x6000)).crop((200 - n, 60 - n, 200 + n, 60 + n))
    def roll(bank, at, code, size, n):
        rom, out = data[bank << 16:(bank + 1) << 16], []
        while u(rom, at): im = one(code, at, n); at += size; out += [im] * (rom[at - size + 2] + 1 if u(rom, at) or size == 4 else 1)
        return out
    a, b = roll(4, 0xA389, 0x9F64, 3, 16), roll(2, 0xE572, 0x9FC5, 4, 8); paper(a, 'ghfire'); paper(b, 'ghpop'); paper([one(0x9FC5, 0xE5A2, 8)], 'ghspk')
    for at, name in ((0xE58C, 'ghglow'), (0xE59A, 'ghflash'), (0xE5A8, 'ghspark')): paper(roll(2, at, 0x9FC5, 4, 8), name)   # 弾が当たった時：燃える光・閃光・火花
    for i, tile in enumerate((0x26A, 0x26C)): paper([im for _ in range(18) for im in (one(0xA115, 0, 8, tile), Image.new('RGBA', (16, 16)))], 'ghgrit%d' % (i + 1))   # 殴った時の破片（$C4:1C79。1 f おきに見える）
    print(len(a), len(b), 'コマ')


def fallen():
    """倒れた歩兵が落ちる姿。先に ghlubon.py。面 2-8 の丘の歩兵を撃ち、まわりの火の玉が消えた後に取る（左を向いた絵にそろえる）"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import SUIT, Play, two, u
    p = Play('/tmp/ghlubon_in.st', 'fallen'); p.save = lambda *a: None; since = 0
    while p.f < 4000 and since < 27:
        w, f = p.w(), p.f; down = next((a for a in range(0xE80, 0x1340, 0x40) if u(w, a) == 0xD29F), 0); since = since + 1 if down else 0; p.guard(); k = p.talk(); at = two(w, SUIT + 0x16)
        foes = [(abs(two(w, a + 0x16) - at), a, two(w, a + 0x16) - at) for a in range(0xE80, 0x1340, 0x40) if u(w, a) and u(w, a + 0x30) >= 0x8000 and 0 < two(w, a + 0x24) <= 300 and abs(two(w, a + 0x16) - at) < 200]
        if k is None and foes: d, a, dx = min(foes); p.put(a + 0x24, min(two(w, a + 0x24), 4)); k = ['RIGHT' if dx > 0 else 'LEFT'] * (d > 60 or f % 30 < 4) + ['Y'] * (f % 60 < 8)
        elif k is None: k = ['RIGHT']
        p.step([] if down else k + ['B'] * (f % 130 < 40))
    w = p.w(); x, y, n = two(w, down + 0x16), two(w, down + 0x1A), 16; im = alone(Image.fromarray(render2(parse2(p.e.save()), 3, 0x6000)).crop((x - n, y - n, x + n, y + n)))
    paper([im if w[down + 0xB] >> 6 & 1 else im.transpose(Image.FLIP_LEFT_RIGHT)], 'ghfell'); print('欄 ＋0A %04X' % u(w, down + 0xA))


CANNON = (120, 204, 210, 216)   # 大砲の機体：立つ・歩く 3 枚（自機を右に置いてからのフレーム。近いと下がり、離れると寄る。右を向いているので返す）
CARD = ((612, 685), (568, 695))   # ID カードの箱：自機を立たせる所と、箱の置き場


def horn():
    """面 2-3 の地雷・箱・ID カードの箱と、大砲の機体・割れる砲弾。先に ghhorn.py"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghhorn import Walk, idle; from ghplay import Play, two, u
    p = Play('/tmp/ghhorn_room.st', 'ghhorn_art'); p.save = lambda *a: None; s = Walk(p, clear=False)
    def find(x, y): w = p.w(); c = cam(w); return next(a for a in range(0xE80, 0x1240, 0x40) if u(w, a) and abs(two(w, a + 0x16) + c[0] - x) + abs(two(w, a + 0x1A) + c[1] - y) < 24)
    def cut(a, n):
        w = p.w(); x, y = two(w, a + 0x16) + 100, two(w, a + 0x1A) + 100; im = Image.new('RGBA', (500, 500)); im.paste(Image.fromarray(render2(parse2(p.e.save()), 3, 0x6000)), (100, 100)); im = im.crop((x - n, y - n, x + n, y + n)); return alone(im) if im.getbbox() else im
    s.go(2150, 890); s.go(1740, 612); idle(p, 40); a = find(1672, 632); mine = [cut(a, 16)]
    while u(p.w(), a) != 0x7380 or u(p.w(), a + 0x1C) & 7 != 5: p.step(['LEFT'])   # 近づくと、破裂の前に 4 f ずつ光る
    paper([*mine, cut(a, 16)], 'ghmine')
    def fight(x, n):   # 大砲の機体の右の、横 x に自機を置く
        p.e.load(open('/tmp/ghhorn_room.st', 'rb').read()); p.e.step([]); s.go(x, 884)
        for f in range(n): p.guard(); p.step(['LEFT'] if f < 3 else []); yield f
    walk = {f: cut(0xF40, 32).transpose(Image.FLIP_LEFT_RIGHT) for f in fight(430, max(CANNON) + 1) if f in CANNON}; paper([walk[f] for f in CANNON], 'ghcan2')
    for f in fight(480, 131):
        if f == 105: paper([cut(0xBC0, 8)], 'ghcsh')
        if f == 130: paper([cut(0xC40, 12)], 'ghbit')   # ほぼ横へ飛ぶ物。進む向きへ回して描く
    s.go(*CARD[0]); idle(p, 40); paper([cut(find(*CARD[1]), 12)], 'ghcase2')
    for f in range(90): s.tick(['LEFT'] if f < 4 else ['DOWN'] + ['Y'] * (f % 14 < 7) if f < 24 else [])   # 撃って開け、煙が晴れるのを待つ
    paper([cut(find(*CARD[1]), 12)], 'ghcard')


def items():
    """箱から出る 7 種の品（修理キット・品・特殊武器の弾・武器・部品・特殊武器・お金）。面 2-6 の箱を開けた所（/mnt/project-files/gunhazard/ghbox_1624.st）で、品の種類（＋38・＋3C）を書きかえて撮る"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play, SUIT, two
    path, a, out = '/mnt/project-files/gunhazard/ghbox_1624.st', 0x1180, []; p = Play(path, 'ghitem'); p.save = lambda *a: None; at = open(path, 'rb').read()
    for k in range(7):
        p.e.load(at); p.e.step([]); [p.put(a + o, v) for o, v in ((0x38, k), (0x3C, 2 * k), (0xA, 0x2B88), (0, 0x8FCE))]
        for f in range(45): p.guard(); p.put(SUIT + 0x16, two(p.w(), a + 0x16) - 44); p.step([])
        x, y = two(p.w(), a + 0x16), two(p.w(), a + 0x1A); out.append(Image.fromarray(render2(parse2(p.e.save()), 3, 0x6000)).crop((x - 12, y - 12, x + 12, y + 12)))
    paper(out, 'ghitem')


LOWGUN = (134, 170, 176, 182, 186, 802)   # 背の低い砲撃機：立つ・歩く 4 枚・宙（状態 ghlowgun からのフレーム）


def lowgun():
    """面 3-1 の背の低い砲撃機と、その弾。先に ghlowgun.py。ほかの物と弾を消し、近づいたり離れたりして動きを引き出す。弾 ghkeg.png は 4 f ごとに替わる 2 枚"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play, two, u
    p = Play('/tmp/ghlowgun.st', 'ghlowgun_art'); p.save = lambda *a: None; a = next(q for q in range(0xE80, 0x1240, 0x40) if u(p.w(), q) and two(p.w(), q + 0x24) == 80); out = {}
    def shot(q, n): w = p.w(); x, y = two(w, q + 0x16) + 72, two(w, q + 0x1A) + 72; im = Image.new('RGBA', (400, 400)); im.paste(Image.fromarray(render2(parse2(p.e.save()), 3, 0x6000)), (72, 72)); return alone(im.crop((x - n, y - n, x + n, y + n)))
    def near(f): w = p.w(); d = two(w, a + 0x16) - two(w, 0xE16); far = 120 if f % 800 < 400 else 60; return (['RIGHT'] if d > 0 else ['LEFT']) if abs(d) > far else (['LEFT'] if d > 0 else ['RIGHT']) if abs(d) < 45 else []
    for f in range(max(LOWGUN) + 1):
        w = p.w(); p.put(0xE24, u(w, 0xE3E)); p.put(a + 0x24, 80)
        for q in range(0xBC0, 0xE00, 0x40): p.put(q, 0)
        for q in range(0xE80, 0x1240, 0x40):
            if q != a and u(w, q) and 0 < two(w, q + 0x24) < 300 and q != 0x1300: p.put(q, 0)
        p.step(near(f))
        if f in LOWGUN: out[f] = shot(a, 40)
    paper([out[f] for f in LOWGUN], 'ghlow')
    age, keg = 0, []
    for f in range(900):
        w = p.w(); p.put(0xE24, u(w, 0xE3E)); p.put(a + 0x24, 80); p.step(near(f)); q = next((q for q in range(0xBC0, 0xE00, 0x40) if u(p.w(), q) == 0xD83F or u(p.w(), q) == 0xD83C), None); age = age + 1 if q else 0
        if age in (6, 10): keg += [shot(q, 8)] * 4   # 1 f に 1 コマで描くので、4 f 分ずつ並べる
        if len(keg) == 8: paper(keg, 'ghkeg'); break


GLOW = {(248, 232, 112, 255), (248, 176, 72, 255), (216, 144, 48, 255), (248, 248, 248, 255)}   # 銃口の炎の色。機体の色が違っても同じ


def recolor(p, src, name, mark, step, n):
    """形が同じで色だけの違う敵：同じ姿のコマを見つけて色の対を集め、src の絵の色を置きかえる。mark は、その敵の耐久か、定義の番地（$8000 以上）。step() で n f 進める"""
    from ghplay import two, u
    G = np.array(Image.open(os.path.join(OUT, src + '.png')).convert('RGBA')); H = G.shape[0]; cells = [G[:, i:i + H] for i in range(0, G.shape[1], H)]; pair = {}
    for f in range(n):
        step(); w = p.w(); a = next((q for q in range(0xE80, 0x1240, 0x40) if u(w, q) and (u(w, q + 0x30) if mark >= 0x8000 else two(w, q + 0x24)) == mark), None)
        if a is None: continue
        im = np.array(sprite(p, a, H // 2, True))
        for c in cells:
            for q in (im, im[:, ::-1]):
                if np.array_equal(q[..., 3] > 0, c[..., 3] > 0): pair.update(zip(map(tuple, c[c[..., 3] > 0]), map(tuple, q[c[..., 3] > 0])))
    out = G.copy(); lack = {tuple(c) for c in G[G[..., 3] > 0]} - set(pair) - GLOW; assert not lack, lack
    for c, d in pair.items(): out[(G == c).all(-1)] = d
    Image.fromarray(out).save(os.path.join(OUT, name + '.png'))


def repaint(src, old, new, name):
    """色の組だけの違う敵を、色の表の番号で塗り替える（同じ姿のコマが写せない時）。old・new：[エミュレータの状態, 色の並ぶ組]"""
    look = lambda f, i: [rgb555(int(v)) for v in parse2(open(f, 'rb').read())['cg'][16 * i + 1:16 * i + 16]]; a, b = look(*old), look(*new)
    G = np.array(Image.open(os.path.join(OUT, src + '.png')).convert('RGBA')); out = G.copy()
    for c in {tuple(int(v) for v in q[:3]) for q in G[G[..., 3] > 0]}: out[(G[..., :3] == c).all(-1) & (G[..., 3] > 0), :3] = b[a.index(c)]
    Image.fromarray(out).save(os.path.join(OUT, name + '.png'))


def sprite(p, a, n, own=False):   # 枠 a の物を、位置をまん中にした一辺 2n px に切る。own：同じ色の組（枠の ＋0A の bit 9〜11。体が 2 組を使う物は、組の番号の並び）の絵だけ
    from ghplay import two
    w = p.w(); x, y = two(w, a + 0x16) + 100, two(w, a + 0x1A) + 100; pal = own if isinstance(own, tuple) else ((int(w[a + 0xB]) >> 1) & 7,); im = Image.new('RGBA', (500, 500)); im.paste(Image.fromarray(render2(parse2(p.e.save()), 3, 0x6000, sel=(lambda o: o['pal'] in pal) if own else None)), (100, 100)); return im.crop((x - n, y - n, x + n, y + n))


def clark():
    """僚機クラークの機体の色：自機の 1 番（ハービーG）と同じ絵で、色の組だけが違う。dye_1_clark.png の上の行が自機、下の行が僚機の色（デバッグ画面の FRIEND の 8 番）"""
    from gunhazard_art import BODY
    from snesgfx import rgb555
    g = Game(); g.start(BODY[1], '5-1'); row = lambda e, n: np.array([[*rgb555(int(c)), 255] for c in parse2(e.save())['cg'][129 + 16 * n:144 + 16 * n]], np.uint8); own = row(g.e, 4); g.e.em = None
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch/verify')); import ghpartner as P
    P.enter(8, '2-7'); P.e.step([]); Image.fromarray(np.stack([own, row(P.e, 5)])).save(os.path.join(OUT, 'dye_1_clark.png'))


MATES = {   # 僚機の機体：FRIEND の番号 → [定義, 絵の名前, 立つ（銃を構えた）・歩く・溜める・宙の姿の番地, 1 コマの幅の半分 px]
    3: [0xDB62, 'ghrvn', [0xE8F2, 0xE926, 0xE95A, 0xE98E, 0xE9C2, 0xE9F6, 0xEA2A, 0xEA5E, 0xEAC6, 0xF027], 36],
    6: [0xDC82, 'ghaxm', [0xF7DA, 0xF7FE, 0xF81F, 0xF840, 0xF861, 0xF882, 0xF8A3, 0xF8C4, 0xFA44, 0xFA86, 0xFA02], 36],
    7: [0xDCC6, 'ghant', [0xFD35], 36],
    9: [0xDFBE, 'ghkage', [0xFD90, 0xFD9C, 0xFDA8, 0xFDCC, 0xFDDF, 0xFDF2], 16]}


def mates():
    """僚機の機体の絵：ルヴェン（ghrvn.png）・アクセル（ghaxm.png）・アニタの飛ぶ機体（ghant.png）・カゲミツ（ghkage.png）。デバッグ画面の FRIEND で連れて出て、歩く・跳ぶ間に集める。ルークの機体は面 5-9 の ghluk.png と同じ絵"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); import ghpartner as P; from ghplay import Play
    for k in MATES:
        P.enter(k, '2-7')
        for f in range(60): P.heal(P.e.ram()[P.WRAM]); P.e.step([])
        open(f'/tmp/ghpart_{k}.st', 'wb').write(P.e.save())
    P.e.em = None
    for k, (foe, name, L, n) in MATES.items():
        at = f'/tmp/ghpart_{k}.st'; p = Play(at, 'ghpart_art'); p.save = lambda *a: None; q = poses(p, at, foe, n, 1500, room=18, keys=lambda f: ['RIGHT'] * (f % 420 < 190) + ['B'] * (150 <= f % 420 < 190) + ['LEFT'] * (240 <= f % 420 < 330), hp=300, own=True, often=True)
        print('無い', [hex(i) for i in L if i not in q]); paper([q[i] for i in L if i in q], name); p.e.em = None


def face():
    """face 番号 名前：顔の番号（16 進。会話の命令 04・05 の値）の絵を faces/g_<名前>.png に取り出す：書きかえた ROM で面 1-1 を始め、ほかの人の顔の番号をこの番号に替えて、4 つ目の頁を写す"""
    import gunhazard as H; i, D, no, name = 0x52000, H.data, int(sys.argv[2], 16), sys.argv[3]
    while i < 0x52800:
        b = D[i]; k = {2: 1, 4: 1, 5: 2}.get(b)
        if k: D[i + k] = no
        i += k + 1 if k else 3 if b == 6 else 2 if b in (0x14, 0x15, 0x16) or b >= 0xFC else 1
    g = Game(); g.start(0, '1-1')
    for f in range(400): g.e.step(['A'] if f % 16 < 4 and f < 330 else [])
    g.e.img().convert('RGB').crop((16, 175, 48, 215)).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{name}.png'))


def dura():
    """面 2-6 の緑色の重い機体（ghgru と同じ形）。先に ghdura.py"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghhorn import Walk; from ghplay import Play
    p = Play('/tmp/ghdura_room.st', 'ghdura_art'); p.save = lambda *a: None; s = Walk(p); s.go(1720, 560); s.clear = False; s.go(1770, 560, 3); recolor(p, 'ghgru', 'ghgru2', 240, s.tick, 400)


LEADER = {'guc': 16, 'guc2': 28}   # 会話の頁 → 顔（ふだん・叫び）
QUAD, GREN = (39, 42, 45, 49, 54), 95   # 4 本足の機体：立つ姿と、歩く 4 枚。擲弾の写るフレーム
TANK = (0x2000, 0x2A00, 0x3400, 0x4000, 0x4A00)   # 戦車の砲の向き（欄 ＋36。表 $C2:C55C の 5 段。上 45° から下 14° まで）


def vent():
    """面 2-5 の 4 本足の機体・擲弾・緑色の大砲の機体・戦車と 2 つの弾・制御装置・ゲリラ隊長の顔。先に ghvent.py"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghhorn import Walk; from ghplay import Play, two, u
    p = Play('/tmp/ghvent_room.st', 'ghvent_art'); p.save = lambda *a: None; s = Walk(p); s.clear = False; s.go(1590, 900); quad = []
    for f in range(GREN + 1):
        x = s.me()[0]; p.guard(); p.step(['LEFT'] if x > 1600 else ['RIGHT'] if x < 1560 else [])
        if f in QUAD: quad.append(alone(sprite(p, next(a for a in range(0xE80, 0x1240, 0x40) if u(p.w(), a) and two(p.w(), a + 0x24) == 70 and 40 < two(p.w(), a + 0x16) < 216), 48)))
    paper(quad, 'ghquad'); w = p.w(); paper([alone(sprite(p, next(a for a in range(0xB80, 0xE00, 0x40) if two(w, a + 0x24) == 24), 8))], 'ghgren')
    s.clear = True; s.go(1000, 900); s.clear = False; recolor(p, 'ghcan2', 'ghcan3', 288, s.tick, 500)
    def fight(x0, n):   # 自機を画面の横 x0 のあたりに置く
        p.e.load(open('/tmp/ghvent_fight.st', 'rb').read()); p.e.step([]); s = Walk(p); s.clear = False
        for f in range(n): x = s.me()[0]; p.guard(); p.step(['LEFT'] if x > x0 + 15 else ['RIGHT'] if x < x0 - 15 else []); yield f
    body, shot = [], {}
    for f in fight(385, 100): pass
    at = p.e.save()
    for aim in TANK:   # 同じ所で、砲の向きだけを替える
        p.e.load(at)
        for _ in range(4): p.put(0xF76, aim); p.guard(); p.step([])
        im = np.array(sprite(p, 0xF40, 72)); im[:, :16] = 0; body.append(alone(Image.fromarray(im)))
    paper(body, 'ghtank')
    for f in fight(385, 700):   # 弾は、画面のまん中あたりで初めて写った姿を取る。地雷は暗い時と赤く光る時がある
        for a in range(0xB80, 0xE00, 0x40):
            w = p.w(); k = u(w, a)
            if k not in (0xE21D, 0xE26D) or not (24 < two(w, a + 0x16) < 232 and 40 < two(w, a + 0x1A) < 100) or abs(two(w, a + 0x16) - two(w, 0xF56)) < 70: continue
            q = alone(sprite(p, a, 12 if k == 0xE21D else 10)); lit = np.array(q); shot.setdefault('disc' if k == 0xE21D else int(((lit[..., 0] > 200) & (lit[..., 1] < 120)).any()), q)
        if len(shot) == 3: break
    paper([shot['disc']], 'ghdisc'); paper([shot[i] for i in (0, 1) for _ in range(8)], 'ghtmin')   # 1 f に 1 コマなので、8 コマずつ並べる
    full = Image.open(os.path.join(ROOT, 'bg', 'gh_2-5c.png')).convert('RGBA'); core = Image.new('RGBA', (160, 160)); core.paste(full.crop((1216, 72, 1280, 232)), (56, 0)); core.save(os.path.join(OUT, 'ghcore.png'))   # 装置：地図の絵の、まん中の筒。位置（1240, 152）が紙のまん中
    P = np.load('/tmp/ghvent_talk.npy'); [Image.fromarray(P[i][7:47, 16:48].astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{k}.png')) for k, i in LEADER.items()]


GENOS = (0, 554, 559, 562, 565, 573)   # ジェノス：会話を頼んだ時（曲 48）からのフレーム。立つ・後ろへ下がる 4 枚・宙
REBEL = {'genos': 100, 'sapper': 108, 'sapper2': 113, 'johan': 122}   # 会話の頁 → 顔。ジェノスとヨハンセンは、通信の乱れの線の無い頁から


def radar():
    """面 3-1 の浮く機体（政府軍の緑 ghhov2・山の見回りの灰色 ghhov）・ジェノスの機体・雪・会話の顔。先に ghradar.py"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play
    p = Play('/tmp/ghradar_raid.st', 'ghradar_art'); p.save = lambda *a: None; out = {}
    go = lambda: (p.guard(), p.step(p.talk() or []))
    for f in range(61):   # 銃を水平に構えた姿と、斜め下へ向けた姿
        go()
        if f in (40, 60): out[f] = alone(sprite(p, 0xF40, 32))
    paper([out[40], out[60]], 'ghhov2')
    p.e.load(open('/tmp/ghradar_48.st', 'rb').read()); p.e.step([]); out = {}
    for f in range(max(GENOS) + 1):
        go()
        if f in GENOS: out[f] = alone(sprite(p, 0xFC0, 40))
    paper([out[f] for f in GENOS], 'ghgen'); recolor(p, 'ghhov2', 'ghhov', 88, go, 600)
    p.e.load(open('/tmp/ghradar_base.st', 'rb').read()); fall(p, 'ghsnow')
    P = np.load('/tmp/ghradar_talk.npy'); [Image.fromarray(P[i][7:47, 16:48].astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{k}.png')) for k, i in REBEL.items()]


def heli():
    """面 3-2 のヘリ（ローターの左右 2 枚）・探照灯の光（地図の 3 枚目の形に、画面で測った明るさ：灯から離れるほど暗い）・呼ばれて落ちるロケット・パイロットの顔。先に ghheli.py"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play, u
    p = Play('/tmp/ghheli_heli3.st', 'ghheli_art'); p.save = lambda *a: None; out = {}
    for f in range(303):
        p.guard(); p.step(p.talk() or []); w = p.w()
        if f in (300, 302): out[f] = alone(sprite(p, 0xF80, 72))
        if 'call' not in out and u(w, 0xBC0) and 200 < u(w, 0xBC0 + 0x16) < 230: out['call'] = alone(sprite(p, 0xBC0, 16))
        if f == 300: veil(p.e.save(), 'ghlight')
    paper([out[300], out[302]], 'ghheli'); paper([out['call']], 'ghcall')
    a = np.array(Image.open(os.path.join(OUT, 'ghlight.png'))); lamp = np.hypot(*(np.mgrid[:256, :256] - np.array([38.5, 127.5])[:, None, None])) < 9; n = np.maximum(8, np.round((8 + 0.7 * (206 - np.arange(256))) / 8) * 8)[:, None, None]; on = a[..., 3] > 0
    a[..., :3] = np.where(lamp[..., None], 248, np.clip(n - [0, 8, 0], 0, 248)); a[~on] = 0; Image.fromarray(a[24:, 72:184]).save(os.path.join(OUT, 'ghlight.png'))
    P = np.load('/tmp/ghheli_talk.npy'); Image.fromarray(P[41][7:47, 16:48].astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', 'g_yako.png'))


def camp():
    """面 3-3 のエミルの補給機（立つ・歩く 8 枚・直す姿・宙）・エミル（立つ・走る 3 枚）・会話の顔。直す姿は、火花の一番小さいフレームを採る。先に ghcamp.py"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play, two, u
    p = Play('/tmp/ghcamp_ph2.st', 'ghcamp_art'); p.save = lambda *a: None; out = {}

    def shoot(st, want, foe, n, flip=False, mend=0):
        """状態 st から進め、フレーム want の、定義 foe の物の姿。mend：自機の耐久を減らして直させ、自機は横へ離す"""
        p.e.load(open(f'/tmp/ghcamp_{st}.st', 'rb').read()); p.e.step([])
        if mend: p.put(0xE24, 200); p.put(0x1C4E, 750)
        for f in range(1, max(want) + 1):
            if not mend: p.guard()
            elif f == min(want) - 2: p.put(0xE16, two(p.w(), 0xE16) - 50)
            p.step(p.talk() or []); w = p.w()
            if mend: [p.put(a, 0) for a in range(0xE80, 0x1240, 0x40) if u(w, a) and u(w, a + 0x30) in (0xB012, 0xB482)]
            if f in want: a = next(a for a in range(0xE80, 0x1340, 0x40) if u(w, a) and u(w, a + 0x30) == foe); q = alone(sprite(p, a, n)); out[st, f] = q.transpose(Image.FLIP_LEFT_RIGHT) if flip else q
        return [out[st, f] for f in want]
    paper(shoot('ph3', [385, 415, 418, 421, 423, 426, 429, 431, 433], 0xDB19, 32) + [min(shoot('ph5', range(152, 176), 0xDB19, 32, mend=1), key=lambda q: (np.array(q)[..., 3] > 0).sum())] + shoot('ph7', [672], 0xDB19, 32, True), 'ghmend')
    paper(shoot('ph2', [200, 683, 688, 693], 0xD5B8, 16, True), 'ghemil')
    P = np.load('/tmp/ghcamp_talk.npy'); [Image.fromarray(P[i][7:47, 16:48].astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{k}.png')) for k, i in EMIL.items()]


def city():
    """面 3-5 の少年ミハエル（立つ・走る 3 枚。右を向いている）と、その父（立つ・走る 3 枚・手を上げる）・会話の顔。先に ghcity.py を始めから最後まで"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play, u
    for name, foe, flip, L in (('ghmihail', 0xD694, False, [('ph15', 60), ('ph17', 0), ('ph17', 8), ('ph17', 16)]), ('ghpapa', 0xD714, True, [('ph35', 562), ('ph35', 566), ('ph35', 574), ('ph35', 578), ('ph36', 88)])):
        out = []
        for st, f in L:
            p = Play(f'/tmp/ghcity_{st}.st', 'ghcity_art'); p.save = lambda *a: None
            for _ in range(f): p.step(p.talk() or [])
            w = p.w(); q = alone(sprite(p, next(a for a in range(0xE80, 0x1340, 0x40) if u(w, a) and u(w, a + 0x30) == foe), 16)); out.append(q.transpose(Image.FLIP_LEFT_RIGHT) if flip else q); p.e.em = None
        paper(out, name)
    p = Play('/tmp/ghcity_ph15.st', 'ghcity_art'); from gunhazard_field import wide; wide('/tmp/ghcity_ph15.st', '3-5')   # 奥の街並みは横 512 px
    P = np.load('/tmp/ghcity_talk.npy'); [Image.fromarray(P[i][7:47, 16:48].astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{k}.png')) for k, i in MIHAIL.items()]



def crack():
    """面 3-5・3-7 のひびの入った床の跡（ghruin39）と、面 11-4 のコアを囲む腕 4 本の折れた姿（ghruin40〜43：上の左・上の右・下の左・下の右）。先に scratch/verify/ghcrack.py（ghcity_broke・ghheart_broke・ghheart_broke2）と、その状態を gunhazard_field.py。引数はその地図のフォルダ"""
    for i, (n, x, y, W, H) in enumerate((('ghcity_broke', 2840, 360, 32, 16), ('ghheart_broke', 920, 232, 48, 32), ('ghheart_broke2', 1256, 232, 48, 32), ('ghheart_broke', 1000, 360, 48, 32), ('ghheart_broke', 1176, 360, 48, 32))):
        l, t = x - 24, y + 8 - H; paper([Image.open(os.path.join(sys.argv[2], f'gh_{n}.png')).convert('RGBA').crop((l, t, l + W, t + H))], f'ghruin{39 + i}')


def tower():
    """面 4-3 の甲板の、壊れた 3 連の砲（ghruin44）と艦橋（ghruin45）。先に scratch/verify/ghcrack.py 甲板の状態.st ghgale_broke.st D329 D35A と、その状態を gunhazard_field.py。引数はその地図のフォルダ"""
    im = Image.open(os.path.join(sys.argv[2], 'gh_ghgale_broke.png')).convert('RGBA'); paper([im.crop((1136, 400, 1184, 432))], 'ghruin44'); paper([im.crop((1152, 320, 1232, 400))], 'ghruin45')


def mine():
    """面 3-6 の罠：跳び出す地雷の台（ghleap）と、跳び出した筒（ghtube）、まく弾（ghpel）、天井の機銃（ghroof）、壁の機銃（ghwall。右の壁に付いて左を向く）。先に ghmine.py"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play, SUIT, two, u
    def play(st, n): p = Play(f'/tmp/ghmine_{st}.st', 'ghmine_art'); p.save = lambda *a: None; [(p.guard(), p.step(p.talk() or (['RIGHT'] if st == 'st' else []))) for _ in range(n)]; return p
    trap = lambda p, k: next(a for a in range(0xE40, 0x1340, 0x40) if u(p.w(), a) and u(p.w(), a + 0x30) == 0xBA7D and u(p.w(), a + 0x38) == k)
    p = play('over', 12); paper([alone(sprite(p, trap(p, 6), 16))], 'ghleap'); paper([alone(sprite(p, 0xBC0, 12))], 'ghtube'); paper([alone(sprite(p, trap(p, 4), 16))], 'ghroof')
    for _ in range(32): p.guard(); p.step([])
    paper([alone(sprite(p, 0xC40, 8))], 'ghpel'); p.e.em = None
    p = play('st', 208); a = trap(p, 2); w = p.w(); p.put(a + 0x16, two(w, SUIT + 0x16) + 100); p.put(a + 0x1A, two(w, SUIT + 0x1A) - 70); p.step([]); q = alone(sprite(p, a, 16)); paper([q.transpose(Image.FLIP_LEFT_RIGHT)], 'ghwall')


MIHAIL = {'mihail': -32, 'mihail2': -5, 'mihail3': -23, 'papa': -19, 'papa2': -22}   # 会話の終わりから数えた頁 → 顔（少年：ふだん・叫ぶ・笑う、父：ふだん・叫ぶ）
EMIL = {'emil': 60, 'emil2': 30, 'emil3': 49}   # 会話の頁 → 顔（ふだん・うつむく・叫ぶ）


# 盾を構えた姿：行動の脚本に構える命令のある 3 種類（隊長 ghldr は ghraid と同じ絵の色違いなので、立ち姿どうしの色の組から塗り替える）。絵 → 始める状態（無ければ面 1-3 の始め）・定義・構えている間の箱・紙の一辺の半分。左向きにそろえる
RAISED = {'ghshd': (None, 0xAF46, 0x9A79, 40), 'ghraid': ('/tmp/ghelene_ph2.st', 0xAF8A, 0x9AA0, 32)}


def raised():
    g = Game(); g.start(3, '1-3'); e, put, first = g.e, lambda a, v: g.e.data.memory.assign(0x7E0000 + a, '<u2', v), g.e.save()
    for name, (st, foe, box, n) in RAISED.items():
        e.load(open(st, 'rb').read() if st else first); e.step([]); hp = {}
        for f in range(9000):
            e.step(['RIGHT'] if f % 240 < 60 else [] if f % 240 < 150 else ['Y']); put(0xE24, 900); w = e.ram()[WRAM]; got = None
            for a in (q for q in range(0xF40, 0x11C0, 0x40) if word(w, q) and word(w, q + 0x30) & 0xFFFF == foe):
                put(a + 0x24, hp.setdefault(a, word(w, a + 0x24)))
                if word(w, a + 0x20) & 0xFFFF != box: continue
                back = e.save()
                for dx in (0, -60, 60, 90):   # 自機と重ならず、画面に全部入る所へ、自機を横へずらす
                    e.load(back)
                    if dx: put(0xE16, word(w, a + 0x16) + dx); [e.step([]) for _ in range(3)]
                    v = e.ram()[WRAM]; x, y = word(v, a + 0x16), word(v, a + 0x1A)
                    if n <= x <= 256 - n and n < y < 190 and abs(x - word(v, 0xE16)) > 52 and word(v, a + 0x20) & 0xFFFF == box:
                        got = alone(Image.fromarray(render2(parse2(e.save()), 3, 0x6000)).crop((x - n, y - n, x + n, y + n))); got = got if word(v, a + 0xA) >> 14 & 1 else got.transpose(Image.FLIP_LEFT_RIGHT); break
                e.load(back)
                if got: break
            if got: break
        if not got: print(name, '構えなかった'); continue
        old = Image.open(os.path.join(OUT, name + '.png')); k = old.height; o = Image.new('RGBA', (k, k)); o.paste(got.crop((0, 0, 2 * n, 2 * n)), (k // 2 - n, k // 2 - n)); print(name, f, k)
        paper([old.crop((k * i, 0, k * i + k, k)) for i in range(6)] + [o], name)
    a, b = (np.array(Image.open(os.path.join(OUT, q + '.png')).convert('RGBA')) for q in ('ghraid', 'ghldr')); k = a.shape[0]; new = {}
    for i in (0, 1, 4):   # 姿の同じコマ
        for p, q in zip(a[:, k * i:k * i + k].reshape(-1, 4), b[:, k * i:k * i + k].reshape(-1, 4)):
            if p[3] and q[3]: new.setdefault(tuple(p), {}).setdefault(tuple(q), 0); new[tuple(p)][tuple(q)] += 1
    c = a[:, 6 * k:7 * k].copy()
    for y, x in np.argwhere(c[..., 3] > 0): q = tuple(c[y, x]); c[y, x] = max(new.get(q, {q: 1}).items(), key=lambda t: t[1])[0]   # 組に無い色は関節の赤い灯だけで、隊長も同じ色
    paper([Image.fromarray(b[:, k * i:k * i + k]) for i in range(6)] + [Image.fromarray(c)], 'ghldr'); print('色', {p: len(q) for p, q in new.items() if len(q) > 1})


def atlas():
    """綱の根元の球：地図の絵 gh_11-4C.png から、球の所を切り出す（切り離すと動くので、地図とは別の物にする）"""
    ball = Image.open(os.path.join(ROOT, 'bg', 'gh_11-4C.png')).convert('RGBA').crop((960, 96, 1216, 352))
    for x0, x1 in ((0, 48), (208, 256)): ball.paste((0, 0, 0, 0), (x0, 240, x1, 256))   # 左右の下の角は、留め具の腕の先（src/ghcut.js の ROOT.cells と同じ所）
    ball.save(os.path.join(OUT, 'ghroot.png'))


# 大型兵器ツェルネンコのコマ：物の絵の番地（枠の ＋8）。立つ・歩く 8 枚・殴る（下から 95BE と、正面へ 9548 の、それぞれ振りかぶる・伸ばす・戻す）・しゃがむ・昇る・落ちる・蹴り下ろす・着地
ZERN = (0xD5C8, 0xD5EF, 0xD616, 0xD642, 0xD66E, 0xD69A, 0xD6C6, 0xD6F2, 0xD911, 0xD932, 0xD953, 0xD9F8, 0xDA2B, 0xDA85, 0xDAD2, 0xDAF3, 0xDB4E, 0xDBBE, 0xDD10, 0xDD5E, 0xDD85, 0xDDAC, 0xDDFA, 0xDDD3, 0xDE1D, 0xDE44, 0xDE6B, 0xDE92, 0xDEB9, 0xDEE0)   # 終わりの 6 枚は着地：沈んで立つ間に腕を振る
ZLEG = (0xD84E, 0xD81E, 0xD7EE, 0xD7BE, 0xD78E, 0xD75E)   # 残る脚：分かれてから構えるまで
LEAN = (0x43, 0x33, 0x23, 0x13, 0x53)   # 砲の向き：水平・上へ 27°・45°・65°・下へ 25°（この値の前後で絵と弾の向きが替わる）
ZTOP = (0xD719, 0xE09F, 0xE0DC, 0xE14D)   # 飛ぶ上半身：浮く・ためる・伸ばす・伸びきる
OFFICER = {'eremiya': 4, 'escort': 2, 'escort2': 8}   # 会話の頁 → 顔（士官・叫ぶ兵・兵）


def zern():
    """面 3-7 の大型兵器ツェルネンコ（一体の時・飛ぶ上半身・残る脚）・脚の砲の弾・士官と兵の顔。先に ghzern.py。炎や爆発の重ならない姿を選ぶため、同じ番地の絵のうち、いちばん画素の少ないコマを取る"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import SUIT, Play, two, u
    p = Play('/tmp/ghzern_ph14.st', 'ghzern_art'); p.save = lambda *a: None; LOW, TOP, best, most, seen = 0xF40, 0xF80, {}, {}, {}
    hue = lambda: tuple(int(c) for c in parse2(p.e.save())['cg'][224:256]); plain = []   # 体の色の組 6・7。撃たれて白く光るコマは使わない
    size = lambda im: int((np.array(im)[..., 3] > 0).sum())
    def tick(gap):   # 自機を、ボスから gap px（負なら左の端）の所に置く
        w = p.w(); d = two(w, LOW + 0x16) - two(w, SUIT + 0x16); far = two(w, SUIT + 0x16) > 14
        if u(w, LOW) in (0xC812, 0xC818): p.put(SUIT + 0x16, 8 if two(w, LOW + 0x16) > 128 else 248)   # 殴る間は、自機を絵の外へどける
        p.put(SUIT + 0x24, 7000); k = p.talk(); p.step(k if k is not None else (['LEFT'] if far else []) if gap < 0 else ['RIGHT'] if d > gap else ['LEFT'] if d < -gap else [])
    def look(a, tag, turn=0):   # turn：脚の砲の向き（枠の ＋36 の上の字）
        w = p.w(); x, k = two(w, a + 0x16), (tag, u(w, a + 8), *([turn] if turn else []))
        if not u(w, a) or not 72 < x < 184 or seen.get(k, 0) > 14: return
        if not plain: plain.append(hue())
        if tag != 'top' and hue() != plain[0]: return
        seen[k] = seen.get(k, 0) + 1; im = sprite(p, a, 72, tag != 'top' and (6, 7))
        if not size(im): return   # 点滅で消えているコマ
        im = alone(im); im = im.transpose(Image.FLIP_LEFT_RIGHT) if not u(w, a + 0xA) & 0x4000 else im; n = size(im)
        if k not in best or n < size(best[k]): best[k] = im
        if k not in most or n > size(most[k]): most[k] = im
    for _ in range(140): tick(-1)
    at = p.e.save()
    for _ in range(1700): look(LOW, 'one'); tick(40)
    p.e.load(at); p.e.step([]); p.put(LOW + 0x24, 1300); shot, apart = None, 0
    for f in range(1500):
        two_ = bool(u(p.w(), TOP)); apart = apart + 1 if two_ else 0
        if 60 < apart <= 700: look(TOP, 'top')
        if 0 < apart <= 60: p.put(TOP + 0x16, 20)   # 分かれてから脚が構えるまでは、上半身を画面の左へどける
        if apart in (1, 700): p.put(LOW + 0x16, 170)   # 脚は画面の端で半分隠れているので、中へ動かす
        if 1 < apart <= 60: look(LOW, 'legs')
        if apart > 700: n, t = divmod(apart - 701, 12); aim = LEAN[n % len(LEAN)]; [p.put(*q) for q in ((LOW + 0x36, aim << 8), (LOW + 0x16, 170), (TOP + 0x16, 20), (TOP + 0x1A, 40))]; t == 11 and look(LOW, 'legs', aim)
        w = p.w(); b = [a for a in range(0xB80, 0xE00, 0x40) if u(w, a) in (0xDAD0, 0xDAD3) and 40 < two(w, a + 0x16) < 200 and abs(two(w, a + 0x16) - two(w, TOP + 0x16)) > 60]
        if b and shot is None: shot = alone(sprite(p, b[0], 12))
        tick(-1)
    print('無い', [hex(k) for k in ZERN if ('one', k) not in best], [hex(k) for k in ZTOP if ('top', k) not in best], [hex(k) for k in ZLEG if ('legs', k) not in best])
    paper([best['one', k] for k in ZERN], 'ghzer'); paper([best['top', k] for k in ZTOP] + [most['top', ZTOP[0]]], 'ghzert'); paper([best['legs', 0xD739, t] for t in LEAN] + [best['legs', k] for k in ZLEG], 'ghzerl'); paper([shot], 'ghtail')
    P = np.load('/tmp/ghzern_talk.npy'); [Image.fromarray(P[i][7:47, 16:48].astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{k}.png')) for k, i in OFFICER.items()]


CAMIL = (0xEA1D, 0xEA23, 0xEA29, 0xEA2F, 0xEA29, 0xEA23, 0xEA1D, 0xEA35)   # カミーラ：立つ・歩く 6 枚・痛みにうつむく
BIRD = (0x92F3, 0x916D, 0x9198, 0x91C3, 0x91EE, 0x9219, 0x9244, 0x926F, 0x929A, 0x93D9, 0x9704, 0x937D)   # 銃の機体：立つ・歩く 8 枚・宙・斜め下と斜め上へ構える（絵の番地）
LEVEL = {0x92F3: 2, 0x926F: 4, 0x929A: 6, 0x93D9: 0, 0x9704: 0, 0x937D: 2}   # 銃の向きの欄（＋28 の下の字）。無い物は 0x46（水平）
TUBE = (0x9AEE, 0x99AA, 0x99CE, 0x99F2, 0x9A16, 0x9A3A, 0x9A5E, 0x9A82, 0x9986, 0x9B5A)   # ミサイルの機体：立つ・歩く 8 枚・宙
SKIFF = (0xA6B0, 0xA7E3, 0xA813, 0xA843, 0xA6E3, 0xA713, 0xA743, 0xA776, 0xA7A9)   # 飛ぶ砲艦の体：炎のゆらぎ 4 枚・上の筒を開く 5 枚
WOMAN = {'camil': 11, 'camil2': 26}   # 会話の頁 → 顔（ふだん・叫ぶ）


def barak():
    """面 4-2 の敵 2 種（銃の機体・ミサイルの機体）と、飛ぶ砲艦（体と、付け根を中心に回す砲身）・カミーラの顔。先に ghbarak.py を、始めの状態を作ってから最後まで"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import SUIT, Play, cam, two, u
    p = Play('/tmp/ghbarak_ph1.st', 'ghbarak_art'); p.save = lambda *a: None
    def film(foe, key, keys, f_max, clear):   # 定義 foe の姿を番地ごとに集める。よその物の重ならない、画素のいちばん少ないコマ。clear(w, f) の間は、ほかの敵を消す
        p.e.load(open('/tmp/ghbarak_ph1.st', 'rb').read()); p.e.step([]); got = {}
        for f in range(f_max):
            w = p.w()
            for a in range(0xE80, 0x1340, 0x40):
                d, x, y = u(w, a + 0x30), two(w, a + 0x16), two(w, a + 0x1A)
                if not u(w, a): continue
                if d == 0xAFCE and clear(w, f): p.put(a + 0x24, 0)
                if d != foe: continue
                p.put(a + 0x24, hp)
                if not (40 <= x <= 216 and 52 < y < 208 and abs(x - two(w, SUIT + 0x16)) > 26): continue
                im = alone(sprite(p, a, 40)); im = im if u(w, a + 0xA) & 0x4000 else im.transpose(Image.FLIP_LEFT_RIGHT); n = int((np.array(im)[..., 3] > 0).sum()); k = key(w, a)
                if k not in got or n < got[k][1]: got[k] = im, n
            p.guard(); t = p.talk(); p.step(t if t is not None else keys(w, f))
        return {k: v[0] for k, v in got.items()}
    A = film(0xAFCE, lambda w, a: (u(w, a + 8), int(w[a + 0x29])), lambda w, f: ['LEFT'] if f % 600 < 20 else ['RIGHT'] if f % 600 < 60 else ['B'] if 450 < f % 600 < 540 else [], 2500, lambda w, f: False)
    paper([A[k, LEVEL.get(k, 0x46)] for k in BIRD], 'ghbrd')
    B = film(0xB1B8, lambda w, a: u(w, a + 8), lambda w, f: ['RIGHT'] + ['B'] * (f % 60 < 30) if cam(w)[0] < 2950 else ['RIGHT'] if two(w, SUIT + 0x16) < 150 and f % 500 < 200 else ['LEFT'] if f % 500 > 440 else [], 6000, lambda w, f: cam(w)[0] < 2816 or f % 700 > 60)
    paper([B[k] for k in TUBE], 'ghtub')
    # 砲艦：砲身（字 160〜167・色 6）を体（字 100〜15F・色 2 と 6）と分けて描く。絵は左向きにそろえる
    p.e.load(open('/tmp/ghcam_go.st', 'rb').read()); p.e.step([]); F, body, gun, seen = 0xF40, {}, None, {}
    def cut(P, sel, x, y, n): im = Image.new('RGBA', (500, 500)); im.paste(Image.fromarray(render2(P, 3, 0x6000, sel=sel)), (100, 100)); return im.crop((x + 100 - n, y + 100 - n, x + 100 + n, y + 100 + n))
    for i in range(3000):
        if i == 1200: p.put(F + 0x24, 700)   # 耐久が半分を切ると、画面のまん中でも開く
        w = p.w(); x, y, pic, right = two(w, F + 0x16), two(w, F + 0x1A), u(w, F + 8), not u(w, F + 0xA) & 0x4000
        if 56 < x < 200 and 44 < y < 180 and (pic in SKIFF and seen.get(pic, 0) < 12 or gun is None and right and 0x3F <= int(w[F + 0x37]) <= 0x44):
            P = parse2(p.e.save())
            if pic in SKIFF and seen.get(pic, 0) < 12:   # 砂ぼこりの重ならない、画素のいちばん少ないコマ
                q = cut(P, lambda o: o['pal'] in (2, 6) and 0x100 <= o['name'] < 0x160, x, y, 72); n = int((np.array(q)[..., 3] > 0).sum())
                if n > 2000: seen[pic] = seen.get(pic, 0) + 1; body[pic] = min(body.get(pic, (n, q.transpose(Image.FLIP_LEFT_RIGHT) if right else q)), (n, q.transpose(Image.FLIP_LEFT_RIGHT) if right else q), key=lambda v: v[0])
            if gun is None and right and 0x3F <= int(w[F + 0x37]) <= 0x44: gun = cut(P, lambda o: 0x160 <= o['name'] <= 0x167, x + PIVOT[0], y + PIVOT[1], 48)
        p.guard(); p.step([] if i % 200 < 150 else ['LEFT'] if two(w, SUIT + 0x16) > 128 else ['RIGHT'])
    print('無い', [hex(k) for k in SKIFF if k not in body], gun and gun.getbbox())
    paper([body[k][1] for k in SKIFF if k in body], 'ghcam'); paper([gun], 'ghcgun')
    P = np.load('/tmp/ghbarak_talk.npy'); [Image.fromarray(P[i][7:47, 16:48].astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{k}.png')) for k, i in WOMAN.items()]


def poses(p, state, foe, n, f_max, room=26, keys=lambda f: [], often=False, hp=70, span=None, own=False):
    """状態 state から f_max f 待つ間の、定義 foe の姿を絵の番地ごとに（左向きにそろえる）。よその物の重ならない、画素のいちばん少ないコマ（often：いちばん多く出た、まったく同じ絵。手前の欄干に脚が隠れたコマや、火の玉の重なったコマを除く）。keys：f から押す釦。room：自機が離れているべき px。大きい物では、自機を反対の端へ、まだ取れていない姿の物を画面のまん中へ置き直す。span：置き直さずに待つ、物の横の範囲（置き直すと姿が替わる物。前と後ろの長さが違う大きい機体）。own：同じ色の組の絵だけを取る（砲口の火や、重なったほかの機体を除く）"""
    from ghplay import SUIT, two, u
    p.e.load(open(state, 'rb').read()); p.e.step([]); got, seen = {}, {}
    for f in range(f_max):
        w = p.w()
        for a in range(0xE80, 0x1340, 0x40):
            x, y = two(w, a + 0x16), two(w, a + 0x1A)
            if not u(w, a) or u(w, a + 0x30) != foe: continue
            p.put(a + 0x24, hp)
            if room > 26 and not span: p.put(SUIT + 0x16, 236 if x < 118 else 20 if x > 138 else two(w, SUIT + 0x16))
            if room > 26 and not span and u(w, a + 8) not in got and not n <= x <= 256 - n: p.put(a + 0x16, 128)
            if not ((span or (n, 256 - n))[0] <= x <= (span or (n, 256 - n))[1] and n < y < 208 and max(abs(x - two(w, SUIT + 0x16)), abs(y - two(w, SUIT + 0x1A)) - 20) > room): continue
            im = sprite(p, a, n, own)
            if im.getbbox() is None: continue
            im = alone(im); im = im if u(w, a + 0xA) & 0x4000 else im.transpose(Image.FLIP_LEFT_RIGHT); m = int((np.array(im)[..., 3] > 0).sum()); k = u(w, a + 8)
            if often and m: q = seen.setdefault(k, {}); z = q.setdefault(im.tobytes(), [im, 0]); z[1] += 1; got[k] = max(q.values(), key=lambda v: v[1])[0], m
            elif m and (k not in got or m < got[k][1]): got[k] = im, m
        p.guard(); t = p.talk(); p.step(t if t is not None else keys(f))
    print(hex(foe), {hex(k): v[1] for k, v in got.items()}); return {k: v[0] for k, v in got.items()}


SPRING = [0xC669, 0xC685, 0xC6A1, 0xC6BD, 0xC631, 0xC64D, 0xC6D9]   # 面 4-3 の跳ぶ機体：立つ・歩く 3 枚・昇る・宙・踏みこむ
BOMBER = [0x9D41, 0x9D62, 0x9D85, 0x9CA1, 0x9CBD, 0x9CDE, 0x9CFF, 0x9D20]   # 爆撃機：爆弾を付けた姿・噴く 2 枚、落とした後に次の爆弾がせり出す 5 枚
WHEELS = [0x9CBB, 0x9CD2, 0x9CE9, 0x9D00, 0x9D17, 0x9D2E, 0x9D45, 0x9D5C]   # 車輪の砲台：車輪が 1 周する 8 枚
RUNNER = [0xA24D, 0xA265, 0xA271, 0xA27D, 0xA289, 0xA295, 0xA2A1]   # ルヴェン：立つ・走る


def gale():
    """面 4-3：跳ぶ機体・爆撃機・車輪の砲台・ルヴェンの姿と顔、3 連の砲の弾、砂地の草と岩。先に ghgale.py（状態 /tmp/ghgale_*.st・galeB_*.st・galeE_*.st）"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play, two, u
    p = Play('/tmp/ghgale_yard.st', 'ghgale_art'); p.save = lambda *a: None
    for name, state, foe, L, n, f in (('ghspr', '/tmp/gh43v3_v900.st', 0xB506, SPRING, 28, 1500), ('ghbmr', '/tmp/gh43v3_v900.st', 0xBB7F, BOMBER, 28, 1500), ('ghbug', '/tmp/galeB_jump.st', 0xB81C, WHEELS, 24, 700), ('ghruv', '/tmp/gh43_4-3E.st', 0xE0AA, RUNNER, 16, 700)):
        q = poses(p, state, foe, n, f); print(name, '無い', [hex(k) for k in L if k not in q]); paper([q[k] for k in L if k in q], name)
    p.e.load(open('/tmp/gale_boss_far.st', 'rb').read()); p.e.step([]); shot = None
    while shot is None:
        p.guard(); p.step([]); w = p.w(); a = next((a for a in range(0xB80, 0xE00, 0x40) if u(w, a) and u(w, a + 8) == 0xE00D and 60 < two(w, a + 0x16) < 160), None)
        if a and (q := sprite(p, a, 12)).getbbox(): shot = alone(q)
    paper([shot], 'ghbar')
    # 砂地の草と岩：砂の色の組だけの、離れたかたまり
    p.e.load(open('/tmp/ghgale_yard.st', 'rb').read()); p.e.step([]); want = {'ghweed': (32, 28), 'ghtuft': (16, 16), 'ghrock': (32, 24)}
    while want:
        p.guard(); p.step([]); im = render2(parse2(p.e.save()), 3, 0x6000, sel=lambda o: o['pal'] != 0); im[:150] = 0; m = im[..., 3] > 0; left = m.copy()
        for y, x in zip(*np.nonzero(m)):
            if not left[y, x]: continue
            todo, put = [(y, x)], np.zeros_like(m); left[y, x] = False
            while todo:
                b, a = todo.pop(); put[b, a] = True; box = np.s_[max(0, b - 2):b + 3, max(0, a - 2):a + 3]
                for v, h in zip(*np.nonzero(left[box])): v, h = v + box[0].start, h + box[1].start; left[v, h] = False; todo.append((v, h))
            Y, X = np.nonzero(put); y0, x0, H, W = Y.min(), X.min(), np.ptp(Y) + 1, np.ptp(X) + 1; k = next((k for k, v in want.items() if v == (W, H)), None)
            if k: q = np.zeros((32, 32, 4), np.uint8); q[32 - H:, (32 - W) // 2:(32 - W) // 2 + W] = (im * put[..., None])[y0:y0 + H, x0:x0 + W]; paper([Image.fromarray(q)], k); del want[k]
    P = np.load('/tmp/galeE_talk.npy'); [Image.fromarray(P[i][7:47, 16:48].astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{k}.png')) for k, i in {'ruven': 2, 'ruven2': 10}.items()]


HOWITZER = [0x9851, 0x9863, 0x9875, 0x9887, 0x9899, 0x98AB, 0x982D, 0x983F]   # 曲射砲の機体：歩く 8 枚
VULTURE = [0xBEEB, 0xBF2D, 0xBF6C, 0xBFAB, 0xBFEA, 0xC029, 0xC068, 0xC0A7, 0xC292, 0xC2D1, 0xC0E6, 0xC12F, 0xC178, 0xC1C1, 0xC20A, 0xC70B, 0xC74D, 0xC78C, 0xC7D5, 0xC81E, 0xC867, 0xC8A6, 0xC8E5]   # 歩く 8 枚・しゃがむ 2 枚・宙 5 枚・脚をたたむ 7 枚・飛ぶ


def naval():
    """面 4-4：天井の砲台、曲射砲の機体、ボスのヴァルチャーの体と、回る翼の 2 コマ、要塞警備兵の顔。先に ghnaval.py（状態 /tmp/ghnaval_*.st）"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import SUIT, Play, two, u; from ghgale import lift
    p = Play('/tmp/ghnaval_foot.st', 'ghnaval_art'); p.save = lambda *a: None
    q = poses(p, '/tmp/ghnaval_tub.st', 0xB17E, 30, 1500); paper([q[k] for k in HOWITZER], 'ghhow')
    # 翼の羽根は 1 f おきに消えるので、画素のいちばん少ないコマが羽根の無い姿になる。羽根は、同じ姿の羽根のあるコマとの差
    q = poses(p, '/tmp/ghnaval_boss.st', 0xBDBF, 60, 6000, 60); print('無い', [hex(k) for k in VULTURE if k not in q]); paper([q[k] for k in VULTURE if k in q], 'ghvlt')
    p.e.load(open('/tmp/ghnaval_boss.st', 'rb').read()); p.e.step([]); old, got = None, {}
    while len(got) < 2:
        w = p.w(); a = next(a for a in range(0xE80, 0x1340, 0x40) if u(w, a) and u(w, a + 0x30) == 0xBE0B); x = two(w, a + 0x16); im = np.array(sprite(p, a, 80)) if 80 < x < 176 else None; k = u(w, a + 8)
        if im is not None and k in (0xC6CD, 0xC69A) and u(w, a + 0xA) & 0x4000 and k not in got:
            row = im[:, :, 3] > 0; y = int(np.argmax(row[:80].sum(1))); line = np.zeros_like(im); line[y - 1:y + 2] = im[y - 1:y + 2]; got[k] = Image.fromarray(line); print(hex(k), '羽根の縦', y - 80, '幅', int(row[y].sum()))
        p.guard(); t = p.talk(); p.step(t if t is not None else [])
    paper([got[k] for k in (0xC6CD, 0xC69A)], 'ghrot')
    p.e.load(open('/tmp/ghnaval_boss.st', 'rb').read()); p.e.step([]); best = None   # 腹の下から出るロケット弾（絵 C918）：腹から離れて点火した後のコマ
    while best is None:
        w = p.w(); a = next((a for a in range(0xE80, 0x1340, 0x40) if u(w, a) == 0xDE69 and u(w, a + 8) == 0xC918 and 24 < two(w, a + 0x16) < 215), None)
        if a: best = alone(sprite(p, a, 20)); best = best if two(w, a + 0xE) < 0 else best.transpose(Image.FLIP_LEFT_RIGHT)
        p.guard(); t = p.talk(); p.step(t if t is not None else [])
    paper([best], 'ghrkt')
    p.e.load(open('/tmp/ghnaval_boss.st', 'rb').read()); p.e.step([]); best = None   # 続けて落とす爆弾（係 $C1:E4ED）：煙を引いて落ちる、小さい筒
    for _ in range(2400):   # 体と煙から離れた、画素のいちばん少ないコマ
        w = p.w(); L = [a for a in range(0xB80, 0xE00, 0x40) if u(w, a) == 0xE4ED and 24 < two(w, a + 0x16) < 230 and two(w, a + 0x1A) < 200]
        for a in L: q = alone(sprite(p, a, 12)); n = int((np.array(q)[..., 3] > 0).sum()); best = (n, q) if n > 20 and (best is None or n < best[0]) else best
        p.guard(); t = p.talk(); p.step(t if t is not None else [])
    paper([best[1]], 'ghcask')
    p.e.load(open('/tmp/ghnaval_foot.st', 'rb').read()); [(lift(p, x, 1930), p.step([])) for x in range(608, 900, 4)]; a = next(a for a in range(0xE80, 0x1340, 0x40) if u(p.w(), a) and u(p.w(), a + 0x30) == 0xB966 and 60 < two(p.w(), a + 0x16) < 200); s, gun = p.e.save(), []   # 天井の細い砲台：コマ k は、真下から反時計回りに 22.5° ずつ。向く限り（左右 48/256 周）の外のコマは、いちばん近い向きの絵
    for k in range(16):
        p.e.load(s); v = min((128 - 16 * k) % 256, 176); v = max(v, 80)
        for _ in range(4): [p.e.data.memory.assign(0x7E0000 + a + q, '|u1', v) for q in AIM]; p.e.step([])
        gun.append(alone(sprite(p, a, 40)))
    paper(gun, 'ghstal')
    P = np.load('/tmp/ghnaval_talk.npy'); [Image.fromarray(P[i][7:47, 16:48].astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{k}.png')) for k, i in {'fort': 3, 'fort2': 5}.items()]


PIVOT = (-26, 18)   # 砲艦の砲身の付け根（右向きの時、物の位置から px）


HOVER = [0xDF47, 0xDCB3, 0xDD09, 0xDD5F, 0xDDB5, 0xDE10, 0xDE6B, 0xDEC6, 0xDF21, 0xDF6D]   # 浮く戦車の砲塔の姿


def core():
    """面 4-5：荷電粒子砲と、浮く戦車（体は 1 枚目の背景、砲塔は物）、戦車の横から出るロケット弾、壊れた通気口とタンクの絵 ghruin1〜3、壁の砲、要塞司令官と要塞の兵の顔 2 つずつ。先に ghcore.py の 3 つの面と route（状態 /tmp/ghcore_*.st）"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play, two, u; from ghcore import SHIFT, fly, slots, view; import bg
    p = Play('/tmp/ghcore_boss.st', 'ghcore_art'); p.save = lambda *a: None; got, rocket = {}, None
    body = Image.fromarray(bg.bgmap(p.e.save(), 0)[0]).crop((32, 0, 192, 64))
    for f in range(3600):   # 砲塔の姿：画面のまん中に近く、自機から離れたコマのうち、画素のいちばん少ない物
        w = p.w(); a = next(a for a in range(0xE80, 0x1340, 0x40) if u(w, a + 0x30) == 0xC088); x, k = two(w, a + 0x16), u(w, a + 8)
        if 60 < x < 190 and u(w, 0x1BA7) & 1:
            im = sprite(p, a, 60); q = np.array(im); q[100:] = 0; n = int((q[..., 3] > 0).sum())
            if n and (k not in got or n < got[k][0]): got[k] = n, Image.fromarray(q)
        for b in range(0xB80, 0xE00, 0x40):
            if rocket is None and u(w, b) == 0xE5D6 and 60 < two(w, b + 0x16) < 200 and abs(two(w, b + 0x16) - x) > 90: rocket = alone(sprite(p, b, 24))
        p.guard(); p.step([])
    print({hex(k): v[0] for k, v in got.items()}, '無い', [hex(k) for k in HOVER if k not in got])
    frames = []   # 位置（砲塔の物の位置）をまん中にした、一辺 240。体は、その左の端が −108、上の端が ＋22
    for k in HOVER:
        if k not in got: continue
        o = Image.new('RGBA', (240, 240)); o.paste(body, (120 - 108, 120 + 22)); t = got[k][1]; o.alpha_composite(t, (60, 60)); frames.append(o)
    paper(frames, 'ghhvt'); paper([rocket], 'ghlrk')
    def gun(state):   # 粒子砲は 2 枚の背景で描かれ、画面にしか出ない。画面を左右へ送りながら撮り、点ごとにいちばん多い色を取って、自機と爆発を消す。返す：地図の横 GUN[0]・縦 0 から
        p.e.load(open(f'/tmp/ghcore_{state}.st', 'rb').read()); p.e.step([]); X, Y = SHIFT['4-5B']; shots = []
        for x, y in ((700, 200), (560, 200), (900, 200), (620, 170), (980, 190)):
            for f in fly(p, x - X, y - Y, 130, 3, False):
                if f % 9 == 0: c = view(p); shots.append((c[0] + X + GUN[2] - GUN[0], c[1] + Y + GUN[3], np.array(p.e.img())[:200, :256, :3]))
        L = np.full((len(shots), 256, GUN[1] - GUN[0], 3), -1)
        for k, (x, y, im) in enumerate(shots):
            low = 164 if (np.abs(np.median(im[171:200, 60:230].reshape(-1, 3), 0) - [0, 38, 23]) < 9).all() else 200   # 会話の窓が出ていれば、その上まで
            for q in range(10, 246):
                if 0 <= x + q < L.shape[2]: v = np.arange(max(24, -y), low); v = v[v + y < 256]; L[k, v + y, x + q] = im[v, q]
        out = np.zeros(L.shape[1:], int)
        for y, x in np.ndindex(out.shape[:2]):
            v = L[:, y, x]; v = v[v[:, 0] >= 0]
            if len(v): c, n = np.unique(v, axis=0, return_counts=True); out[y, x] = c[n.argmax()]
        return out
    wall = np.array(Image.open(os.path.join(ROOT, 'bg', 'gh_4-5b.png')).convert('RGB')).astype(int)[:256, GUN[0]:GUN[1]]; full, bust = gun('gun'), gun('gunbroke'); bust[224:] = full[224:]; box = np.zeros(wall.shape[:2], bool); box[136:250, 756 - GUN[0]:974 - GUN[0]] = True; frames = []
    for q in (full, bust):
        op = (np.abs(q - wall).sum(2) > 24) & box; seen = np.zeros_like(op); todo = [(0, 0)]; seen[0, 0] = True   # 外からつながった地でない所を、砲の内とする
        while todo:
            y, x = todo.pop()
            for b, a in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= b < op.shape[0] and 0 <= a < op.shape[1] and not seen[b, a] and not op[b, a]: seen[b, a] = True; todo.append((b, a))
        o = Image.new('RGBA', (224, 224)); o.paste(alone(Image.fromarray(np.dstack([q, ~seen * 255]).astype(np.uint8)).crop((752 - GUN[0], 132, 976 - GUN[0], 252))), (0, 52)); frames.append(o)   # 絵のまん中は、物の位置（896, 192）から横 −32
    paper(frames, 'ghpbc')
    ruin = Image.open('/tmp/ghcore_broke.png').convert('RGBA')   # 台地の、壊れた後の絵：gunhazard_field.py が /tmp/ghcore_broke.st から作った地図の、通気口とタンクの 2 つの形
    for i, q in enumerate(RUIN): paper([ruin.crop(q)], f'ghruin{i + 1}')
    # 壁の砲：台に、30° おきの 5 つの向きの砲身。上 60° から下 60° の順。壁の右側にいる物の絵（左向き）
    p.e.load(open('/tmp/ghcore_maze.st', 'rb').read()); p.e.step([]); X, Y = SHIFT['4-5B']; cx, cy = 1688, 2808; wall = []
    for _ in fly(p, 1610 - X, cy - Y, 620, 2): pass
    for a in (-60, -30, 0, 30, 60):
        x, y = int(cx - 70 * np.cos(np.radians(a))), int(cy + 70 * np.sin(np.radians(a)))
        for _ in fly(p, x - X, y - Y, 150, 2): pass
        wall.append(alone(sprite(p, slots(p, 0xB85A)[0], 24)))
    paper(wall, 'ghwgun')
    P = np.load('/tmp/ghcore_talk.npy'); [Image.fromarray(P[i][7:47, 16:48].astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{k}.png')) for k, i in {'kom': 7, 'kom2': 5}.items()]; P = np.load('/tmp/ghcoreB_talk.npy'); [Image.fromarray(P[i][7:47, 16:48].astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{k}.png')) for k, i in {'nav': 5, 'nav2': 14}.items()]


RUIN = [(2088, 152, 2168, 232), (2336, 384, 2368, 424), (2416, 480, 2448, 536)]   # 壊れた通気口、タンクの 2 つの形
GUN = (640, 1120, -3, 1)   # 粒子砲のまわりの地図の横の幅と、画面の送りとの横・縦のずれ

DOCTOR = [0xF26A, 0xF1F7, 0xF20E, 0xF225, 0xF23C, 0xF253, 0xF26A, 0xF281, 0xF298]   # サカタの機体：立つ・歩く 8 枚



def speak(text, pages):
    """会話の文 $C6:text を、面 4-8 の始めの会話（$C4:6194）と替えて、頁の絵を取る。会いに行くのが遠い人の顔用。替えた ROM は、エミュレータが一時ファイルにだけ置く（gunhazard.py）"""
    at = 0x46194; assert bytes(data[at:at + 3]) == b'\xA9\xA9\x51'; data[at + 1:at + 3] = bytes([text & 255, text >> 8])
    from ghplay import SUIT, Play, two, u; from ghgale import lift; p = Play('/tmp/ghcruise_in.st', 'ghspeak'); p.save = lambda *a: None; x = cam(p.w())[0] + two(p.w(), SUIT + 0x16)
    while u(p.w(), 0x1CE4) == 0: x += 5; p.guard(); lift(p, x, cam(p.w())[1] + 60); p.step([])
    while len(p.pages) < pages: p.guard(); p.step(p.talk() or [])
    p.sheet(); return [q[0] for q in p.pages]


def safad():
    """面 4-8 の終わりへ移した、紅海連合のサファド総司令の顔（文 $C6:4087）"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); Image.fromarray(speak(0x4087, 3)[0][7:47, 16:48].astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', 'g_safad.png'))


def cruise():
    """面 4-8：盾の博士サカタの機体、巡航ミサイルの、炎の短いコマと長いコマ（頭を左の端にそろえる）、サカタの顔。先に ghcruise.py（状態 /tmp/ghcruise_*.st）"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play
    p = Play('/tmp/ghcruise_4.st', 'ghcruise_art'); p.save = lambda *a: None
    q = poses(p, '/tmp/ghcruise_4.st', 0xDBB6, 48, 900); paper([q[k] for k in DOCTOR], 'ghsak')
    p.e.load(open('/tmp/ghcruise_3.st', 'rb').read()); p.e.step([]); got = {}   # ミサイルは枠に番地が無いので、最初の 1 発（横 4 px／f）を、画面の物の絵から切る
    for f in range(1, 125):
        im = render2(parse2(p.e.save()), 3, 0x6000); box = im[92:120]; X = np.argwhere(box[..., 3].any(0))[:, 0]; X = X[X > 130]; n = len(X)
        if n in (40, 48) and X[-1] - X[0] == n - 1: got.setdefault(n, Image.fromarray(np.pad(box[8:24, X[0]:X[0] + n], ((16, 16), (0, 48 - n), (0, 0)))))
        p.guard(); p.step(p.talk() or [])
    paper([got[k] for k in (40, 48)], 'ghcrm')
    P = np.load('/tmp/ghcruise_talk.npy'); Image.fromarray(P[4][7:47, 16:48].astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', 'g_sakata.png'))


MERC = [0xEBED, 0xE770, 0xE818, 0xE8CC]   # 戦うジェノスの機体：ダッシュ・昇る・上りきる・落ちる


def home():
    """面 5-6：政府軍の可変機（アークの機体の色違い）、戦うジェノスの機体の姿（ghgen.png の 7 コマ目から足す）、隣人リンカーと兵とジェノスの顔。先に ghhome.py"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play, SUIT, two, u
    face = lambda q, k: Image.fromarray(q[7:47, 16:48].astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{k}.png'))
    p = Play('/tmp/ghhome_17.st', 'ghhome_art'); p.save = lambda *a: None
    def go(): p.put(0xF64, 180); p.guard(); p.step(p.talk() or [])
    recolor(p, 'gharc', 'ghlav', 180, go, 2600)
    p.e.load(open('/tmp/ghhome_31.st', 'rb').read()); p.e.step([]); got = {}; f = 0
    while set(MERC) - set(got):   # 自機が撃つと跳びかかり、盾を構えると突っこんでくる
        w = p.w(); k = u(w, 0xF48)
        x, y = two(w, 0xF56), two(w, 0xF5A)
        if k in MERC and k not in got and u(w, 0xF40) and 40 <= x <= 216 and 40 < y < 200 and abs(x - two(w, SUIT + 0x16)) > 60:
            im = alone(sprite(p, 0xF40, 40))
            if (np.array(im)[..., 3] > 0).sum() > 600: got[k] = im if u(w, 0xF4A) & 0x4000 else im.transpose(Image.FLIP_LEFT_RIGHT)
        p.put(0xF64, 600); p.guard(); p.step(p.talk() or (['R'] if f // 200 % 2 else ['LEFT'] + ['Y'] * (f % 6 < 3))); f += 1
    old = Image.open(os.path.join(OUT, 'ghgen.png')); paper([old.crop((80 * i, 0, 80 * i + 80, 80)) for i in range(6)] + [got[k] for k in MERC], 'ghgen')
    P = np.load('/tmp/ghhome_talk.npy'); [face(P[i], k) for k, i in HOME.items()]


HOME = {'linker': 12, 'linker2': 10, 'albert6': 25, 'genos2': 64, 'pilot': 41}   # 会話の頁 → 顔


GUARD = [0xF425, 0xF446, 0xF467, 0xF488, 0xF4A9, 0xF4CA, 0xF4EB, 0xF50C, 0xF685]   # 官邸の守備隊の機体：歩く 8 枚・ダッシュ
FAKE, CHIEF = [0xE514, 0xE4B4, 0xE4C0, 0xE4CC, 0xE4D8, 0xE4E4, 0xE4F0, 0xE4FC, 0xE508], [0xE713, 0xE71F, 0xE72B, 0xE737, 0xE743, 0xE74F, 0xE75B, 0xE767, 0xE773]   # 偽の大統領とフェルダー：立つ・走る 8 枚
USHER = [0xE5CE, 0xE5E0, 0xE604, 0xE63A]   # 官邸の兵：立つ・歩く 3 枚
PALACE = {'fake2': 7, 'felder': 21, 'felder2': 10, 'usher': 1, 'blue': 34}   # 会話の頁 → 顔


def people(p, state, slot, foe, L):
    """状態 state から、枠 slot に人 foe が出るまで右へ進み、絵の番地を L の順に書きこんで、姿を写す（左向き）"""
    from ghplay import two, u
    p.e.load(open(state, 'rb').read()); p.e.step([]); out = []
    while not (u(p.w(), slot + 0x30) == foe and 16 < two(p.w(), slot + 0x16) < 200): p.guard(); p.step(p.talk() or ['RIGHT'])
    k = u(p.w(), slot + 8)
    for _ in range(30):   # 絵の列が次へ進んだ直後から写す（しばらくは、書きこんだ番地のまま変わらない）
        if u(p.w(), slot + 8) != k: break
        p.step([])
    st = p.e.save()
    for k in L:
        p.e.load(st); p.e.step([])
        for a in range(0xE40, 0x1340, 0x40): p.put(a, 0) if a != slot else None
        for _ in range(4): p.put(slot + 8, k); p.put(slot + 0xC, 0); p.step([])
        im = alone(sprite(p, slot, 16)); out.append(im if u(p.w(), slot + 0xA) & 0x4000 else im.transpose(Image.FLIP_LEFT_RIGHT))
    return out


def camil():
    """面 4-2：砲艦から飛び出したカミーラ（ghcamil.png）。先に ghcamil.py"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play
    p = Play('/tmp/ghcamil_f300.st', 'ghcamil_art'); p.save = lambda *a: None; q = poses(p, '/tmp/ghcamil_f300.st', 0xD9B0, 16, 1150, own=True); paper([q[k] for k in CAMIL], 'ghcamil')


def palace():
    """面 5-7：官邸の守備隊の機体（ghgrd.png）、偽の大統領（ghfake.png）・フェルダー（ghfel.png）・官邸の兵（ghsol.png）と、その顔。先に ghpal.py"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play, two, u
    p = Play('/tmp/ghpal_16.st', 'ghpal_art'); p.save = lambda *a: None; best = {}
    for turn, hop in ((170, 230), (110, 310)):   # 爆発や煙の重ならないコマがそろうまで、動き方を変えて 2 度見る
        for k, im in poses(p, '/tmp/ghpal_16.st', 0xDF36, 32, 3000, keys=lambda f: ['RIGHT' if f // turn % 2 == 0 else 'LEFT'] + ['B'] * (f % hop < 30)).items():
            if k not in best or (np.array(im)[..., 3] > 0).sum() < (np.array(best[k])[..., 3] > 0).sum(): best[k] = im
    paper([best[k] for k in GUARD], 'ghgrd')
    for name, st, slot, foe, L in (('ghfake', '4', 0x1240, 0xD53A, FAKE), ('ghfel', '4', 0x1280, 0xD794, CHIEF), ('ghsol', '0', 0x11C0, 0xD5B8, USHER)): paper(people(p, f'/tmp/ghpal_{st}.st', slot, foe, L), name)
    P = np.load('/tmp/ghpal_talk.npy'); [Image.fromarray(P[i][7:47, 16:48].astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{k}.png')) for k, i in PALACE.items()]


CAPITAL = {'felder3': 16, 'felder4': 40, 'genos3': 31, 'genos4': 35, 'luke': 49}   # 会話の頁 → 顔
BRUTE = [0xC067, 0xC09A, 0xC0CD, 0xC100, 0xC133, 0xC166, 0xC199, 0xC1CC, 0xC39E, 0xC3D8, 0xC412, 0xC44A, 0xC489, 0xC4B4, 0xC514]   # 殴る機体：歩く 8 枚・昇る・宙・殴る 4 枚（1 f だけの C4E4 は C4B4 と同じ姿なので省く）・蹴り下ろす


def capital():
    """面 5-8：殴る機体（ghbru.png）と、アーク・ジェノスの会話の顔。先に ghcap.py"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play
    p = Play('/tmp/ghcap_0.st', 'ghcap_art'); p.save = lambda *a: None; q = poses(p, '/tmp/ghcap_0.st', 0xB4CE, 40, 4200, keys=lambda f: (['RIGHT'] if f < 260 or f // 150 % 2 == 0 else ['LEFT']) + ['B'] * (f % 230 < 30), often=True)
    print('無い', [hex(k) for k in BRUTE if k not in q]); paper([q[k] for k in BRUTE if k in q], 'ghbru')
    P = np.load('/tmp/ghcap_talk.npy'); [Image.fromarray(P[i][7:47, 16:48].astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{k}.png')) for k, i in CAPITAL.items()]


LUKE = [0xF42F, 0xF452, 0xF475, 0xF498, 0xF4BB, 0xF4DE, 0xF501, 0xF524, 0xF58D, 0xF5D3, 0xF7B7]   # ルークの機体：歩く 8 枚・踏みこむ・宙・ダッシュ


def way():
    """面 5-9：ルークの機体（ghluk.png）と砲弾（ghbolt.png）、ルークの会話の顔。先に ghway.py を終わりまで"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import SUIT, Play, u
    at = '/tmp/ghway_11.st'; p = Play(at, 'ghway_art'); p.save = lambda *a: None
    q = poses(p, at, 0xDC3E, 48, 3400, keys=lambda f: (['RIGHT'] if f // 150 % 2 == 0 else ['LEFT']) + ['B'] * (f % 230 < 30) + ['Y'] * (f % 300 < 20), often=True)
    print('無い', [hex(k) for k in LUKE if k not in q]); paper([q[k] for k in LUKE if k in q], 'ghluk')
    p.e.load(open(at, 'rb').read()); p.e.step([]); seen = {}
    for f in range(900):   # 砲弾：いちばん多く出た、まったく同じ絵（砲口の火の重ならない物）
        w = p.w(); p.put(SUIT + 0x24, 7000)
        for a in range(0x8C0, 0xE00, 0x40):
            if u(w, a) in (0xDF63, 0xDF66): im = sprite(p, a, 28).crop((3, 13, 35, 45)); z = seen.setdefault(im.tobytes(), [im, 0]); z[1] += im.getbbox() is not None
        t = p.talk(); p.step(t if t is not None else [])
    paper([max(seen.values(), key=lambda v: v[1])[0]], 'ghbolt')
    P = np.load('/tmp/ghway_talk.npy'); [Image.fromarray(P[i][7:47, 16:48].astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{k}.png')) for k, i in {'luke2': 25, 'luke3': 11}.items()]


def base():
    """面 5-4：色違いの砲台（ghgun2.png。絵は面 1-5c の ghgun と同じで、色の組だけが違う）。先に ghbase.py"""
    g = Game(); e = g.e
    def shot(a, n): w = e.ram()[WRAM]; x, y = word(w, a + 0x16) + 192, word(w, a + 0x1A) + 192; im = Image.new('RGBA', (640, 640)); im.paste(Image.fromarray(render2(parse2(e.save()), 3, 0x6000)), (192, 192)); return im.crop((x - n, y - n, x + n, y + n))
    guns(e, shot, [(st, 0x1180, turn, lambda st=st: e.load(open(f'/tmp/ghbase_{st}.st', 'rb').read())) for st, turn in (('roof', range(80, 177)), ('floor', range(-64, 65)))], 'ghgun2')


SLEIP = [0xB105 + 0x52 * i for i in range(16)] + [0xB625, 0xB677, 0xB6C9, 0xB71B, 0xB76D, 0xB7BF, 0xB811, 0xB8B5, 0xB907]   # スレイプニルの体：歩く 16 枚・しゃがむ 6 枚・昇る・落ちる・着く（跳ぶ頂きの B863 は、画面の上の端にかかって取れない）
POD, WOUND = [0xBA28, 0xB965, 0xB971, 0xB97D], [0xE049, 0xE04F, 0xE055, 0xE05B, 0xE061, 0xE067]   # 外れた頭：横・振り向く 3 枚。機体を降りたアーク：立つ・走る・かがむ 2 枚


def command():
    """面 5-5：スレイプニル（ghslp.png。頭のある 25 枚と、頭の外れた 25 枚）、その頭（ghslh.png）、機体を降りたアーク（ghcol.png）と、会話の顔。先に ghcommand.py を out と in で終わりまで"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import SUIT, Play, two, u
    at, low = '/tmp/ghcommand_in_18.st', '/tmp/ghcommand_in_low.st'; p = Play(at, 'ghcommand_art'); p.save = lambda *a: None; body = []
    for state, hp in ((at, 3200), (low, 70)):
        if state == low:   # 耐久を半分より減らし、頭が外れるまで進める
            p.e.load(open(at, 'rb').read()); p.e.step([])
            for f in range(160): p.put(0x1180 + 0x24, 70) if f > 5 else None; p.guard(); p.step(p.talk() or [])
            open(low, 'wb').write(p.e.save())
        q = poses(p, state, 0xC009, 78, 3300, 60, hp=hp, often=True)
        print('無い', [hex(k) for k in SLEIP if k not in q]); body += [q[k] for k in SLEIP if k in q]
    paper(body, 'ghslp')
    p.e.load(open(low, 'rb').read()); p.e.step([])
    for f in range(420): p.put(0x1180 + 0x24, 0) if f == 5 else None; p.put(0xF40 + 0x24, 3200); p.guard(); p.step(p.talk() or [])
    pod = '/tmp/ghcommand_in_pod.st'; open(pod, 'wb').write(p.e.save()); q = poses(p, pod, 0xC04F, 24, 2000, 27, hp=3200, often=True); paper([q[k] for k in POD], 'ghslh')
    p.e.load(open('/tmp/ghcommand_out_5.st', 'rb').read()); p.e.step([]); got = {}
    while set(WOUND) - set(got):
        w = p.w(); a = next((a for a in range(0xE40, 0x1340, 0x40) if u(w, a) and u(w, a + 0x30) == 0xDA30), None); k = a and u(w, a + 8)
        if k in WOUND and k not in got and two(w, a + 0x16) > 11: im = alone(sprite(p, a, 16)); got[k] = im if u(w, a + 0xA) & 0x4000 else im.transpose(Image.FLIP_LEFT_RIGHT)
        p.put(SUIT + 0x16, 210); p.guard(); p.step(p.talk() or [])
    paper([got[k] for k in WOUND], 'ghcol')


CRASH = {0xB2AA: [0xAAA1, 0xAAC4, 0xAAE7, 0xAB0A, 0xAB2D, 0xAB50, 0xAB73, 0xAB96, 0xABFF, 0xAC22, 0xAC4C, 0xAC6F, 0xAC92, 0xACB5, 0xACD8, 0xACFB, 0xAD1E, 0xAD41, 0xAD64, 0xAD87, 0xADAA],   # 隊長機：歩く 8 枚・上の銃を斜め上へ向ける・大砲を撃つ 12 枚
         0xB056: [0x8C19, 0x8C32, 0x8C4B, 0x8C64, 0x8C7D, 0x8C96, 0x8CAF, 0x8CC8, 0x8D41, 0x8D01, 0x8D21]}   # 迷彩の機体：歩く 8 枚・踏みこむ・昇る・落ちる


def crash(k):
    """面 6-1：隊長機（ghchf.png）と迷彩の機体（ghjun.png）。先に ghcrash.py を終わりまで。k＝定義。face なら、隊長の会話の顔"""
    if k == 'face': P = np.load('/tmp/ghcrash_talk.npy'); [Image.fromarray(P[i][7:47, 16:48].astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{n}.png')) for n, i in {'merc': 12, 'merc2': 16}.items()]; return
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play, u
    foe, name, n, room, hp, f_max = {'B2AA': (0xB2AA, 'ghchf', 72, 80, 700, 1100), 'B056': (0xB056, 'ghjun', 28, 26, 130, 1500)}[k]; p = Play('/tmp/ghcrash_17.st', 'ghcrash_art'); p.save = lambda *a: None
    for a in range(0xE80, 0x1340, 0x40):   # 隊長機は、一緒にいる機体を消してから
        if foe == 0xB2AA and u(p.w(), a) and u(p.w(), a + 0x30) == 0xB056: p.put(a, 0)
    p.e.step([]); at = f'/tmp/ghcrash_{k}.st'; open(at, 'wb').write(p.e.save())
    q = poses(p, at, foe, n, f_max, room, span=(72, 214) if foe == 0xB2AA else None, keys=lambda f: ['LEFT'] if foe == 0xB2AA else (['RIGHT'] if f // 160 % 2 else ['LEFT']) + ['B'] * (f % 230 < 30) + ['Y'] * (f % 300 < 20), own=True, hp=hp)   # 隊長機は、自機が左の端に離れている時に大砲を撃つ
    print('無い', [hex(i) for i in CRASH[foe] if i not in q]); paper([q[i] for i in CRASH[foe] if i in q], name)


def slug():
    """面 6-1：隊長機の大砲の弾（ghslug.png）。砲口の火から離れた所で切る。先に crash B2AA"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play, two, u
    p = Play('/tmp/ghcrash_B2AA.st', 'ghcrash_art'); p.save = lambda *a: None
    while True:
        w = p.w(); p.guard(); a = next((a for a in range(0x8C0, 0xE00, 0x40) if u(w, a) == 0xD8D3 and two(w, a + 0x16) < 120), None)
        if a: paper([sprite(p, a, 16)], 'ghslug'); return
        t = p.talk(); p.step(t if t is not None else ['LEFT'])


def wood():
    """面 6-2：ヘリが放す、近づいて自爆する機体（ghbom.png）と、副首相・パイロットの顔。先に ghwood.py を終わりまで"""
    P = np.load('/tmp/ghwood_talk.npy'); [Image.fromarray(P[i][7:47, 16:48].astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{n}.png')) for n, i in {'keel': 2, 'pilot': 9}.items()]
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play
    p = Play('/tmp/ghwood_4.st', 'ghwood_art'); p.save = lambda *a: None; q = poses(p, '/tmp/ghwood_4.st', 0xBBBD, 24, 3000, keys=lambda f: ['RIGHT'] if f // 160 % 2 else ['LEFT'], own=True, hp=60)
    print('無い', [hex(i) for i in WALKBOMB if i not in q]); paper([q[i] for i in WALKBOMB if i in q], 'ghbom')


def tent():
    """面 6-3：6 輪の装甲車（ghapc.png）と、壊れた樽 1 つ・木箱・積んだ樽の絵 ghruin4〜6。先に ghtent.py を終わりまで、続けて ghtent.py broke"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import SUIT, Play, two, u
    p = Play('/tmp/ghtent_tank.st', 'ghtent_art'); p.save = lambda *a: None; got = {}
    for f in range(2000):   # 姿と、砲の向きの欄 $28（0 斜め上、2 水平、6 斜め下）ごとに、出たコマを数える。欄が替わってから絵が替わるまで遅れがあるので、斜めは、水平に無い絵から選ぶ
        w = p.w(); p.guard(); p.put(SUIT + 0x24, 7000); b = next((a for a in range(0xE80, 0x1340, 0x40) if u(w, a) and u(w, a + 0x30) == 0xB5EE), None)
        if b:
            p.put(b + 0x24, 800); x = two(w, b + 0x16)
            if 42 < x < 214 and abs(x - two(w, SUIT + 0x16)) > 8:
                im = sprite(p, b, 40, True); im = im if u(w, b + 0xA) & 0x4000 else im.transpose(Image.FLIP_LEFT_RIGHT); z = got.setdefault((u(w, b + 8), w[b + 0x28]), {}).setdefault(im.tobytes(), [im, 0]); z[1] += 1
        t = p.talk(); p.step(t if t is not None else (['RIGHT'] if f // 200 % 2 else ['LEFT']) + ['B'] * (f % 160 < 60))
    flat = lambda k: max(got[k, 6].values(), key=lambda v: v[1]); tilt = lambda k, way: max((v for q, v in got[k, way].items() if v[0].tobytes() != flat(k)[0].tobytes()), key=lambda v: v[1])
    paper([flat(0x981F)[0], flat(0x9845)[0], *[tilt(k, way)[0] for way in (0, 6) for k in (0x981F, 0x9845)], *[flat(k)[0] for k in (0x986B, 0x9882, 0x98A3)]], 'ghapc')
    broke = Image.open('/tmp/ghtent_broke.png').convert('RGBA')   # 壊れた後の地図：gunhazard_field.py が /tmp/ghtent_broke.st から作る
    for i, (x, y, l, t, r, b) in enumerate([(872, 232, -8, -8, 8, 8), (1512, 376, -24, -24, 8, 8), (2952, 360, -24, -24, 8, 8)]): paper([broke.crop((x + l, y + t, x + r, y + b))], f'ghruin{i + 4}')


ROCKETEER = [0x8DF6, 0x8E14, 0x8E32, 0x8E50, 0x8E6E, 0x8E8C, 0x8EAA, 0x8EC8, 0x8EE6, 0x8F30, 0x8F71, 0x9086, 0x90CB, 0x90EC, 0x9114, 0x9164, 0x913C]   # 肩にロケット砲の機体：歩く 8 枚・昇る・宙・踏みこむ・構える・殴る 5 枚


def den():
    """面 6-3 の地下の基地：肩にロケット砲の機体（ghrok.png）。先に ghden.py"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play
    p = Play('/tmp/ghden_foe.st', 'ghden_art'); p.save = lambda *a: None; q = poses(p, '/tmp/ghden_foe.st', 0xB090, 40, 2600, keys=lambda f: (['RIGHT'] if (f + 75) // 150 % 2 == 0 else ['LEFT']) + ['B'] * ((f + 75) % 230 < 30), own=True, hp=150)
    print('無い', [hex(i) for i in ROCKETEER if i not in q]); paper([q[i] for i in ROCKETEER if i in q], 'ghrok')


BISHOP = [0xA3DF + 35 * i for i in range(8)] + [0xA583, 0xA5AD, 0xA560, 0xA74E, 0xA5D7]   # ビショップ：歩く 8 枚・昇る・頂き・踏みこむ・盾を構える・落ちる
VILLAGER = [0xE9BD, 0xE9C3, 0xE9C9, 0xE9D5, 0xEA11, 0xEA17]   # 村人：男が立つ・歩く 2 枚（3 枚目 E9CF は、倒れている女の上を歩く所でしか出ず、重なって取れない）・手を振る・倒れている、女が倒れている


def jang():
    """面 6-4：ビショップの機体（ghbis.png）・村人（ghjan.png）・火の照り返し（ghheat.png）と、ビショップ・村長の顔。先に ghjang.py を終わりまで（/tmp/ghjang_red.st は、火の回った後の状態。地図 gh_6-4_red.png もこの状態から）"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from collections import Counter; from ghplay import SUIT, Play, cam, two, u
    p = Play('/tmp/ghjang_5.st', 'ghjang_art'); p.save = lambda *a: None
    if len(sys.argv) < 3: q = poses(p, '/tmp/ghjang_5.st', 0xBBFD, 40, 3000, keys=lambda f: (['RIGHT'] if (f + 75) // 150 % 2 == 0 else ['LEFT']) + ['B'] * ((f + 75) % 230 < 30), own=True, hp=600)
    if len(sys.argv) < 3: print('無い', [hex(i) for i in BISHOP if i not in q]); paper([q[i] for i in BISHOP if i in q], 'ghbis')
    night, red, faces = {}, {}, {}
    for st, n, got in (('in', 900, night), ('2', 900, night), ('8', 2300, red)):   # 村人：姿ごとに、画素のいちばん少ない絵（すぐそばに倒れている人の重ならない物）。夜（ghjan.png）と、火の回った後（ghjan_red.png）
        p.e.load(open(f'/tmp/ghjang_{st}.st', 'rb').read()); p.e.step([]); p.pages = []
        for f in range(n):
            w = p.w(); p.put(SUIT + 0x24, 7000); t = p.talk()
            for a in range(0xE40, 0x1340, 0x40):
                if (f % 4 == 0 or st == '8' and f > 1700) and u(w, a) and u(w, a + 0x30) in (0xD920, 0xD968) and 16 < two(w, a + 0x16) < 240 and two(w, a + 0x1A) < (160 if t is not None else 208):
                    im = sprite(p, a, 16, True)
                    if im.getbbox() is None or st == '8' and f < 400: continue   # 空が赤く替わるまで待つ
                    im = alone(im); im = im if u(w, a + 0xA) & 0x4000 else im.transpose(Image.FLIP_LEFT_RIGHT); z = got.setdefault(u(w, a + 8), {}).setdefault(im.tobytes(), [im, 0]); z[1] += 1
            if t is not None and f % 3 == 0 and p.pages: faces.setdefault((st, len(p.pages)), []).append(np.array(p.e.img().convert('RGB'))[175:215, 16:48])
            p.step(t if t is not None else ['LEFT'] if st == '8' and two(w, SUIT + 0x16) + cam(w)[0] > 3096 else ['RIGHT'] if st != '8' else [])
    print('村人', *[{hex(k): len(v) for k, v in q.items()} for q in (night, red)]); night, red = ({k: min((z[0] for z in v.values()), key=lambda im: (np.array(im)[..., 3] > 0).sum()) for k, v in q.items()} for q in (night, red))
    dye = {}; [dye.update(zip(map(tuple, np.array(red[k]).reshape(-1, 4)), map(tuple, np.array(night[k]).reshape(-1, 4)))) for k in red if k in night and (np.array(red[k])[..., 3] == np.array(night[k])[..., 3]).all()]
    for k in VILLAGER:
        if k in red and k not in night: night[k] = Image.fromarray(np.array([dye.get(tuple(q), (255, 0, 255, 255)) for q in np.array(red[k]).reshape(-1, 4)], np.uint8).reshape(32, 32, 4))   # 歩く姿は火の回った後にしか無いので、夜の色へ替える
    for q, name in ((night, 'ghjan'), (red, 'ghjan_red')): print('無い', [hex(k) for k in VILLAGER if k not in q]); paper([q.get(k, night[k]) for k in VILLAGER if k in night], name)
    print('顔', {k: len(v) for k, v in faces.items()}); [Image.fromarray(np.median(faces[k], 0).astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{n}.png')) for n, k in {'bishop': ('2', 4), 'bongo': ('8', 9)}.items()]   # 砂あらしの線は、コマの中央の値で消える
    # 火の照り返し：画面の行ごとに、手前の地図の色に足されている色（会話の窓の無い時。いちばん多い色。ゆらぐ模様の濃淡は取らない）
    ground = np.array(Image.open(os.path.join(ROOT, 'bg', 'gh_6-4_red.png')).convert('RGBA')).astype(int); p.e.load(open('/tmp/ghjang_red.st', 'rb').read()); p.e.step([]); C = [Counter() for _ in range(224)]
    for f in range(170):
        t = p.talk(); c = cam(p.w()); p.step(t if t is not None else [])
        if f < 120: continue
        im = np.array(p.e.img().convert('RGB')).astype(int); fg = ground[c[1] + 1:c[1] + 225, c[0]:c[0] + 256]
        for v in range(24, 224): on = fg[v, :, 3] > 0; C[v].update(map(tuple, im[v][on] - fg[v][on][:, :3]))
    row = lambda v: np.maximum(0, C[v].most_common(1)[0][0]) if C[v] else np.array([16, 0, 0]); im = np.array([row(max(v, 24)) for v in range(224)]); im = np.maximum.accumulate(im)
    print('照り返し', im[::12].tolist()); Image.fromarray(np.dstack([np.repeat(im[:, None], 256, 1), np.full((224, 256), 255)]).astype(np.uint8)).save(os.path.join(OUT, 'ghheat.png'))


def trail():
    """面 6-5：照明弾の筒（ghsig.png）と、開いた後に背景へ足される光（ghflr.png。画面の大きさ）。先に ghtrail.py・ghguide.py（/tmp/ghguide_1.st は、吊り橋に着いた時の状態）"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import SUIT, Play
    p = Play('/tmp/ghguide_1.st', 'trail'); p.save = lambda *a: None; shot = {}
    for f in range(71): shot[f] = np.array(p.e.img().convert('RGB'))[:224, :256].astype(int); [p.put(SUIT + o, 0) for o in (12, 14, 16, 18)]; p.step([])
    on = (shot[50] != shot[40]).any(2); on[:36] = on[90:] = False; on[:, :180] = False; v, h = np.where(on); print('筒', h.min(), h.max(), v.min(), v.max())
    tube = np.zeros((16, 16, 4), np.uint8); y, x = (v.min() + v.max() + 1) // 2 - 8, (h.min() + h.max() + 1) // 2 - 8; tube[..., :3] = shot[50][y:y + 16, x:x + 16]; tube[..., 3] = on[y:y + 16, x:x + 16] * 255; Image.fromarray(tube).save(os.path.join(OUT, 'ghsig.png'))
    d = np.maximum(shot[68] - shot[40], 0); d[150:] = 0; d[:, :120] = 0; mid = [(q.min() + q.max()) / 2 for q in np.where(d[40:].sum(2) > 600)]; cy, cx = round(mid[0]) + 40, round(mid[1]); print('光の中心', cx, cy)
    for y in range(cy): d[y] = d[2 * cy - y] if 2 * cy - y < 224 else 0   # 上の半分は計器・月・筒と重なるので、下の半分を写す
    for x in range(247, 256): d[:, x] = d[:, 2 * cx - x]                   # 右の端は画面の枠
    Image.fromarray(np.dstack([d, np.full((224, 256), 255)]).astype(np.uint8)).save(os.path.join(OUT, 'ghflr.png'))


WALKBOMB = [0x9DAF, 0x9DBF, 0x9DCF, 0x9DDF, 0x9DEF, 0x9DFF, 0x9E0F, 0x9E1F, 0x9E2F, 0x9E3F, 0x9E4F, 0x9E8F, 0x9E9F]   # 自爆する機体：歩く 8 枚、座りこむ 1 枚と震える 2 枚、落ちる 2 枚


def cave():
    """面 6-6：底の水（ghsea.png。64 px で横にくり返す 7 コマ。上から 9 行めが水面）・アクセルの機体（ghaxl.png）・首相（ghelg.png）・2 人の顔・水しぶき（ghsplash.png。物の点が水面）。先に ghcave.py と ghcave.py deep"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghden import carry; from ghplay import SUIT, Play, cam, two, u
    p = Play('/tmp/ghcave_go.st', 'ghcave_art'); p.save = lambda *a: None; path = os.path.join(OUT, 'ghsea.png')
    def seen(x, y, n):
        carry(p, x, y, 16); out = []
        for _ in range(n): c = cam(p.w()); p.put(SUIT + 0x16, x - c[0]); p.put(SUIT + 0x1A, y - c[1]); p.put(SUIT + 0x10, 0); p.guard(); p.step([]); veil(p.e.save(), 'ghsea'); out.append(np.array(Image.open(path))[:, :64])
        return out
    waves = []
    for q in seen(900, 2350, 56):
        if not any((q[:32] == o[:32]).all() for o in waves): waves.append(q)
    low = seen(900, 2440, 1)[0]; tall = np.concatenate([waves[0][:176], low[176:], low[:32]]); print('水のコマ', len(waves))
    Image.fromarray(np.concatenate([np.concatenate([q[:32], tall[32:]]) for q in waves], 1)).save(path)
    got = {}; p.e.load(open('/tmp/ghcave_go.st', 'rb').read()); p.e.step([]); carry(p, 700, 2225, 12)
    for f in range(40):   # 自機を水面へ落とす
        w = p.w(); c = cam(w)
        if f < 30: p.put(SUIT + 0x16, 700 - c[0]); p.put(SUIT + 0x1A, 2225 + 3 * f - c[1])
        p.guard(); p.step([]); w = p.w()
        for a in range(0x2C0, 0xE00, 0x30):
            if u(w, a) == 0x9F64 and u(w, a + 8) not in got: got[u(w, a + 8)] = sprite(p, a, 40, True)
    print('水しぶき', [hex(k) for k in got]); paper([got[k] for k, n in ((0xFA77, 1), (0xFA82, 3), (0xFA9C, 6), (0xFABB, 3), (0xFAD0, 3), (0xFAE0, 3)) for _ in range(n)], 'ghsplash'); got = {}
    for st, n in (('7', 60), ('12', 400), ('15', 200)):
        p.e.load(open(f'/tmp/ghcave_{st}.st', 'rb').read()); p.e.step([])
        for f in range(n):
            w = p.w(); p.put(SUIT + 0x24, 7000)
            for a in range(0xE80, 0x1340, 0x40):
                if f % 5 == 0 and u(w, a) and u(w, a + 0x30) in (0xDC82, 0xD53A):
                    im = sprite(p, a, 24 if u(w, a + 0x30) == 0xDC82 else 16, True); k = u(w, a + 8); size = (np.array(im)[..., 3] > 0).sum()
                    if size and (k not in got or size < got[k][1]): got[k] = im, size
            p.step(p.talk() or [])
    paper([got[0xF7DA][0]], 'ghaxl'); paper([got[k][0] for k in (0xE520, 0xE514, 0xE52C)], 'ghelg'); talk = np.load('/tmp/ghcave_talk.npy')
    for i, name in ((10, 'axel'), (32, 'axel2'), (31, 'elgar')): Image.fromarray(talk[i][7:47, 16:48]).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{name}.png'))


BALMING = [0xA862, 0xA88B, 0xA8B1, 0xA8D7, 0xA8FD, 0xA923, 0xA949, 0xA96F, 0xAA07, 0xAA2D, 0xAD98, 0xADE4, 0xABF7, 0xAC2A, 0xAC55, 0xAC85, 0xACB5, 0xACE5, 0xAD15]   # バルミングの機体：歩く 8 枚・踏みこむ・昇る・宙・蹴る・腕の盾を立てる・拳を出す 6 枚


def peace():
    """面 6-7：バルミングの機体（ghbal.png）・首相（ghpm.png：立つ・歩く 8 枚・うずくまる）・キール（ghkeel.png：構える・歩く 3 枚・撃つ・火・倒れる）・車（ghsedan.png）と、3 人の顔。先に ghpeace.py・ghpeace.py deep・ghpeace.py on"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import SUIT, Play, cam, two, u
    p = Play('/tmp/ghpeace_on.st', 'ghpeace_art'); p.save = lambda *a: None
    q = poses(p, '/tmp/ghpeace_on.st', 0xBC85, 48, 1900, keys=lambda f: ['LEFT'] if f // 200 % 2 else ['RIGHT'], own=True, hp=8000)
    print('無い', [hex(i) for i in BALMING if i not in q]); paper([q[i] for i in BALMING if i in q], 'ghbal')
    layer = lambda n: Image.fromarray(render2(parse2(p.e.save()), 3, 0x6000, sel=lambda o: o['pal'] == n)); men, keel, car, fist = {}, {}, None, None
    p.e.load(open('/tmp/ghpeace_on.st', 'rb').read()); p.e.step([])   # 拳から出る光る弾は、色の組 6
    for f in range(1000):
        w = p.w()
        for a in range(0xBC0, 0xE00, 0x40):
            x, y = two(w, a + 0x16), two(w, a + 0x1A)
            if fist is None and u(w, a + 8) == 0xAE22 and 24 < x < 232: q = layer(6).crop((x - 24, y - 24, x + 24, y + 24)); fist = q if q.getbbox() == (8, 17, 40, 33) else None
        p.guard(); p.step(p.talk() or (['LEFT'] if f // 200 % 2 else ['RIGHT']))
    paper([fist], 'ghfist')
    def man(a): im = sprite(p, a, 16, True); return im if u(p.w(), a + 0xA) & 0x4000 else im.transpose(Image.FLIP_LEFT_RIGHT)
    p.e.load(open('/tmp/ghpeace_6.st', 'rb').read()); p.e.step([]); p.pages = []; seen = None; SHOT = dict(zip((191, 198, 204, 230, 228, 916), range(1, 7)))
    for f in range(2300):
        w = p.w(); c = cam(w); t = p.talk(); seen = f if seen is None and u(w, 0x1CE4) == 7 else seen
        for a in range(0xE40, 0x1340, 0x40):
            if not u(w, a) or f % 4 or u(w, a + 0x30) not in (0xD53A, 0xD580): continue
            x, y = two(w, a + 0x16), two(w, a + 0x1A)
            if u(w, a + 0x30) == 0xD580: car = car or (f == 100 and x == 1079 - c[0] and alone(layer(3).crop((x - 32, y - 32, x + 32, y + 32)))) or None; continue
            if u(w, a + 8) not in men: men[u(w, a + 8)] = man(a)
        if f in SHOT or f == 281: x = (1064 if f > 230 else 1072 + max(0, 223 - f)) - c[0]; keel[SHOT.get(f, 0)] = layer(7).crop((x - 16, 423 - c[1] - 16, x + 16, 423 - c[1] + 16))
        p.guard(); p.put(0xE40 + 0x24, 600); p.step(t if t is not None else [])
    p.e.load(open('/tmp/ghpeace_A.st', 'rb').read()); p.e.step([])   # 歩く姿は、車（同じ色の組）のそばを離れた終わりの場面から
    for f in range(170):
        w = p.w(); a = next(a for a in range(0xE40, 0x1340, 0x40) if u(w, a) and u(w, a + 0x30) == 0xD53A)
        if two(w, a + 0x16) + cam(w)[0] < 880: men[u(w, a + 8)] = man(a)
        p.guard(); p.step(p.talk() or [])
    print([hex(k) for k in men], sorted(keel)); paper([men[k] for k in (0xE520, 0xE4B4, 0xE4C0, 0xE4CC, 0xE4D8, 0xE4E4, 0xE4F0, 0xE4FC, 0xE508, 0xE544)], 'ghpm'); paper([keel[k] for k in sorted(keel)], 'ghkeel'); paper([car], 'ghsedan'); talk = np.load('/tmp/ghpeace_talk.npy')
    for i, name in ((21, 'elgar2'), (25, 'keel2'), (26, 'balm'), (29, 'balm2')): Image.fromarray(talk[i][7:47, 16:48]).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{name}.png'))


SCHWARZ = [0xC9DA, 0xC9FB, 0xCA1C, 0xCA3D, 0xC7C3, 0xC977, 0xC998, 0xC9B9, 0xCB5D, 0xC903, 0xC924]   # 面 7-1 のシヴァルツの機体：歩く 8 枚・踏みこむ・昇る・宙
DIVER = [0xCD46, 0xCD67, 0xCD88, 0xCDA9, 0xCDCA, 0xCDEB, 0xCE0C, 0xCE2D, 0xCE76, 0xCE9E]   # 水中用の機体：歩く 8 枚・腕を出す・宙
RUIN71 = {7: (984, 264, -40, -72, 64, 144), 8: (1720, 88, -24, -24, 32, 32), 9: (1240, 520, -24, -40, 32, 64), 10: (1944, 72, -40, -40, 64, 64), 11: (1944, 136, -40, -24, 64, 48)}   # 壊れたタンク 5 種：物の横・縦と、替わる絵の左・上・幅・高さ


def plant():
    """面 7-1：シヴァルツの機体（ghsch.png）・水中用の機体（ghdiv.png）・作業員（ghhand.png：立つ・走る 4 枚・手を振る）・作業機械の腕の部品（ghcrane.png：台車・鎖の輪・鎖の板・手首・頭。右の腕の向き）と頭の筒（ghnoz.png。下から反時計回りの 16 コマ）・壊れたタンク 5 種（ghruin7〜11.png）・顔。先に ghplant.py の deep・fly・duel・broke・sea と、gunhazard_field.py /tmp/ghplant_broke.st /tmp"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplant import glide; from ghplay import Play, two, u
    from snesgfx import obj_list
    p = Play('/tmp/ghplant_2D.st', 'ghplant_art'); p.save = lambda *a: None; way = lambda f: ['LEFT'] if f // 200 % 2 else ['RIGHT']
    for name, st, foe, n, fm, hp, L in (('ghsch', '2D', 0xB74A, 48, 1900, 800, SCHWARZ), ('ghdiv', 'sea', 0xBA9B, 40, 1500, 500, DIVER)):
        q = poses(p, f'/tmp/ghplant_{st}.st', foe, n, fm, keys=way, own=True, hp=hp); print('無い', [hex(i) for i in L if i not in q]); paper([q[i] for i in L if i in q], name)
    p.e.load(open('/tmp/ghplant_16.st', 'rb').read()); p.e.step([]); at, got = [(1048, 200), (1250, 560), (1230, 560)], {}
    for f in range(300):
        w = p.w()
        if at and glide(p, *at[0]): at.pop(0)
        for a in range(0xE40, 0x1340, 0x40):
            if u(w, a) and u(w, a + 0x30) == 0xD4C2 and 16 < two(w, a + 0x16) < 240 and 24 < two(w, a + 0x1A) < 200:
                im = sprite(p, a, 16, True)
                if im.getbbox() is None: continue
                im = alone(im); im = im if u(w, a + 0xA) & 0x4000 else im.transpose(Image.FLIP_LEFT_RIGHT); m = int((np.array(im)[..., 3] > 0).sum()); k = u(w, a + 8); got[k] = min(got.get(k, (m, im)), (m, im), key=lambda v: v[0])
        p.guard(); p.step(p.talk() or [])
    paper([got[k][1] for k in (0xE490, 0xE484, 0xE48A, 0xE496, 0xE48A, 0xE49C)], 'ghhand')
    p.e.load(open('/tmp/ghplant_3E.st', 'rb').read()); p.e.step([]); parts, noz = {}, {}   # 腕の部品は、物の絵の番号ごとに 1 つずつ描く
    for f in range(1240):
        if f > 150 and f % 10 == 0:
            st = parse2(p.e.save()); O = [o for o in obj_list(st, 3) if o['y'] < 224 or o['size'] == 32]
            for o in O:
                one = lambda: Image.fromarray(render2(st, 3, 0x6000, sel=lambda q: (q['x'], q['y'], q['name'], q['pal']) == (o['x'], o['y'], o['name'], o['pal'])))
                if o['pal'] == 6 and o['hf'] and o['name'] not in parts and 0 < o['x'] < 256 - o['size'] and (o['y'] < 150 or o['name'] == 256): r = 16; cut = Image.new('RGBA', (300, 300)); cut.paste(one(), (20, 20)); cx, cy = o['x'] + o['size'] // 2 + 20, (o['y'] - 256 if o['y'] > 224 else o['y']) + 1 + o['size'] // 2 + 20; parts[o['name']] = cut.crop((cx - r, cy - r, cx + r, cy + r))
                if o['pal'] == 5 and not o['hf'] and o['name'] not in noz and 0 < o['x'] < 240: noz[o['name']] = one().crop((o['x'], o['y'] + 1, o['x'] + 16, o['y'] + 17))
        p.guard(); p.step(p.talk() or [])
    print('部品', sorted(parts), sorted(noz)); paper([parts[k] for k in (256, 260, 262, 292, 328)], 'ghcrane'); low = [noz[k] for k in (364, 264, 266, 268, 270)]; up = [q.transpose(Image.FLIP_TOP_BOTTOM) for q in low[:4]][::-1]; right = low + up
    paper(right + [q.transpose(Image.FLIP_LEFT_RIGHT) for q in right[1:8]][::-1], 'ghnoz')
    broke = Image.open('/tmp/gh_ghplant_broke.png').convert('RGBA')
    for i, (x, y, l, t, W, H) in RUIN71.items(): paper([broke.crop((x + l, y + t, x + l + W, y + t + H))], f'ghruin{i}')
    for sheet, L in (('ghplant_talk', ((1, 'regnev'), (22, 'hand'), (17, 'bishop2'))), ('ghplant2_talk', ((19, 'shiv'), (26, 'shiv2'))), ('ghplant3_talk', ((11, 'shiv3'), (13, 'shark')))):
        talk = np.load(f'/tmp/{sheet}.npy')
        for i, name in L: Image.fromarray(talk[i][7:47, 16:48]).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{name}.png'))


def rail():
    """面 7-2：トラック（ghtruck.png：4 台それぞれに、車輪の 2 コマと、荷台の焼けた 2 コマ。1 コマ 128 px 四方で車輪の下端は 96 行目）・街灯（ghlamp.png：画面の横 32 px ごとの灯の向き 8 枚）・ヘリ（ghjet.png：回転翼の 2 コマ）・霧（ghmist.png）・兵士の正面の顔。先に ghrail.py を終わりまで。
    トラックは物の絵でなく、画面の途中で差し替わる地図（VRAM $5000 語）に描かれている"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play, two, u, cam
    import bg; regs = bg.regs
    def low(ppu): r, m = regs(ppu); r[0] = dict(r[0], sc=0x5000, scs=0); return r, m
    def truck(p):
        bg.regs = low; im = Image.fromarray(bg.bgmap(p.e.save(), 0)[0].astype('uint8')); bg.regs = regs; o = Image.new('RGBA', (128, 128)); o.paste(im.crop((0, 0, 128, 64)), (0, 32)); return o.transpose(Image.FLIP_LEFT_RIGHT)
    p = Play('/tmp/ghrail_1.st', 'ghrail_art'); p.save = lambda *a: None; got, keep, lamp, heli = {}, {}, {}, {}
    def tick(f, keys, foes=True):
        w = p.w()
        for a in range(0xF00, 0x12C0, 0x40):
            if u(w, a) and (foes or u(w, a + 0x30) == 0xAF8A): p.put(a + 0x24, 0)
        p.guard(); p.step(p.talk() or keys)
    for f in range(560):   # 橋の端から端まで歩き、画面に 1 台だけの時の地図を取る
        tick(f, ['LEFT'] if 130 < f < 260 else ['RIGHT'] if f > 260 else []); c = {200: 0, 250: 0, 360: 1, 390: 1, 420: 2, 450: 2, 510: 3, 540: 3}.get(f)
        if c is not None: got.setdefault(c, []).append(truck(p)); keep.setdefault(c, p.e.save())
        if f > 300:
            st = parse2(p.e.save()); im = np.array(render2(st, 3, 0x6000, sel=lambda o: o['pal'] == 3)); col = np.where(im[140:150, :, 3].any(0))[0]
            for g in np.split(col, np.where(np.diff(col) > 3)[0] + 1) if len(col) else []:
                x = int(g[0] + g[-1]) // 2 + 1
                if len(g) > 8 and 14 < x < 242: k = Image.new('RGBA', (92, 92)); k.paste(Image.fromarray(im[60:152, x - 14:x + 14]), (32, 0)); lamp.setdefault(x >> 5, k)
    for c, b in keep.items():
        p.e.load(b); p.e.step([]); area = lambda q: int((np.array(q)[..., 3] > 0).sum())
        for f in range(200):
            tick(0, []); p.put(min((0xE80, 0xEC0), key=lambda a: abs(two(p.w(), a + 0x16) - 64)) + 0x24, 0); q = truck(p)
            if area(q) < area(got[c][0]) - 200 and q.tobytes() not in [v.tobytes() for v in got[c]]: got[c].append(q)
            if len(got[c]) > 3: break
    for k, L in sorted(got.items()): print('車輪', k, len(L), len({q.tobytes() for q in L}))
    paper([q for _, L in sorted(got.items()) for q in L], 'ghtruck'); paper([lamp[k] for k in range(8)], 'ghlamp')
    p.e.load(open('/tmp/ghrail_1.st', 'rb').read()); p.e.step([])
    for f in range(560):
        tick(f, [], False); w = p.w(); H = [a for a in range(0xF00, 0x1340, 0x40) if u(w, a) and u(w, a + 0x30) == 0xB6D8]
        X = [two(w, a + 0x16) for a in H]
        if not H or not 58 < X[0] < 198 or any(abs(x - X[0]) < 130 for x in X[1:]): continue
        x, y, t = two(w, H[0] + 0x16), two(w, H[0] + 0x1A), u(w, H[0] + 0xA); o = Image.fromarray(render2(parse2(p.e.save()), 3, 0x6000, sel=lambda q: q['pal'] == t >> 9 & 7)); c = Image.new('RGBA', (144, 144)); c.paste(o.crop((x - 72, y - 60, x + 72, y + 60)), (0, 12)); heli.setdefault(len(heli) if len(heli) < 2 and not any(q.tobytes() == (c if t & 0x4000 else c.transpose(Image.FLIP_LEFT_RIGHT)).tobytes() for q in heli.values()) else 9, c.transpose(Image.FLIP_LEFT_RIGHT) if not t & 0x4000 else c)
    paper([heli[0], heli[1]], 'ghjet')
    row = np.array([min(120, max(0, int((v - 118) * 1.5)) // 8 * 8) for v in range(224)]); Image.fromarray(np.dstack([np.repeat(np.repeat(row[:, None, None], 256, 1), 3, 2), np.full((224, 256, 1), 255)]).astype(np.uint8)).save(os.path.join(OUT, 'ghmist.png'))
    Image.fromarray(np.load('/tmp/ghrail_talk.npy')[2][7:47, 16:48]).save(os.path.join(ROOT, 'sprites', 'faces', 'g_shark2.png'))


def fleet():
    """面 7-3：空（gh_7-3sky_far.png。画面に止まっている雲。VRAM の $5000 語の地図）・後ろの艦（gh_7-3ship_far.png）・海面の裏（gh_7-3_far.png。地図と同じ縦の 512 px）・壊れたノズル 2 種（ghruin12・13.png）。先に ghfleet.py・ghfleet.py run と、gunhazard_field.py 7-3・gunhazard_field.py /tmp/ghfleet_n17.st（どちらも /tmp へ）"""
    import struct
    from snesgfx import blocks, rgb555
    BG = os.path.join(ROOT, 'bg'); b = blocks(open('/tmp/ghfleet_n5.st', 'rb').read()); V = np.frombuffer(b['VRA'], np.uint8); cg = np.frombuffer(b['PPU'][63:575], '>u2'); im = np.zeros((256, 256, 4), np.uint8)
    for i, e in enumerate(V.view('<u2')[0x5000:0x5400].tolist()):
        q = np.unpackbits(V[0x6000 + (e & 0x3FF) * 16:][:16].reshape(8, 2, 1), axis=2); t = q[:, 0] + 2 * q[:, 1]; y, x = divmod(i, 32); t = t[:, ::-1] if e & 0x4000 else t; t = t[::-1] if e & 0x8000 else t
        for c in range(4): im[y * 8:y * 8 + 8, x * 8:x * 8 + 8][t == c] = (*rgb555(int(cg[(e >> 10 & 7) * 4 + c])), 255)
    Image.fromarray(np.roll(im, -1, 0)).save(os.path.join(BG, 'gh_7-3sky_far.png'))   # 画面の 1 行めは、絵の 2 行め（測）
    st = open('/tmp/ghfleet_n5.st', 'rb').read(); i = st.find(b['PPU']); p = bytearray(b['PPU']); struct.pack_into('>H', p, 14 + 11, 0x5C00); Image.fromarray(bg.bgmap(st[:i] + bytes(p) + st[i + len(p):], 1)[0]).save(os.path.join(BG, 'gh_7-3ship_far.png'))   # 後ろの艦：水面より上の行だけ、2 枚目の背景の地図が $5C00 語に替わる（$2108 への HDMA）
    a = np.array(Image.open('/tmp/gh_7-3_far.png').convert('RGBA')); o = np.zeros((512, 256, 4), np.uint8); o[224:304] = a[176:256]; o[304:] = a[255, 0]; Image.fromarray(o).save(os.path.join(BG, 'gh_7-3_far.png'))   # 絵の縦は地図より 48 px 上（測）
    broke = Image.open('/tmp/gh_ghfleet_n17.png').convert('RGBA'); Image.open('/tmp/gh_7-3.png').save(os.path.join(BG, 'gh_7-3.png'))
    for i, (x, y) in ((12, (744, 184)), (13, (1112, 392))): paper([broke.crop((x - 24, y - 40, x + 24, y + 24))], f'ghruin{i}')


SPLIT = (0x3400, 0x4400, 0x5000, 0x6000)   # 兵士の戦車の砲の向き（欄 ＋36）：上 22.5°・水平・下 22.5°・下 45°


def vault():
    """面 7-4：普通の街と燃える街の地図・兵士の戦車（ghsap.png）と弾（ghspit.png）・崩れた道（ghgap.png）・壊れた柱と床（ghruin14・15.png）・ルークをはさむ柱（ghrub.png）・兵士の顔。先に ghvault.py を終わりまでと、gunhazard_field.py を 7-4・段 2A・end・broke の状態で（出力は引数のフォルダ）"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import SUIT, Play, cam, two, u
    src, BG = sys.argv[2], os.path.join(ROOT, 'bg'); pic = lambda n: Image.open(os.path.join(src, n + '.png')).convert('RGBA')
    from gunhazard_field import wide; pic('gh_7-4').save(os.path.join(BG, 'gh_7-4.png')); wide('/tmp/ghvault_in.st', '7-4'); wide('/tmp/ghvault_end.st', '7-4', '_red')
    broke, gap = pic('gh_ghvault_broke'), pic('gh_ghvault_end')
    full, red = np.array(pic('gh_7-4')), np.array(gap); y0, y1, solid, fell = 416, 528, (3008, 3600), ((1728, 2992), (3616, 4064), (4640, 5456))   # 赤くなりきった状態では、道の一部がもう崩れている。残った道で「元の色 → 赤い色」の表を作り、崩れた所を元の絵から塗る
    dye = {tuple(a): b for a, b in zip(full[y0:y1, slice(*solid)].reshape(-1, 4), red[y0:y1, slice(*solid)].reshape(-1, 4))}
    for l, r in fell: red[432:y1 - 16, l:r] = [[dye.get(tuple(c), c) for c in row] for row in full[432:y1 - 16, l:r]]
    Image.fromarray(red).save(os.path.join(BG, 'gh_7-4_red.png'))
    paper([broke.crop((2752, 384, 2768, 432))], 'ghruin14'); paper([broke.crop((2256, 352, 2320, 368))], 'ghruin15'); gap.crop((2048, 432, 2176, 512)).save(os.path.join(OUT, 'ghgap.png'))
    p = Play('/tmp/ghvault_fight.st', 'ghvault_art'); p.save = lambda *a: None; at = p.e.save(); body, shot = [], {}
    for aim in SPLIT:   # 自機を右の端に置き、走ってくる戦車の砲の向きだけを替える
        p.e.load(at); p.e.step([])
        for f in range(400):
            w = p.w(); p.put(0xF76, aim); p.put(SUIT + 0x16, (5234 - cam(w)[0]) & 0xFFFF); p.put(SUIT + 0x1A, 20); p.put(SUIT + 0x24, 6970)
            for a in range(0x8C0, 0xE00, 0x40):
                if u(w, a) in (0xDAD0, 0xDAD3) and 40 < two(w, a + 0x16) < 216 and aim == 0x4400: im = sprite(p, a, 12); z = shot.setdefault(f % 12, {}).setdefault(im.tobytes(), [im, 0]); z[1] += 1
            if f > 30 and 90 < two(w, 0xF56) < 170 and len(body) <= SPLIT.index(aim): body.append(alone(sprite(p, 0xF40, 80)))
            p.step([])
    paper(body, 'ghsap'); paper([max(shot[i].values(), key=lambda v: v[1])[0] for i in sorted(shot)], 'ghspit')
    p.e.load(open('/tmp/ghvault_2B.st', 'rb').read()); p.e.step([]); paper([alone(sprite(p, next(a for a in range(0xE80, 0x1340, 0x40) if u(p.w(), a + 0x30) == 0xD2FB), 48, own=True))], 'ghrub')
    P = np.load('/tmp/ghvault_talk.npy'); [Image.fromarray(np.median([P[i][7:47, 16:48] for i in L], axis=0).astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{k}.png')) for k, L in {'sab': [0], 'sab2': range(7, 12), 'sab3': [15]}.items()]   # 通信の乱れの線は、何頁かの中央の値で落とす


def shore():
    """面 7-5：地図・奥の景色（空は止まり、画面の 103 行目から下の崖と海は横 1/16）・甲板の砲台（ghport.png）・駆逐艦（ghdd.png）・近づくほど大きくなる砲弾（ghnear.png）・火柱（ghpill.png）・壊れた艦橋の窓（ghruin16.png）・砲台の跡（ghruin17.png）・壊れた船体（ghruin18.png）。先に ghshore.py を終わりまでと、gunhazard_field.py を 7-5・段 16・1C で：python3 gunhazard_stage.py shore 取り出し先
    この面は手前の地図が BG2（送り $89・$8B）、奥の景色が BG1 なので、gunhazard_field.py の _far は使わない"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import SUIT, Play, two, u; import bg
    import struct
    from snesgfx import blocks, rgb555
    src, BG = sys.argv[2], os.path.join(ROOT, 'bg'); pic = lambda n: Image.open(os.path.join(src, n + '.png')).convert('RGBA'); pic('gh_7-5').save(os.path.join(BG, 'gh_7-5.png'))
    broke, wreck = pic('gh_ghshore_16'), pic('gh_ghshore_1C'); paper([broke.crop((3424, 560, 3488, 592))], 'ghruin16'); paper([broke.crop((3296, 592, 3328, 624))], 'ghruin17'); paper([wreck.crop((3216, 560, 3552, 672))], 'ghruin18')
    p = Play('/tmp/ghshore_in.st', 'ghshore_art'); p.save = lambda *a: None; far = np.zeros((224, 512, 4), np.uint8); seen = np.zeros(512, bool)
    for q in ('in', '3', '14'):   # 奥の地図は 256 px で一巡し、送った先だけを書き足していく：見えている 256 px をつなぐ
        p.e.load(open(f'/tmp/ghshore_{q}.st', 'rb').read()); [p.step(p.talk() or []) for _ in range(700 if q == 'in' else 2)]; im, x = bg.bgmap(p.e.save(), 0, 4)[0], u(p.w(), 0x8D); print(q, x)
        for c in range(x, (x + 256) // 8 * 8):
            far[103:, c] = im[103:224, c % 256]; seen[c] = True
        far[:103] = np.concatenate([im[:103, :256]] * 2, axis=1)
    n = int(np.flatnonzero(seen).max()) + 1; far[103:, n:] = far[103:, n - 64:n][:, np.arange(512 - n) % 64]; far[103:, :33] = far[103:, 128:161]; print('奥', n); Image.fromarray(far).save(os.path.join(BG, 'gh_7-5_far.png'))
    def fire():   # 火柱は BG3（地図 $5400 語、字 $3000 語）
        b = blocks(p.e.save()); V = np.frombuffer(b['VRA'], np.uint8); cg = np.frombuffer(b['PPU'][63:575], '>u2'); im = np.zeros((256, 256, 4), np.uint8)
        for i, e in enumerate(V.view('<u2')[0x5400:0x5800].tolist()):
            q = np.unpackbits(V[0x6000 + (e & 0x3FF) * 16:][:16].reshape(8, 2, 1), axis=2); t = q[:, 0] + 2 * q[:, 1]; y, x = divmod(i, 32); t = t[:, ::-1] if e & 0x4000 else t; t = t[::-1] if e & 0x8000 else t
            for c in range(1, 4): im[y * 8:y * 8 + 8, x * 8:x * 8 + 8][t == c] = (*rgb555(int(cg[(e >> 10 & 7) * 4 + c])), 255)
        return Image.fromarray(im)
    gun = {}   # 甲板の砲台：コマは、真下から反時計回りに 22.5° ずつ（ghgun と同じ）。左の砲台の、上から左までを取り、右はその裏返し。下へは向かないので、真横の絵を入れておく
    for k in range(8, 13):
        p.e.load(open('/tmp/ghshore_14.st', 'rb').read())
        for _ in range(14): p.put(0x1180 + 0x36, (8 - k) * 0x1000 & 0xFFFF); p.put(0x1140 + 0x36, 0x4000); p.put(0xF40, 0); p.guard(); p.step([])
        im = Image.new('RGBA', (128, 128)); im.paste(alone(sprite(p, 0x1180, 46)), (18, 18)); gun[k] = im; gun[16 - k] = im.transpose(Image.FLIP_LEFT_RIGHT)
    print('砲口', gun[12].getbbox(), gun[8].getbbox()); paper([gun[k if 4 <= k <= 12 else 4 if k < 4 else 12] for k in range(16)], 'ghport')
    p.e.load(open('/tmp/ghshore_D.st', 'rb').read()); p.e.step([]); paper([sprite(p, 0x1280, 48)], 'ghdd'); shell, pill = {}, {}
    for f in range(230):   # 始めの 20 f は自機をその場に立たせて狙わせ、弾が出たら離す
        w = p.w()
        if f < 20: p.put(SUIT + 0x16, 65); p.put(SUIT + 0x1A, (540 - u(w, 0x8B)) & 0xFFFF)
        if f >= 68: p.put(SUIT + 0x16, 226); p.put(SUIT + 0x1A, 136)
        if u(w, 0x1240) in (0x8B43, 0x8B4D): shell.setdefault(u(w, 0x1248), []).append((f, alone(sprite(p, 0x1240, 16, own=True)))); end = f
        elif shell and f - end < 90: im = fire(); pill.setdefault(im.tobytes(), [f - end, im, im.getbbox()])
        p.guard(); p.step(p.talk() or [])
    print('弾', [(q[0][0], '%X' % a, q[0][1].getbbox()) for a, q in shell.items()]); print('火柱', [(q[0], q[2]) for q in pill.values()])
    paper([q[len(q) // 2][1] for a, q in shell.items() if 0xF651 <= a <= 0xF696], 'ghnear')
    page = [Image.new('RGBA', (128, 128)) for q in pill.values() if q[2]]; [o.paste(q[1].crop((0, 0, 64, 128)), (32, 0)) for o, q in zip(page, [q for q in pill.values() if q[2]])]; paper(page, 'ghpill'); return pill


def sea():
    """面 7-6：地図・揚陸艇（ghcraft.png：蓋の閉じた絵と開いた絵）・上空の艦隊（ghsky.png：無事な姿と、燃える姿 2 つ）・壊れた基地（ghruin19.png）。先に ghsea.py の run・hull（/tmp/hull_lo.png・hull_hi.png）・sky を終わりまでと、gunhazard_field.py を 7-6・核を壊した後の状態で：python3 gunhazard_stage.py sea 地図のフォルダ 核が出た後の状態 核を壊した後の地図.png"""
    import bg; from ghplay import Play, u
    src, after, broke = sys.argv[2:5]; Image.open(os.path.join(src, 'gh_7-6.png')).save(os.path.join(ROOT, 'bg', 'gh_7-6.png')); crop = Image.open(broke).convert('RGBA').crop((5040, 224, 5152, 464)); crop.save(os.path.join(OUT, 'ghruin19.png'))
    shut = np.array(Image.open('/tmp/hull_hi.png')); low = np.array(Image.open('/tmp/hull_lo.png')); lack = shut[..., 3] == 0; shut[lack] = low[lack]; wide = np.zeros((480, 480, 4), np.uint8); wide[172:308] = shut[:136]; bare = wide.copy()
    im = bg.bgmap(open(after, 'rb').read(), 0, 4)[0]
    for x in (188, 252, 316): bare[172:230, x + 20 - 16:x + 20 + 16] = im[:58, min(x, 252) - 16 + np.arange(32) & 255]   # 蓋は、艇のまん中から −20・＋44・＋108。3 つ目は状態の画面の外に出るので、同じ形の 2 つ目から
    paper([Image.fromarray(wide), Image.fromarray(bare)], 'ghcraft'); L, p = [], Play('/tmp/ghsea_sky_8973_E2F1.st', 'x')
    for st, n in (('sky_8973_E2F1', 0), ('sky_899E_E31F', 0), ('sky_899E_E31F', 2)):
        p.e.load(open(f'/tmp/ghsea_{st}.st', 'rb').read()); p.e.step([]); [p.step([]) for _ in range(n)]; w = p.w(); a = next(a for a in range(0xE40, 0x1340, 0x40) if 0x8956 <= u(w, a) < 0x89F6); L.append(sprite(p, a, 96, own=True)); print(st, L[-1].getbbox())
    paper(L, 'ghsky')


BRONTES = [0xCD6C, 0xCFE6, 0xD011, 0xD03C, 0xCD97, 0xCE2F, 0xCE09, 0xCDE3, 0xD0BD, 0xD0E8, 0xD113, 0xD13E, 0xD169, 0xCEAB, 0xCE80, 0xCE55, 0xCFBB, 0xCF2C, 0xCF5E, 0xCF01, 0xCED6, 0xD194, 0xCF89, 0xD1BF, 0xD225, 0xD262, 0xD29F, 0xD2E3, 0xD1FA, 0xD327, 0xD34D, 0xD373, 0xD399, 0xD3C6, 0xD3FF, 0xD442, 0xD48A, 0xD4D7, 0xD524, 0xD576]   # 歩く 8 枚・踏みこむ 4 枚・昇る・拳（上段 6 枚、下段 5 枚）・胸の機銃 4 枚・鎖の腕 12 枚
SAPPERS = [0xE8F2, 0xE926, 0xE95A, 0xE98E, 0xE9C2, 0xE9F6, 0xEA2A, 0xEA5E, 0xED02, 0xED36, 0xED6A, 0xED96, 0xEDC2, 0xEDEE, 0xEE1A, 0xEE46, 0xEE80, 0xEEB3]   # ルヴェンの機体：走る 8 枚・踏みこむ・宙・背を向けて爆弾を仕掛ける 8 枚


def tunnel():
    """面 7-7：ブロンテス（ghbro.png）・ルヴェンの機体（ghsprt.png）・列車（ghwagon.png）・爆弾（ghcharge.png）・奥の部屋（3 枚目の背景。横 256 px で一巡し、画面の送りの半分で動く）・ブロンテスの操縦者の顔。先に ghtunnel.py の fight（0・1 と 4 つの係の表）・wagon・mate・bomb・ride・run"""
    import pickle
    import bg
    A = {}; area = lambda im: int((np.array(im)[..., 3] > 0).sum())
    for at in ('0', '1', '93EC', '9421', '9450', '9485'):
        for k, L in pickle.load(open(f'/tmp/ghtun_bro_{at}.pkl', 'rb')).items(): A.setdefault(k, []).extend(L)
    for k, L in A.items(): L = [q for q in L if q[1] > 1] or L; A[k] = max(L, key=(lambda q: area(q[0])) if k >= 0xD3FF else (lambda q: q[1]))[0]   # 鎖の腕は、画面の端で切れていないコマ
    print('無い', [hex(k) for k in BRONTES if k not in A]); paper([A[k] for k in BRONTES], 'ghbro')
    Q = pickle.load(open('/tmp/ghtun_mate.pkl', 'rb')); paper([Q[k] for k in SAPPERS], 'ghsprt')
    im = Image.open('/tmp/ghtun_wagon.png'); page = Image.new('RGBA', (288, 288)); page.paste(im, (0, 92)); paper([page], 'ghwagon')
    B = []
    for a, _ in pickle.load(open('/tmp/ghtun_bomb.pkl', 'rb'))[:2]: page = Image.new('RGBA', (24, 24)); page.paste(Image.fromarray(a[1:17, :12]), (6, 4)); B.append(page)
    paper(B, 'ghcharge')
    import struct
    from snesgfx import blocks, rgb555
    b = blocks(open('/tmp/ghtun_a_end.st', 'rb').read()); V, cg = b['VRA'], struct.unpack('>256H', b['PPU'][63:575]); far = np.zeros((224, 256, 4), np.uint8)
    for i in range(28 * 32):
        e = V[0xA800 + 2 * i] | V[0xA801 + 2 * i] << 8; t = bg.tile2(V, 0x6000 + (e & 0x3FF) * 16)[::-1 if e & 0x8000 else 1, ::-1 if e & 0x4000 else 1]
        far[i // 32 * 8:i // 32 * 8 + 8, i % 32 * 8:i % 32 * 8 + 8] = np.array([(*rgb555(cg[(e >> 10 & 7) * 4 + c if c else 0]), 255) for c in t.ravel()], np.uint8).reshape(8, 8, 4)
    Image.fromarray(far).save(os.path.join(ROOT, 'bg', 'gh_7-7_far.png'))
    for tag, i, n in (('boss', 6, 'bront'), ('down', 0, 'bront2'), ('down', 2, 'bront3')): Image.fromarray(np.load(f'/tmp/ghtun_{tag}_talk.npy')[i][7:47, 16:48].astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{n}.png'))


def gate():
    """面 7-8：地図・奥の海（gh_7-8・gh_7-8_far.png）と、壊れたゲート 3 種（ghruin20〜22.png：左に口・右に口・いちばん奥）。先に ghgate.py・ghgate.py run と、gunhazard_field.py 7-8・gunhazard_field.py /tmp/ghgate_n11.st（どちらも /tmp へ）"""
    BG = os.path.join(ROOT, 'bg'); broke = Image.open('/tmp/gh_ghgate_n11.png').convert('RGBA')
    for n in ('', '_far'): Image.open(f'/tmp/gh_7-8{n}.png').save(os.path.join(BG, f'gh_7-8{n}.png'))
    for i, (x, y, l, t, r, b) in ((20, (856, 424, -40, -56, 8, 40)), (21, (1352, 488, -8, -56, 40, 40)), (22, (4472, 696, -40, -72, 8, 56))): paper([broke.crop((x + l, y + t, x + r, y + b))], f'ghruin{i}')


def midg():
    """面 7-9：地図と奥（gh_7-9a〜c・_far.png）、ミドガルズオルムの車体（ghmid：小さい砲の向き 3 つ × 履帯 2 つ）と頭（ghmidh：口を閉じた姿から開いた姿まで 10）。先に ghmid.py mouth と、gunhazard_field.py 7-9・7-9B・7-9C（/tmp へ）"""
    from ghplay import SUIT, u
    from ghmid import boss, open_, step
    BG = os.path.join(ROOT, 'bg')
    for a, b in (('7-9', '7-9a'), ('7-9B', '7-9b'), ('7-9C', '7-9c')):
        for n in ('', '_far'): Image.open(f'/tmp/gh_{a}{n}.png').save(os.path.join(BG, f'gh_{b}{n}.png'))
    p = open_('/tmp/ghmid_mouth.st'); a = boss(p.w()); st = p.e.save(); heads, hulls = {}, {}; C = 96, 97, 60   # 位置から左右へ C、頭と車体の境の行、紙の一辺の半分

    def look(y, f_max, each):
        p.e.load(st)
        for f in range(f_max):
            for b in range(0xE80, 0x1340, 0x40):
                if b != a and u(p.w(), b + 0x30) in (0xB056, 0xDBB6): p.put(b, 0)
            p.put(SUIT + 0x16, 20); p.put(SUIT + 0x1A, y); p.put(a + 0x16, 150 + f // 8 % 2); step(p); each(f, np.array(sprite(p, a, C[0])))

    def fit(im, top, bottom): o = np.zeros_like(im); o[top:bottom] = im[top:bottom]; return Image.fromarray(o).crop((C[0] - C[2], C[0] - C[2], C[0] + C[2], C[0] + C[2]))
    look(40, 66, lambda f, im: f > 3 and heads.setdefault(u(p.w(), a + 8), fit(im, 0, C[1])))
    for g, y in enumerate((30, 110, 168)): look(y, 400, lambda f, im: f > 330 and (h := fit(im, C[1], 192)).getbbox() and hulls.setdefault((g, h.crop((20, 60, 120, 120)).tobytes()), h))
    print([hex(k) for k in sorted(heads)], [k[0] for k in hulls]); paper([heads[k] for k in sorted(heads)], 'ghmidh'); paper([h for k, h in sorted(hulls.items(), key=lambda q: q[0][0])], 'ghmid')


MAYOR, SUITS = [0xE8C3, 0xE8BD, 0xE8C3, 0xE8C9, 0xE8CF, 0xE8EE], [0xD1BD, 0xD1B7, 0xD1BD, 0xD1C3, 0xD1C9, 0xD1CF]   # 市長ホセ・黒服の警護兵：立つ・歩く 4 枚・身ぶり


def visage(no, name):
    """会話の顔 no を、面を通さずに取り出す：市長の会話（$C6:A06C）の顔の番号だけを替えた ROM で、その 1 頁目を開く"""
    import gunhazard; from ghplay import Play
    at = gunhazard.data.index(0x53, 0x6A06C); was = gunhazard.data[at]; gunhazard.data[at] = no
    p = Play('/tmp/ghmanor_3.st', 'ghface'); p.save = lambda *a: None; gunhazard.data[at] = was
    while not p.pages: p.guard(); p.step(p.talk() or [])
    Image.fromarray(p.pages[0][0][7:47, 16:48]).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{name}.png'))
    p.e.em = None   # エミュレーターは 1 つしか動かせない


def manor():
    """面 8-1（市長の館）：市長（ghjose.png）と警護兵（ghsuit.png）、襲ってくる跳ぶ機体の色違い（ghspr2.png）、会話の顔、遺跡の見える奥の景色（gh_8-1_far.png）。先に ghmanor.py
    奥の景色は画面に止まっている。空と霧の色は、行ごとに変わる固定色の引き算（地の色の点だけ）で付くので、実際の画面から行ごとの差を取って足す"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplant import glide; from ghplay import Play, cam
    p = Play('/tmp/ghmanor_2.st', 'ghmanor_art'); p.save = lambda *a: None
    for name, slot, foe, L in (('ghjose', 0x1280, 0xD85E, MAYOR), ('ghsuit', 0x1200, 0xC3CA, SUITS)): paper(people(p, '/tmp/ghmanor_2.st', slot, foe, L), name)
    P = np.load('/tmp/ghmanor_talk.npy'); [Image.fromarray(P[i][7:47, 16:48].astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{k}.png')) for k, i in {'jose': 1, 'suit': 0, 'suit2': 8}.items()]
    bg = os.path.join(ROOT, 'bg', 'gh_8-1'); far = np.array(Image.open(bg + '_far.png').convert('RGBA')); wall = np.array(Image.open(bg + '.png').convert('RGBA'))[..., 3] > 0; base = far[88, 60, :3].copy(); dark = {}
    p.e.load(open('/tmp/ghmanor_0.st', 'rb').read())
    for x0, y0 in ((620, 869), (700, 790)):
        for _ in range(45): glide(p, x0, y0, 14); p.step([])
        c = cam(p.w()); shot = np.array(p.e.em.get_screen()).astype(int)
        for y in range(27, 217):
            x = np.arange(8, 248); x = x[~wall[min(c[1] + y, 1023), c[0] + x] & (np.abs(x - (x0 - c[0])) > 36) & (far[y, x, :3] == base).all(1)]
            if len(x): dark[y] = np.median(shot[y - 1, x] - base, 0)
    for y, d in dark.items(): on = (far[y, :, :3] == base).all(1); far[y, on, :3] = np.clip(base + d, 0, 255)
    Image.fromarray(far).save(bg + '_far.png')
    p.e.load(open('/tmp/ghmanor_7.st', 'rb').read()); recolor(p, 'ghspr', 'ghspr2', 336, lambda: (p.guard(), p.step(p.talk() or (['LEFT'] if p.f % 700 < 330 else []))), 1500)
    p.e.em = None; visage(0x1F, 'anita')

def village():
    """面 8-2（クスコ村）：グラントの機体（ghgrt.png。歩く 16 コマ）、アニタ（ghanita.png。立つ・歩く 4 枚・身ぶり）、足場の下の砲台（ghstal2.png。面 4-4 の ghstal の色違いで、全部の向き）、グラントの会話の顔、奥の景色（gh_8-2_far.png）。先に ghvillage.py
    奥の景色は画面に止まっている。地図のままだと実際の画面より 8 行上に出るので、下へずらす"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplant import glide; from ghplay import SUIT, Play, cam, two, u
    p = Play('/tmp/ghvillage_11.st', 'ghvillage_art'); p.save = lambda *a: None; best = {}; seen = {}
    for f in range(4200):   # 自機や弾の重ならない姿として、番地ごとに 3 枚のうち、画素のいちばん少ない物を採る
        p.guard(); t = p.talk(); p.step(t if t is not None else ['B'] if f % 240 < 40 else []); w = p.w(); a = next((q for q in range(0xE80, 0x1340, 0x40) if u(w, q) and u(w, q + 0x30) == 0xC17E), None)
        if a is None: continue
        p.put(a + 0x24, 3000); k, x = u(w, a + 8), two(w, a + 0x16)
        if f % 60 == 0 and f % 240 >= 40: p.put(SUIT + 0x16, 232 if x < 128 else 24)
        if seen.get(k, 0) >= 3 or not 54 < x < 202 or abs(x - two(w, SUIT + 0x16)) < 66: continue
        im = sprite(p, a, 56); im = im.transpose(Image.FLIP_LEFT_RIGHT) if u(w, a + 0xA) & 0x4000 else im; n = int((np.array(im)[..., 3] > 0).sum()); seen[k] = seen.get(k, 0) + 1
        if k not in best or n < best[k][0]: best[k] = (n, im)
    paper([best[k][1] for k in sorted(best)], 'ghgrt'); print('グラントの姿', [hex(k) for k in sorted(best)])
    got = {}; p.e.load(open('/tmp/ghvillage_28.st', 'rb').read())   # アニタは人の枠 $0180 にいる。会話の後、自機へ歩み寄る所で写す
    for f in range(1000):
        p.guard(); p.step(p.talk() or []); w = p.w(); k = u(w, 0x188)
        if f > 560 and u(w, 0x1B0) == 0xD7DA and k in ANITA and k not in got and (k != ANITA[0] or f > 690) and 16 < two(w, 0x196) < 240: im = alone(sprite(p, 0x180, 16)); got[k] = im if u(w, 0x18A) & 0x4000 else im.transpose(Image.FLIP_LEFT_RIGHT)
    paper([got[k] for k in ANITA], 'ghanita')
    got = {}; p.e.load(open('/tmp/ghvillage_24.st', 'rb').read()); p.still = 0   # 走り回る子供（面 6-4 の ghmihail と同じ絵で、色が違う）。ほかの物と重ならない時に写す
    while len(got) < 4:
        p.guard(); p.step(p.talk() or []); w = p.w(); L = [q for q in range(0xE00, 0x1340, 0x40) if u(w, q)]
        for q in L:
            if u(w, q + 0x30) == 0xD694 and u(w, q + 8) in KIDS and 16 < two(w, q + 0x16) < 240 and all(abs(two(w, q + 0x16) - two(w, r + 0x16)) > (70 if u(w, r + 0x30) == 0xC17E else 26) for r in L if r != q): im = alone(sprite(p, q, 16)); got.setdefault(u(w, q + 8), im if u(w, q + 0xA) & 0x4000 else im.transpose(Image.FLIP_LEFT_RIGHT))
    paper([got[k] for k in KIDS], 'ghkid')
    p.e.load(open('/tmp/ghvillage_in.st', 'rb').read())
    for f in range(700): p.guard(); t = p.talk(); (glide(p, 1080, 300, 9) if t is None and f > 240 else None); p.step(t if t is not None else [])
    a = next(q for q in range(0xE80, 0x1340, 0x40) if u(p.w(), q) and u(p.w(), q + 0x30) == 0xB966 and 40 < two(p.w(), q + 0x16) < 216); s, gun = p.e.save(), []
    for k in range(16):   # コマ k は、真下から反時計回りに 22.5° ずつ
        p.e.load(s)
        for _ in range(4): [p.e.data.memory.assign(0x7E0000 + a + q, '|u1', (128 - 16 * k) % 256) for q in AIM]; p.e.step([])
        gun.append(alone(sprite(p, a, 40)))
    for k in range(5, 12): gun[k] = gun[(8 - k) % 16].transpose(Image.FLIP_TOP_BOTTOM)   # 上向きは砲身が画面の上の端に隠れるので、下向きを返す
    paper(gun, 'ghstal2'); p.e.em = None
    for no, name in ((0x31, 'grant'), (0x32, 'grant2'), (0x33, 'grant3'), (0x1E, 'anita2')): visage(no, name)
    f = os.path.join(ROOT, 'bg', 'gh_8-2_far.png'); im = np.array(Image.open(f).convert('RGBA')); Image.fromarray(np.concatenate([np.repeat(im[:1], 8, 0), im[:-8]])).save(f)


def ruins():
    """面 8-3（遺跡）：爆撃の爆弾（ghdrop.png。真下を向いた姿を、右向きに回す）と、奥の景色のずれ（面 8-2 と同じ 8 行）。先に ghruins.py go で段 9 の状態を作る"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play
    p = Play('/tmp/ghruins_9.st', 'ghruins_art'); p.save = lambda *a: None; F = {}
    for f in range(87): p.guard(); t = p.talk(); p.step(t if t is not None else []); F[f] = np.array(p.e.img().convert('RGB').crop((0, 0, 256, 170)))
    a = F[86]; on = (a != F[52]).any(2); on[:16] = False; on[:, :195] = on[:, 235:] = False; y, x = np.nonzero(on)
    im = np.rot90(np.dstack([a, on * 255]).astype(np.uint8)[y.min():y.max() + 1, x.min():x.max() + 1]); h, w = im.shape[:2]; o = np.zeros((32, 32, 4), np.uint8); o[(32 - h) // 2:(32 - h) // 2 + h, (32 - w) // 2:(32 - w) // 2 + w] = im
    Image.fromarray(o).save(os.path.join(ROOT, 'sprites', 'gunhazard', 'ghdrop.png'))
    f = os.path.join(ROOT, 'bg', 'gh_8-3_far.png'); Image.fromarray(np.roll(np.array(Image.open(f).convert('RGB')), 8, 0)).save(f)


def depot():
    """面 8-4（遺跡の下の兵器工場）：輸送艦（ghlift.png。画面を横切る間の絵を、艦の場所にそろえて重ねる）、緑の機体と青い機体（ghbru2・ghtub2）。見張りの兵は、官邸の兵 ghsol と同じ絵。先に ghdepot.py go で段ごとの状態を作る"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplant import glide; from ghplay import SUIT, Play, cam, two, u
    p = Play('/tmp/ghdepot_9.st', 'ghdepot_art'); p.save = lambda *a: None; W, H, ox, oy = 436, 436, 218, 218; tint, on, seen = np.zeros((H, W, 3)), np.zeros((H, W)), np.zeros((H, W)); back = open('/tmp/ghdepot_9.st', 'rb').read()
    for high in (470, 385):   # 画面を低くして艦の下半分、高くして上半分を写す。画面に出るのは 1 f 前の場所
        p.e.load(back); far = last = None
        for f in range(445):
            w = p.w(); c = cam(w); a = next((q for q in range(0xE80, 0x1340, 0x40) if u(w, q) and u(w, q + 0x30) == 0xCE4A), None); now = a and (c, two(w, a + 0x16) + c[0], two(w, a + 0x1A) + c[1])
            p.guard(); glide(p, 3430 if f < 250 else 3395, high, 8); sx, sy = two(w, SUIT + 0x16), two(w, SUIT + 0x1A); im = np.array(p.e.img().convert('RGB').crop((0, 0, 256, 224))).astype(int); p.step([])
            if f == 55: far = im
            if f >= 70 and last and now:
                (cx, cy), x, y = last; m = np.zeros((224, 256), bool); m[24:min(218, 511 - cy), 9:247] = True; m[max(0, sy - 34):sy + 44, max(0, sx - 36):sx + 40] = False
                ys, xs = np.nonzero(m); gy, gx = ys + cy - y + oy, xs + cx - x + ox; k = (gy >= 0) & (gy < H) & (gx >= 0) & (gx < W); ys, xs, gy, gx = ys[k], xs[k], gy[k], gx[k]
                d = (im[ys, xs] != far[ys, xs]).any(1); seen[gy, gx] += 1; on[gy, gx] += d; tint[gy[d], gx[d]] += im[ys[d], xs[d]]
            last = now
    solid = (on > 0.55 * np.maximum(seen, 1)) & (on > 2); im = Image.fromarray(np.dstack([np.round(tint / np.maximum(on, 1)[..., None]), solid * 255]).astype(np.uint8))
    alone(im).transpose(Image.FLIP_LEFT_RIGHT).save(os.path.join(OUT, 'ghlift.png'))
    for src, foe, n in (('ghbru', 0xB4CE, 900), ('ghtub', 0xB1B8, 1100)):   # 重ならないよう、写す種類の 1 体だけを残す
        p.e.load(open('/tmp/ghdepot_22.st', 'rb').read()); p.f = 0

        def lone():
            w = p.w(); L = [q for q in range(0xE80, 0x1240, 0x40) if u(w, q) and u(w, q + 0x30) in (0xB4CE, 0xB1B8)]; keep = [q for q in L if u(w, q + 0x30) == foe][:1]
            for q in L: (None if q in keep else p.put(q + 0x24, 0))
            p.guard(); glide(p, two(w, keep[0] + 0x16) + cam(w)[0] + (90 if p.f % 400 < 200 else -90) if keep else 4000, 420, 4); p.step([])
        recolor(p, src, src + '2', foe, lone, n)
    f = os.path.join(ROOT, 'bg', 'gh_8-4_far.png'); Image.fromarray(np.roll(np.array(Image.open(f).convert('RGB')), 8, 0)).save(f)
    p.e.em = None
    for no, name in ((0x65, 'guard'), (0x08, 'brenda5'), (0x22, 'richard'), (0x23, 'richard2')): visage(no, name)


def lair():
    """面 8-1 の 2 回目の訪問（館・地下の兵器工場・監房）：ビショップの新型（ghbsn.png）、撃たれて倒れたルーク（ghlukd.png）、逃げる輸送機の昇る台（ghdock.png。物と同じように動く背景）、監房の柱の折れた跡（ghruin23.png）。先に ghlair.py go で段ごとの状態を作る"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); import bg; import gunhazard_field as F; from ghplay import SUIT, Play, two, u
    p = Play('/tmp/ghduoA_14.st', 'ghlair_art'); p.save = lambda *a: None; best = {}
    find = lambda foe: next((a for a in range(0xE40, 0x1340, 0x40) if u(p.w(), a) and u(p.w(), a + 0x30) == foe), None)
    for f in range(1500):   # ルークは画面の外へどけ、自機は左の下に置く（腕の向きがそろう）。いちばん多く出た同じ絵＝弾や火の重ならないコマ
        w = p.w(); L, B = find(0xDC3E), find(0xBD73)
        if L: p.put(L + 0x16, 2000); p.put(L + 0x1A, 300)
        if B:
            p.put(B + 0x24, 7000); x, y = two(w, B + 0x16), two(w, B + 0x1A)
            if 62 < x < 194 and 60 < y < 160 and u(w, B + 0xA) & 0x4000 and abs(x - two(w, SUIT + 0x16)) > 84:
                im = alone(sprite(p, B, 60)); q = best.setdefault(u(w, B + 8), {}).setdefault(im.tobytes(), [0, im]); q[0] += 1
        dx = 768 - u(w, 0x89) - two(w, SUIT + 0x16); p.guard(); t = p.talk(); p.step(t if t is not None else ['RIGHT'] if dx > 8 else ['LEFT'] if dx < -8 else [])
    best = {k: max(v.values(), key=lambda q: q[0]) for k, v in best.items()}; print({hex(k): v[0] for k, v in best.items()}); paper([best[k][1] for k in BISHOP], 'ghbsn')
    p.e.load(open('/tmp/ghlast_0_1_36.st', 'rb').read()); p.e.step([]); im = None
    for _ in range(200):
        p.guard(); p.step(p.talk() or []); a = find(0xE0AA)
        if a and abs(two(p.w(), a + 0x16) - two(p.w(), SUIT + 0x16)) > 44: im = alone(sprite(p, a, 24)); break
    paper([im if u(p.w(), a + 0xA) & 0x4000 else im.transpose(Image.FLIP_LEFT_RIGHT)], 'ghlukd')
    p.e.load(open('/tmp/ghlast_0_1_34.st', 'rb').read()); p.e.step([]); Image.fromarray(bg.bgmap(p.e.save(), 0)[0]).crop((0, 0, 192, 192)).save(os.path.join(OUT, 'ghdock.png'))   # 世界の [1600, 2800] から
    p.e.load(open('/tmp/ghfree_end.st', 'rb').read()); p.e.step([]); ram = np.frombuffer(bytes(p.w()), np.uint8)
    im = Image.fromarray(F.picture(p.e.save(), ram, F.parts(ram))); im.crop((176, 64, 208, 144)).save(os.path.join(OUT, 'ghruin23.png')); p.e.em = None


BISHOP = [0xAE2D, 0xAE50, 0xAE73, 0xAE96, 0xAEB9]
KIDS = [0xE634, 0xE628, 0xE62E, 0xE634, 0xE63A]   # 子供：立つ・歩く 4 枚
ANITA = [0xE849, 0xE843, 0xE849, 0xE84F, 0xE855, 0xE874]

def chase():
    """面 8-5：ナイトゴーント（ghgaunt.png）、市長の脱出艇（ghescap.png）、ソサエティのナンバー5 の機体（ghfive.png）、砲台が壊れた後の輸送機の 3 か所（ghbow・ghfin・ghaft）、手前を流れる雲（ghcloud.png）、輸送機の地図と空（gh_8-5*.png）、会話の顔。先に ghstage.py（start 8-5 chase、go chase …）"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); import bg; import gunhazard_field as F; from ghplay import SUIT, Play, two, u
    p = Play('/tmp/ghchase_10.st', 'ghchase_art'); p.save = lambda *a: None; best = {}
    for f in range(520):   # 自機は左の上に置く。砲を起こした姿は画面の外でしか出ないので、まん中へ寄せる
        w = p.w(); a = next((a for a in range(0xE40, 0x1340, 0x40) if u(w, a) and u(w, a + 0x30) == 0xC0F4), None); k = u(w, a + 8)
        if 70 < two(w, a + 0x16) < 186:
            im = alone(sprite(p, a, 64, True)); m = int((np.array(im)[..., 3] > 0).sum())
            if m > 900 and (k not in best or m < best[k][0]): best[k] = m, im
        p.put(a + 0x24, 20000); p.put(SUIT + 0x16, 20); p.put(SUIT + 0x1A, 44); p.guard()
        if k != GAUNT[0]: p.put(a + 0x16, 128)
        p.step(p.talk() or [])
    print({hex(k): v[0] for k, v in best.items()}); paper([best[k][1] for k in GAUNT], 'ghgaunt')
    for state, foe, n, name, at in (('/tmp/ghchase_36.st', 0xD8A2, 40, 'ghescap', (230, 190)), ('/tmp/ghchase_45.st', 0xC308, 56, 'ghfive', (230, 190))):
        p.e.load(open(state, 'rb').read()); p.e.step([]); got = {}
        for f in range(330):
            w = p.w(); a = next((a for a in range(0xE40, 0x1340, 0x40) if u(w, a) and u(w, a + 0x30) == foe), None)
            if a and n < two(w, a + 0x16) < 160 and n < two(w, a + 0x1A) < 220 - n: im = alone(sprite(p, a, n, True)); im = im if u(w, a + 0xA) & 0x4000 else im.transpose(Image.FLIP_LEFT_RIGHT); q = got.setdefault(im.tobytes(), [0, im]); q[0] += 1
            for o, v in zip((0x16, 0x1A), at): p.put(SUIT + o, v)
            p.guard(); p.step(p.talk() or [])
        paper([max(got.values(), key=lambda q: q[0])[1]], name)
    maps = []
    for state in ('/tmp/ghchase_10.st', '/tmp/ghchase_36.st'): p.e.load(open(state, 'rb').read()); p.e.step([]); ram = np.frombuffer(bytes(p.w()), np.uint8); maps.append(Image.fromarray(F.picture(p.e.save(), ram, F.parts(ram))))
    out = os.path.join(ROOT, 'bg', 'gh_8-5'); maps[0].save(out + '.png'); Image.fromarray(bg.bgmap(p.e.save(), 1)[0]).crop((0, 0, 256, 256)).save(out + '_far.png'); veil(p.e.save(), 'ghcloud')
    for name, box in WRECKED.items(): maps[1].crop(box).save(os.path.join(OUT, name + '.png'))
    d = np.argwhere((np.array(maps[0]) != np.array(maps[1])).any(2)); print('壊れて替わる所', {n: [int(v) for v in (*q.min(0)[::-1], *(q.max(0) + 1)[::-1])] for n, q in (('nose', d[d[:, 1] < 780]), ('fin', d[(d[:, 1] >= 780) & (d[:, 0] > 250)]), ('tail', d[(d[:, 1] >= 780) & (d[:, 0] <= 250)])) if len(q)})
    p.e.em = None
    for no, name in ((0x55, 'five'), (0x6E, 'pilot5')): visage(no, name)


GAUNT = [0xE17F, 0xE1C8, 0xE219, 0xE26A, 0xE2BB]   # 砲を下ろした姿と、起こす 4 枚
WRECKED = {'ghbow': (592, 176, 720, 288), 'ghfin': (832, 288, 896, 336), 'ghaft': (912, 176, 976, 224)}   # 輸送機の、砲台ごとに壊れる所（地図の px）

ALLY = [0xF0ED, 0xF10E, 0xF12F, 0xF150, 0xF171, 0xF192, 0xF1B3, 0xF1D4, 0xF1F5]   # ガーディアンの機体：歩く 8 枚・宙で脚を縮めた姿


def rally():
    """面 9-1：ガーディアンの機体（ghgdn.png）、アニタの艇（ghfly.png）、防衛隊の紫の機体 3 種（ghraidv・ghcanv・ghrokv.png）。地図と空は gunhazard_field.py 9-1。先に scratch/verify/ghstage.py（start 9-1 rally、go rally …）"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play, two, u
    from collections import Counter
    p = Play('/tmp/ghrally_in.st', 'ghrally_art'); p.save = lambda *a: None; seen = {k: Counter() for k in ALLY}
    for f in range(480):   # 2 体が重なる時や、画面の端で切れる時があるので、いちばん多く出た絵を取る
        w = p.w()
        for a in range(0xE40, 0x1340, 0x40):
            if u(w, a) and u(w, a + 0x30) == 0xE002 and u(w, a + 8) in ALLY and 40 < two(w, a + 0x16) < 216:
                im = sprite(p, a, 32, True)
                if np.array(im)[..., 3].any(): seen[u(w, a + 8)][alone(im).tobytes()] += 1
        p.guard(); p.step(p.talk() or [])
    paper([Image.frombytes('RGBA', (64, 64), seen[k].most_common(1)[0][0]).transpose(0) for k in ALLY], 'ghgdn')
    p.e.load(open('/tmp/ghrally_21.st', 'rb').read()); p.e.step([]); w = p.w(); paper([sprite(p, next(a for a in range(0xE40, 0x1340, 0x40) if u(w, a) and u(w, a + 0x30) == 0xDCC6), 24, True).transpose(0)], 'ghfly')
    for src, foe, n in (('ghraid', 0xAF8A, 2600), ('ghcan2', 0xB1F6, 2600), ('ghrok', 0xB090, 2600)):
        p.e.load(open('/tmp/ghrally_7.st', 'rb').read())
        def go():
            for a in range(0xE40, 0x1340, 0x40):   # ほかの種類は退かせる
                if u(p.w(), a) and u(p.w(), a + 0x30) in (0xAF8A, 0xB1F6, 0xB090) and u(p.w(), a + 0x30) != foe: p.put(a + 0x24, 0)
            p.guard(); p.step(p.talk() or (['RIGHT'] + ['B'] * (p.f % 60 < 30) if p.f % 400 < 200 else ['LEFT'] if p.f % 400 > 330 else []))
        recolor(p, src, src.rstrip('2') + 'v', foe, go, n)


def meteor():
    """面 9-9：メテオストームの紺の機体（ghhovm.png）、水色の盾の機体（ghshdb.png）、紫の 4 本足の機体（ghquadv.png）、突撃兵 3 人の顔（faces/g_storm….png。2 はやられた時）。先に scratch/verify/ghmeteor.py"""
    for src, st, row, name in (('ghshd', 'AF46', 14, 'ghshdb'), ('ghquad', 'B144', 11, 'ghquadv'), ('ghhov', 'B482', 15, 'ghhovm')): repaint(src, ('/tmp/gh43_4-3B.st', 14), (f'/tmp/ghmeteor_{st}.st', row), name)
    P = np.load('/tmp/ghmeteor_talk.npy')
    for i, n in enumerate(('storm', 'stormb', 'stormc', 'storm2', 'stormb2', 'stormc2')): Image.fromarray(P[(0, 2, 3, 6, 5, 4)[i]][7:47, 16:48].astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', f'g_{n}.png'))


def aegis():
    """面 4-6：盾の機体エイジス（ghaeg.png。立つ・歩く 6 枚）、その後ろで撃つ緑の銃の機体（ghbrdg.png）、兵士の顔（faces/g_aegis.png）。先に scratch/verify/ghaegis.py"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play, SUIT, two, u
    WALK = [0xAE4D, 0xAE7A, 0xAE8F, 0xAEA4, 0xAEB9, 0xAECE, 0xAEE3]; p = Play('/tmp/ghaegis_boss.st', 'ghaegis_art'); p.save = lambda *a: None; got = {}; rows = {}
    foes = lambda w: [(a, u(w, a + 0x30)) for a in range(0xE80, 0x1240, 0x40) if u(w, a)]
    while len(rows) < 2:   # 後ろの銃の機体（耐久 350）と、湧く銃の機体（120）が並ぶ所で、色の組を読む
        w = p.w(); rows = {two(w, a + 0x24) > 130: 8 + (int(w[a + 0xB]) >> 1 & 7) for a, d in foes(w) if d == 0xAFCE and p.f > 110}; [p.put(a + 0x24, 350) for a, d in foes(w) if d == 0xAFCE and two(w, a + 0x24) > 130]; p.guard(); t = p.talk(); p.step(t or [])
    open('/tmp/ghaegis_pair.st', 'wb').write(p.e.save())
    p.e.load(open('/tmp/ghaegis_boss.st', 'rb').read()); p.e.step([]); f = 0
    while set(WALK) - set(got) and f < 2000:   # 盾の機体だけを残して、姿を撮る
        w = p.w(); mx = two(w, SUIT + 0x16)
        for a, d in foes(w):
            if d != 0xB2E8: p.put(a, 0) if f > 104 else None; continue
            x, y, k = two(w, a + 0x16), two(w, a + 0x1A), u(w, a + 8); p.put(a + 0x24, 40)
            if f > 108 and k in WALK and k not in got and 34 < x < 222 and 34 < y < 190 and abs(x - mx) > 48: im = alone(sprite(p, a, 40)); got[k] = im if u(w, a + 0xA) & 0x4000 else im.transpose(Image.FLIP_LEFT_RIGHT)
        p.guard(); t = p.talk(); k = f // 45 % 4; p.step(t if t is not None else ['B'] * (f > 150 and k < 2) + ['LEFT'] * (k == 2) + ['RIGHT'] * (k == 0) + ['Y'] * (f % 4 < 2)); f += 1
    print(rows, [hex(k) for k in got]); paper([got[k] for k in WALK], 'ghaeg')
    repaint('ghbrd', ('/tmp/ghaegis_pair.st', rows[False]), ('/tmp/ghaegis_pair.st', rows[True]), 'ghbrdg')
    Image.fromarray(np.load('/tmp/ghaegis_talk.npy')[0][7:47, 16:48].astype(np.uint8)).save(os.path.join(ROOT, 'sprites', 'faces', 'g_aegis.png'))


def deck(p):
    """2 枚目の背景（表 $5000 語）に描いてある艦。256×256 で一巡する"""
    from snesgfx import blocks, rgb555
    b = blocks(p.e.save()); V = np.frombuffer(b['VRA'], np.uint8); cg = np.frombuffer(b['PPU'][63:575], '>u2'); im = np.zeros((256, 256, 4), np.uint8)
    for i, e in enumerate(V.view('<u2')[0x5000:0x5400].tolist()):
        q = np.unpackbits(V[(e & 0x3FF) * 32:][:32].reshape(2, 8, 2, 1), axis=3); t = q[0, :, 0] + 2 * q[0, :, 1] + 4 * q[1, :, 0] + 8 * q[1, :, 1]; y, x = divmod(i, 32)
        if e & 0x4000: t = t[:, ::-1]
        if e & 0x8000: t = t[::-1]
        for c in range(1, 16): im[y * 8:y * 8 + 8, x * 8:x * 8 + 8][t == c] = (*rgb555(int(cg[(e >> 10 & 7) * 16 + c])), 255)
    return im


def bombard():
    """面 9-2：空中艦（ghraider.png。2 枚目の背景に描いてある）、落とす爆弾（ghcanis.png）、紫の盾の機体と爆撃機（ghshdv・ghbmrv.png）。地図は gunhazard_field.py 9-2。先に scratch/verify/ghstage.py（start 9-2 bomb、go bomb …）"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play, two, u
    p = Play('/tmp/ghbomb_in.st', 'ghbomb_art'); p.save = lambda *a: None; ship = np.zeros((312, 312, 4), np.uint8); LEFT, TOP = 56, 64   # LEFT：物の位置から左へ何 px まで取るか、TOP：世界の縦 0 に当たる、背景の表の行
    here = lambda k: next((a for a in range(0xE40, 0x1340, 0x40) if u(p.w(), a) and u(p.w(), a + 0x30) == k), None)
    for state, n, late in (('11', 330, 0), ('11', 330, 20), ('11', 330, 40), ('13', 330, 0), ('24', 260, 0), ('24', 260, 30), ('26', 200, 0)):
        p.e.load(open(f'/tmp/ghbomb_{state}.st', 'rb').read())
        for f in range(n):
            w, a = p.w(), here(0xCE4A)
            if a and f % 6 == 0 and two(w, 0x8B) < 16 and two(w, a + 0x1A) + two(w, 0x8B) < 40:   # 画面が上の端まで上がっている間だけ、上の行まで読みこまれる
                o = np.arange(8, 248) - two(w, a + 0x16); o = o[(o >= -LEFT) & (o < 312 - LEFT)]; new, old = deck(p)[TOP:TOP + 104, (o + 192) % 256], ship[:104, o + LEFT]; ship[:104, o + LEFT] = np.where(old[..., 3:] == 0, new, old)
            p.guard(); p.step(p.talk() or (['A'] if (f + late) % 60 < 45 else []))
    paper([Image.fromarray(ship)], 'ghraider')
    p.e.load(open('/tmp/ghbomb_24.st', 'rb').read()); seen = {}
    for f in range(1000):
        w = p.w()
        for a in range(0xE40, 0x1340, 0x40):
            if u(w, a) and u(w, a + 0x30) == 0xD290 and 26 < two(w, a + 0x1A) < 190 and 30 < two(w, a + 0x16) < 226: seen.setdefault(u(w, a + 8), sprite(p, a, 20, True))
        p.guard(); p.step(p.talk() or ['RIGHT'])
    paper([seen[k] for k in (0xDE93, 0xDE9E, 0xDE88)], 'ghcanis')
    def go(): p.guard(); p.step(p.talk() or (['RIGHT'] if p.f % 300 < 120 else ['LEFT'] if p.f % 300 > 260 else []))
    for src, foe in (('ghshd', 0xAF46), ('ghbmr', 0xBB7F)): p.e.load(open('/tmp/ghbomb_5.st', 'rb').read()); recolor(p, src, src + 'v', foe, go, 3000)


def galza():
    """面 9-3（ガルツァの基地）：妨害電波の装置の壊れた跡（ghruin24.png）と、紫の大きい機体（ghbigv.png）。先に ghgalza.py と、gunhazard_field.py を /tmp/ghamaz_8.st で（出力は引数のフォルダ）"""
    paper([Image.open(os.path.join(sys.argv[2], 'gh_ghamaz_8.png')).convert('RGBA').crop((1344, 304, 1456, 400))], 'ghruin24')
    repaint('ghbig', ('/tmp/gh43_4-3D.st', 14), ('/tmp/ghamaz_8.st', 14), 'ghbigv')


def data():
    """面 9-4（データの基地）：臼砲の小型の機体（ghkel.png）・背に砲を積んだ重い機体（ghcsr.png）と、紫の機体（ghgruv.png）。先に ghstage.py start で bpa・bpb"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play, SUIT, two, u; from ghgalza import near
    p = Play('/tmp/ghbpa_in.st', 'ghdata_art'); p.save = lambda *a: None
    for state, foe, name, n, L, at in (('a', 0xB39C, 'ghkel', 20, MORTAR, [(1650, 540), (1800, 480), (1620, 470)]), ('b', 0xB40E, 'ghcsr', 34, CANNON, [(560, 390), (560, 310), (480, 390)])):
        p.e.load(open(f'/tmp/ghbp{state}_in.st', 'rb').read()); p.e.step([]); got = {}
        for f in range(1100):
            w = p.w(); p.guard(); x, y = at[f // 140 % 3]; near(p, w, SUIT + 0x16, x, two(w, 0x89)); near(p, w, SUIT + 0x1A, y, two(w, 0x8B)); p.put(SUIT + 0x10, 0); p.step(p.talk() or []); w = p.w()
            for a in range(0xE40, 0x1340, 0x40):
                if not u(w, a) or u(w, a + 0x30) != foe: continue
                p.put(a + 0x24, 3000); x, y = two(w, a + 0x16), two(w, a + 0x1A)
                if not (n < x < 256 - n and n < y < 190 and abs(x - two(w, SUIT + 0x16)) > 50): continue
                im = alone(sprite(p, a, n, True)); im = im if u(w, a + 0xA) & 0x4000 else im.transpose(Image.FLIP_LEFT_RIGHT); m = int((np.array(im)[..., 3] > 0).sum()); k = u(w, a + 8), int(w[a + 0x29])   # ＋29：銃の向き
                if m and (k not in got or m < got[k][1]): got[k] = im, m
        print('無い', [hex(k[0]) for k in L if k not in got]); paper([got[k][0] for k in L if k in got], name); print('足もと', max(got[k][0].getbbox()[3] for k in L if k in got) - n)
    repaint('ghgru', ('/tmp/gh43_4-3B.st', 14), ('/tmp/ghbpa_in.st', 14), 'ghgruv')


def vessel():
    """面 9-5：空中戦艦（ghrio.png。無傷と、沈む時の 2 枚。2 枚目の背景に描いてある）、その砲塔（ghrgun.png）、紫の可変機（ghlavv.png）。地図は gunhazard_field.py 9-5。先に scratch/verify/ghstage.py start 9-5 brio と、scratch/verify/ghrio.py"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play; from ghrio import CORE, GUNS, SHIP, clean, hang, two
    p = Play('/tmp/ghbrio_meet.st', 'c'); p.save = lambda *a: None; HALF = 264; out = []
    for runs in ((('meet', 1, 0), ('pass', 1, 0), ('nose', 0, 0)), (('nose', 0, 1), ('nose', 1, 1), ('meet', 1, 1))):   # [状態, 艦を動かす向き, 沈めるか]
        im = np.zeros((2 * HALF, 2 * HALF, 4), np.uint8)
        for state, way, sink in runs:
            p.e.load(open(f'/tmp/ghbrio_{state}.st', 'rb').read())
            for f in range(230):
                w = p.w(); x = two(w, SHIP + 0x16); p.guard(); clean(p, w); hang(p, w, 60, 120)
                if sink and f == 2: p.put(SHIP + CORE, 0)
                if f > 20: p.put(SHIP + 0x16, (x + way * 4) & 0xFFFF)
                if f % 6 == 0 and (f > 20 or not sink) and abs(x) < 460:
                    o = np.arange(24, 216) - x; o = o[(o >= 2 - HALF) & (o < HALF)]; new = deck(p)[:170, (o + 192) % 256]; at = (slice(HALF - 97, HALF + 73), o + HALF - 2); im[at] = np.where(new[..., 3:] > 0, new, im[at])   # −97・−2：物の位置と背景の表のずれ
                p.step(p.talk() or [])
        out.append(Image.fromarray(im)); print(out[-1].getbbox())
    paper(out, 'ghrio')
    guns(p.e, lambda a, n: sprite(p, a, n), [('meet', GUNS[2], range(256), lambda: p.e.load(open('/tmp/ghbrio_meet.st', 'rb').read()))], 'ghrgun')


def bahia():
    """面 9-6（バイアブランカ基地）：撃って開ける隔壁の壊れた跡（ghruin25〜29）と灯りの跡（ghruin30）、床からせり上がるミサイルの台（ghpad.png）。先に ghstage.py start で bah6B、scratch/verify/ghbahia.py で壊した後の地図"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play, SUIT, two, u; from ghgalza import near
    for n, (k, x, y, w, h) in enumerate((('B', 1040, 384, 48, 96), ('A', 1520, 736, 48, 96), ('A', 2224, 112, 48, 96), ('B', 768, 1056, 128, 48), ('C', 2448, 1072, 128, 48), ('A', 1504, 96, 16, 32))): paper([Image.open(os.path.join(sys.argv[2], f'gh_ghbr{k}.png')).convert('RGBA').crop((x, y, x + w, y + h))], f'ghruin{25 + n}')
    p = Play('/tmp/ghbah6B_in.st', 'ghbahia_art'); p.save = lambda *a: None; born, got = None, {}
    for f in range(900):
        p.guard(); t = p.talk(); w = p.w()
        if t is None: near(p, w, SUIT + 0x16, 400, two(w, 0x89)); near(p, w, SUIT + 0x1A, 400, two(w, 0x8B)); p.put(SUIT + 0x10, 0)
        p.step(t or []); w = p.w()
        for a in range(0xE80, 0x1340, 0x40):
            if u(w, a) and u(w, a + 0x30) == 0xBA0D and two(w, a + 0x16) + two(w, 0x89) == 468:
                born = f if born is None else born; p.put(a + 0x24, 1280)
                if f - born in PAD: im = np.array(sprite(p, a, 40)); im[41:] = 0; got[f - born] = Image.fromarray(im)   # 床から下は、床に隠れる
    paper([got[k] for k in PAD], 'ghpad'); p.e.em = None


PAD = (50, 132, 138, 144, 150, 156, 161, 166, 170, 174, 178, 182, 185, 190, 200)   # 置かれてからの f：閉じた姿、開いてせり上がる 13 枚、構えた姿
MORTAR = [(0xB566 + 0x12 * i, 2) for i in range(8)]   # 歩く 8 枚
CANNON = [(0xB7A5 + 0x23 * i, 2) for i in range(8)] + [(0xBA1B, 2), (0xB80E, 0), (0xB7A5, 8)]   # 歩く 8 枚・腰を落とす・斜め下と斜め上へ構える


def sentinel():
    """面 10-1（センチネルの護衛艦隊）：長い機首の攻撃機（ghjav.png）、吊り下がる照準機（ghspot.png。光は開発版で描く）、紫のシヴァルツ（ghschv.png）。先に scratch/verify/ghstage.py start 117 sen。地図は gunhazard_field.py を /tmp/ghsen_in.st で"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import SUIT, Play, two, u
    p = Play('/tmp/ghsen_in.st', 'c'); p.save = lambda *a: None; p.f = 0
    def go():
        p.guard(); [p.put(SUIT + o, v) for o, v in ((0x16, 30), (0x1A, 190))]; p.step(p.talk() or []); p.f += 1
    for foe, name in ((0xB796, 'ghjav'), (0xB3D6, 'ghspot')):
        while True:
            go(); w = p.w(); a = next((q for q in range(0xE80, 0x1340, 0x40) if u(w, q) and u(w, q + 0x30) == foe), None)
            if a and 60 < two(w, a + 0x16) < 190 and 60 < two(w, a + 0x1A) < 170 and u(w, a + 8) in (0x9C42, 0xB70C) and alone(sprite(p, a, 48, True)).getbbox()[3] < 90: break
        paper([alone(sprite(p, a, 48, True))], name)
    recolor(p, 'ghsch', 'ghschv', 0xB74A, go, 2600)
    p.e.em = None


def engines():
    """面 10-2（センチネルのエンジン）：壊れたエンジン 2 種・支柱 2 種・噴射の台 4 種（ghruin31〜38。置き場の「種類」0〜7 の順）、甲板からせり上がる砲台（ghdmgun.png。玉の上半分と砲。向き 16 コマ）。先に ghstage.py start 10-2 eng、scratch/verify/ghengine.py turret・break と、gunhazard_field.py /tmp/gheng_in.st・/tmp/gheng_brk.st・/tmp/gheng_brk2.st（出力は引数のフォルダ）"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play, u
    pic = lambda n: Image.open(os.path.join(sys.argv[2], f'gh_gheng_{n}.png')).convert('RGBA')
    for a, b in (('in', ''), ('in_far', '_far')): pic(a).save(os.path.join(ROOT, 'bg', f'gh_10-2{b}.png'))
    for i, (st, x, y, (l, t, w, h)) in enumerate(ENGINE): paper([pic(st).crop((x + l, y + t, x + l + w, y + t + h))], f'ghruin{31 + i}')
    row = np.array([min(144, max(0, 8 * round((99 - v) / 6))) for v in range(224)]); Image.fromarray(np.dstack([np.repeat(np.repeat(row[:, None, None], 256, 1), 3, 2), np.full((224, 256, 1), 255)]).astype(np.uint8)).save(os.path.join(OUT, 'ghhaze.png'))   # 奥の景色にだけ足す明るさ（54〜99 行目を測った。6 行ごとに 8。上は白く飽和するので、同じ割合で延ばした）
    p = Play('/tmp/gheng_gun.st', 'c'); p.save = lambda *a: None; s = p.e.save(); gun = {}
    for k in range(8, 13):   # 上から左までを取り、右はその裏返し。下へは向かないので、真横の絵を入れておく
        p.e.load(s); a = next(q for q in range(0xE40, 0x1340, 0x40) if u(p.w(), q + 0x30) == 0xB90E)
        for _ in range(3): p.put(a + 0x36, (8 - k) * 0x1000 & 0xFFFF); p.guard(); p.step([])
        gun[k] = alone(sprite(p, a, 48)); gun[16 - k] = gun[k].transpose(Image.FLIP_LEFT_RIGHT)
    paper([gun[min(12, max(4, k))] for k in range(16)], 'ghdmgun'); print([gun[k].getbbox() for k in range(8, 13)]); p.e.em = None


ENGINE = [('brk', 1000, 376, (-40, -40, 80, 64)), ('brk2', 2392, 264, (-40, -48, 80, 80)), ('brk', 1704, 408, (-8, -24, 16, 48)), ('brk', 1832, 408, (-8, -24, 16, 48)),   # [壊した後の状態, 置き場の横・縦, そこから見た左・上・幅・高さ]
          ('brk', 936, 232, (-40, -40, 64, 64)), ('brk', 1144, 376, (-40, -24, 64, 48)), ('brk', 1464, 376, (-40, -24, 64, 48)), ('brk', 1064, 232, (-40, -40, 64, 64))]


def held(p, state, foe, n, f_max, gun=None, stand=None, pick=lambda im, n: n):
    """定義 foe の 1 体だけを残し、同じ絵が 3 f 続いた姿を絵の番地ごとに写す（左向き。いちばん多く出た、まったく同じ絵）。gun：砲の向き（枠の ＋28・＋29）がこの値の時だけ。pick：同じ番地の絵（と、その出た数）から選ぶ点の付け方。stand：自機を 240 f ごとに置き直す画面の横"""
    from ghplay import two, u
    p.e.load(open(state, 'rb').read()); p.e.step([]); seen, run = {}, [0, 0]
    for f in range(f_max):
        w = p.w(); L = [a for a in range(0xE80, 0x1340, 0x40) if u(w, a) and u(w, a + 0x30) == foe]; [p.put(a, 0) for a in L[1:]]
        for a in L[:1]:
            p.put(a + 0x24, 20000); k, x = u(w, a + 8), two(w, a + 0x16); run = [k, run[1] + 1 if k == run[0] else 0]
            if run[1] < 2 or gun is not None and (w[a + 0x28], w[a + 0x29]) != (gun, gun) or not n * 0.8 < x < 256 - n * 0.8: continue
            im = alone(sprite(p, a, n, True)); im = im if u(w, a + 0xA) & 0x4000 else im.transpose(Image.FLIP_LEFT_RIGHT); z = seen.setdefault(k, {}).setdefault(im.tobytes(), [im, 0]); z[1] += 1
        if stand: p.put(0xE16, stand[f // 240 % len(stand)])
        p.guard(); p.step(p.talk() or [])
    return {k: max(v.values(), key=lambda z: pick(*z))[0] for k, v in seen.items()}


def lunge(p):
    """槍を構えて駆ける姿：自機を動かさずに待つと、1000 f から駆けだす（$A9:D280）。絵が替わって 3 f より後の、砂ぼこりのいちばん少ないコマ"""
    from ghplay import u
    got, run = {}, [0, 0]; size = lambda im: (np.array(im)[..., 3] > 0).sum()
    for f in range(1060):
        p.e.step([]); w = p.w(); p.put(0xE24, 200); a = next((a for a in range(0xE80, 0x1340, 0x40) if u(w, a) and u(w, a + 0x30) == 0xC308), None)
        if a is None: continue
        p.put(a + 0x24, max(200, u(w, a + 0x24))); k = u(w, a + 8)
        run = [k, run[1] + 1 if k == run[0] else 0]
        if k not in (0xB57F, 0xB4C9) or run[1] < 4: continue
        im = alone(sprite(p, a, 64, True)); im = im if u(w, a + 0xA) & 0x4000 else im.transpose(Image.FLIP_LEFT_RIGHT); got[k] = min(got.get(k, im), im, key=size)
    return got


def bridge():
    """面 10-3（センチネルの機内）：近衛兵の機体（ghroy.png）、4 本足の機体（ghspd.png）、近衛隊長の機体（ghedl.png。槍を回す 16 枚は 17〜32 コマ、槍を構えて駆ける 2 枚は 33・34）、乗員（ghcrew.png）、総統の座（ghseat.png）と映る顔（ghlord.png）、会話の顔 9 枚。
    先に scratch/verify/ghbridge.py で原作を通す（状態 /tmp/ghbri_<場面>_<段>.st）。地図は gunhazard_field.py（場面 a /tmp/ghsen3_in.st、b /tmp/ghsen3b_in.st、c /tmp/ghbri_2_2.st。出力は引数のフォルダ）"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play, two, u
    for st, k in (('ghsen3_in', 'a'), ('ghsen3b_in', 'b'), ('ghbri_2_2', 'c')): Image.open(os.path.join(sys.argv[2], f'gh_{st}.png')).save(os.path.join(ROOT, 'bg', f'gh_10-3{k}.png'))
    p = Play('/tmp/ghbri_1_0.st', 'c'); p.save = lambda *a: None
    air = poses(p, '/tmp/ghbri_1_0.st', 0xC498, 40, 1500, room=40, own=True, hp=30000); g = {**air, **held(p, '/tmp/ghbri_1_0.st', 0xC498, 40, 2200, 2)}
    paper([g[k] for k in (0xD8AD, 0xD8D1, 0xD8F2, 0xD913, 0xD934, 0xD955, 0xD976, 0xD997, 0xD9FA, 0xDA7E, 0xDC20)], 'ghroy')
    q = held(p, '/tmp/ghbri_0_34.st', 0xC138, 64, 2300, stand=(30, 226)); paper([q[k] for k in (0xBA3B, 0xBA86, 0xBAD1, 0xBB1C, 0xBB67, 0xBBB2, 0xBBFD, 0xBC48, 0xBD4C, 0xBE64, 0xBDCE)], 'ghspd')
    v = {**held(p, '/tmp/ghbri_2_5.st', 0xC308, 64, 2600, stand=(40, 215)), **{k: im for k, im in poses(p, '/tmp/ghbri_2_5.st', 0xC308, 64, 2200, room=64, own=True, hp=20000).items() if k in (0xB295, 0xB350, 0xAE91)}}
    p.e.load(open('/tmp/ghbri_2_5.st', 'rb').read()); spin = []
    for f in range(692):   # 槍を回す：1 周 32 f。自機を画面の 120 に置くと、649 f から回し始める
        a = next((a for a in range(0xE80, 0x1340, 0x40) if u(p.w(), a + 0x30) == 0xC308), None); a and p.put(a + 0x24, 20000)
        if f >= 660 and f % 2 == 0: spin.append(sprite(p, a, 64, True))
        p.put(0xE16, 120); p.guard(); p.step(p.talk() or [])
    p.e.load(open('/tmp/ghbri_2_5.st', 'rb').read()); rush = lunge(p)
    paper([*(v[k] for k in (0xAA46, 0xAAD2, 0xAB5B, 0xABE4, 0xAC6D, 0xACF6, 0xAD7F, 0xAE08, 0xB088, 0xAFE4, 0xAE91, 0xB137, 0xB1E6, 0xB295, 0xB350, 0xB40B)), *spin[:16], *(rush[k] for k in (0xB57F, 0xB4C9))], 'ghedl')
    p.e.load(open('/tmp/ghbri_0_70.st', 'rb').read()); p.e.step([]); a = next(a for a in range(0xE80, 0x1340, 0x40) if u(p.w(), a + 0x30) == 0xD4C2 and 16 < two(p.w(), a + 0x16) < 240); st, men = p.e.save(), []
    for k in (0xE484, 0xE48A, 0xE490, 0xE496, 0xE49C):
        p.e.load(st)
        for _ in range(4): p.put(a + 8, k); p.put(a + 0xC, 0); p.step([])
        im = alone(sprite(p, a, 16, True)); men.append(im if u(p.w(), a + 0xA) & 0x4000 else im.transpose(Image.FLIP_LEFT_RIGHT))
    paper(men, 'ghcrew')
    p.e.load(open('/tmp/ghbri_2_22.st', 'rb').read()); p.step([]); a = next(a for a in range(0xE80, 0x1340, 0x40) if u(p.w(), a + 0x30) == 0xD8DA); paper([alone(sprite(p, a, 24, True))], 'ghseat')
    p.e.shot('/tmp/ghbri_lord.png'); im = np.array(Image.open('/tmp/ghbri_lord.png').convert('RGBA')); y = (im[..., 0].astype(int) - im[..., 2] > 90) & (im[..., 1] > 150); y[:16] = 0; v, u2 = np.argwhere(y).mean(0); r = 32
    c = im[round(v) - r:round(v) + r, round(u2) - r:round(u2) + r].copy(); V, U = np.mgrid[:64, :64] - 31.5; c[np.hypot(V, U) > 31.5] = 0; paper([Image.fromarray(c)], 'ghlord'); print('顔の中心', u2, v); p.e.em = None
    for no, name in ((0x45, 'felder5'), (0x46, 'felder6'), (0x47, 'felder7'), (0x48, 'felder8'), (0x49, 'felder9'), (0x56, 'five2'), (0x57, 'lord'), (0x58, 'lord2'), (0x66, 'crew')): visage(no, name)



def ascent():
    """面 11-1（アトラスの外壁）：母艦（ghcarr.png。画面に固定した 1 枚目の背景）、外壁の砲台（ghprong.png。真下から反時計回りに 22.5° ずつ 16 枚）、横穴の天井から下がる爪（ghtalon.png）、地図 gh_11-1.png と空の色 gh_11-1_far.png（画面の行ごとの色）
    先に scratch/verify/ghatlas.py で原作を通す（状態 /tmp/ghatl1_<場面>_<段>.st）。地図は gunhazard_field.py（出力は引数のフォルダ）"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play, two, u; import bg
    Image.open(os.path.join(sys.argv[2], 'gh_ghatl1_in.png')).save(os.path.join(ROOT, 'bg', 'gh_11-1.png'))
    p = Play('/tmp/ghatl1_0_14.st', 'c'); p.save = lambda *a: None; p.e.step([])

    def hull(st): im = bg.bgmap(st, 0); return np.array(im[0] if isinstance(im, tuple) else im)
    im = hull(p.e.save()); p.e.load(open('/tmp/ghatl1_0_3.st', 'rb').read()); p.e.step([]); right = hull(p.e.save()); im[:, 128:] = right[:, 128:]; paper([Image.fromarray(im)], 'ghcarr')   # 昇る間の地図には艦の左の 48 px が無く、突入の後の地図には右の端の 8 px が無い
    p.e.load(open('/tmp/ghatl1_0_14.st', 'rb').read()); p.e.step([])
    a = next(a for a in range(0xE80, 0x1340, 0x40) if u(p.w(), a + 0x30) == 0xD3A6 and 100 < two(p.w(), a + 0x16) < 220); q = sprite(p, a, 128, True).crop((108, 44, 148, 92)); o = Image.new('RGBA', (48, 48)); o.paste(q, (4, 0)); paper([o], 'ghtalon')
    p.e.load(open('/tmp/ghatl1_0_3.st', 'rb').read()); w = p.w(); a = next(a for a in range(0xE80, 0x1340, 0x40) if u(w, a + 0x30) == 0xB9E0 and 100 < two(w, a + 0x16) < 150); mates = [q for q in range(0xE80, 0x1340, 0x40) if u(w, q + 0x30) == 0xB9E0 and q != a]   # 隣の砲台は、画面の外へどけて写す
    st, gun = p.e.save(), []
    for k in range(16):
        p.e.load(st)
        for _ in range(4): [p.e.data.memory.assign(0x7E0000 + a + q, '|u1', (128 - 16 * k) % 256) for q in AIM]; [p.put(q + 0x16, 400) for q in mates]; p.e.step([])
        q = np.array(sprite(p, a, 48)); V, U = np.mgrid[:96, :96] - 47.5; th = -np.pi / 2 + k * np.pi / 8; d = np.angle(np.exp(1j * (np.arctan2(-V, U) - th))); q[(np.abs(d) > 0.7) & (np.hypot(V, U) > 8)] = 0; gun.append(Image.fromarray(q))   # 砲の向きから 40° より外は、よその物
    paper(gun, 'ghprong')
    p.e.load(open('/tmp/ghatl1_0_0.st', 'rb').read()); y = 60   # 光弾：自機を砲台と同じ高さに置き、水平に撃たせる。1 f おきに消える
    while True:
        w = p.w(); L = {q: u(w, q + 0x30) for q in range(0xE80, 0x1340, 0x40)}; [p.put(q, 0) for q in L if L[q] in (0xB74A, 0xBB7F)]; y = next((two(w, q + 0x1A) for q in L if L[q] == 0xB9E0), y)
        if 0xD814 <= u(w, 0xBC0) <= 0xD817 and two(w, 0xBD6) < 140 and abs(two(w, 0xBDA) - y) < 40:
            q = sprite(p, 0xBC0, 16)
            if q.getbbox(): break
        p.put(0xE24, 3000); 0xB9E0 in L.values() and (p.put(0xE1A, max(0, y)), p.put(0xE16, 40)); p.step(p.talk() or [])
    paper([q, Image.new('RGBA', q.size)], 'ghlaz')
    p.e.load(open('/tmp/ghatl1_in.st', 'rb').read()); L = []
    while len(L) < 100:   # 艦と塔の間の空。雨の線を除くため、行ごとにいちばん多い色を取る
        t = p.talk(); p.guard(); p.step(t or [])
        if t is None and 4180 < u(p.w(), 0x8B) < 4315: p.e.shot('/tmp/ghatl1_sky.png'); L.append(np.asarray(Image.open('/tmp/ghatl1_sky.png').convert('RGB'))[:, 202:216].copy())
    A = np.stack(L); g = np.array([[np.bincount(A[:, y, :, c].ravel()).argmax() for c in range(3)] for y in range(224)], np.uint8); g[:25] = g[25]; g[215:] = g[214]; o = np.zeros((256, 256, 4), np.uint8); o[..., 3] = 255; o[:224, :, :3] = g[:, None]; o[224:] = o[223]
    Image.fromarray(o).save(os.path.join(ROOT, 'bg', 'gh_11-1_far.png')); p.e.em = None


def spire():
    """面 11-2・11-3（アトラスの中）：青い無人機（ghuni.png。歩く 8 枚・かがむ・昇る・落ちる）、黒い球の小型機（ghorb.png。目が 1 周する 14 枚）、傷ついた母艦の前半分（ghhulk.png。2 枚目の背景。右の端が艦首、上の端が屋根）、手前に出る所の型紙、地図、縦穴の奥の景色
    先に scratch/verify/ghstage.py start で始めの状態、ghspire.py で /tmp/gh113_3.st・4・kBFD0・gh112_kB85A を作る。地図は gunhazard_field.py（出力は引数のフォルダ）"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play, two, u; import bg
    p = Play('/tmp/gh112_kB85A.st', 'c'); p.save = lambda *a: None; p.e.step([]); shaft = bg.bgmap(p.e.save(), 1)[0]
    for st, k in (('gh112_in', '11-2'), ('gh113_in', '11-3')):
        Image.open(os.path.join(sys.argv[2], f'gh_{st}.png')).save(os.path.join(ROOT, 'bg', f'gh_{k}.png')); Image.fromarray(shaft).save(os.path.join(ROOT, 'bg', f'gh_{k}_far.png'))

    def level(im, n):   # 銃を水平に構えた絵：銃口（いちばん左の点）が高いほどよい
        a = np.array(im)[..., 3] > 0; x = np.argmax(a.any(0)); return -int(np.argmax(a[:, x])) if n > 2 else -999
    g = held(p, '/tmp/gh113_4.st', 0xC454, 40, 3000, pick=level); air = poses(p, '/tmp/gh113_4.st', 0xC454, 40, 1500, room=40, own=True, hp=30000); g = {**air, **g}
    paper([g[k] for k in (0xD341, 0xD36C, 0xD394, 0xD3BC, 0xD3E4, 0xD40C, 0xD434, 0xD45C, 0xD4AC, 0xD5A5, 0xD5D4)], 'ghuni')
    q = poses(p, '/tmp/gh113_kBFD0.st', 0xBFD0, 16, 1200, own=True); paper([q[k] for k in sorted(q)], 'ghorb')
    p.e.load(open('/tmp/gh113_3.st', 'rb').read()); hull = {}
    for f in range(301):   # 母艦は、画面の幅だけ読みこまれる。画面を左へ送った 2 つの時の地図をつなぐ
        if f in (250, 300): hull[f] = bg.bgmap(p.e.save(), 1)[0]
        p.guard(); p.step(p.talk() or (['LEFT'] if f > 150 else []))
    o = np.zeros((272, 272, 4), np.uint8); o[:96, 12:36] = hull[250][16:112, 232:256]; o[:96, 36:272] = hull[300][16:112, :236]; paper([Image.fromarray(o)], 'ghhulk'); p.e.em = None


def summit():
    """面 11-4 の前半：黒い大きい球（ghbulb.png。目が 1 周する 6 枚）、昇降機の台（ghhoist.png）、地図 2 つ（gunhazard_field.py の出力は引数のフォルダ）。先に scratch/verify/ghspire.py で /tmp/gh114_kBF5E.st・lf_s13.st（右の縦穴を昇る間）を作る
    台は 3 枚目の背景で、画面の写しから取る：昇る間は画面に対して止まるので、点ごとの中央値で、流れる景色が消える。トラスは 128 px のくり返し。枠 A0C5 の位置は、台の左の端から 19 px 右・上の面"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play, two, u
    p = Play('/tmp/gh114_kBF5E.st', 'c'); p.save = lambda *a: None
    q = poses(p, '/tmp/gh114_kBF5E.st', 0xBF5E, 40, 900, own=True); paper([q[k].crop((20, 20, 60, 60)) for k in (0xA376, 0xA3A5, 0xA337, 0xA34C, 0xA361, 0xA38B)], 'ghbulb')
    p.e.load(open('/tmp/lf_s13.st', 'rb').read()); F = []
    for f in range(200):
        w = p.w(); a = [a for a in range(0xE80, 0x1340, 0x40) if u(w, a + 0x30) == 0xA0C5][0]; y = two(w, a + 0x1A); left = two(w, a + 0x16) - 19
        if f > 8: F.append(np.array(p.e.img().convert('RGB'))[y:y + 40])
        p.guard(); p.step(p.talk() or [])
    m = np.median(np.stack(F), 0).astype(np.uint8); cell = m[:, 62:190]; o = np.zeros((256, 256, 4), np.uint8)   # 62〜190 px：両脇の壁にかからない 1 くり返し
    for x in range(256): o[108:148, x, :3] = cell[:, (left + x - 62) % 128]; o[108:148, x, 3] = 255
    paper([Image.fromarray(o)], 'ghhoist')
    for st, k in (('gh114_in', '11-4'), ('ghcA_in', '11-4b')): Image.open(os.path.join(sys.argv[2], f'gh_{st}.png')).save(os.path.join(ROOT, 'bg', f'gh_{k}.png'))
    p.e.em = None


def backlight(state, at):
    """3 枚目の背景（2 bit、256×256 px）を、画面へ足す色のまま取る。at：地図の札の置き場（VRAM の語）。字は $3000 語"""
    b = bg.blocks(state); vram, cg = b['VRA'], np.frombuffer(b['PPU'][63:63 + 512], '>u2'); out = np.zeros((256, 256, 4), np.uint8)
    for y in range(32):
        for x in range(32):
            k = 2 * (at + y * 32 + x); e = vram[k] | vram[k + 1] << 8; t = np.array(bg.tile2(vram, (0x3000 + (e & 0x3FF) * 8) * 2)); t = t[::-1 if e & 0x8000 else 1, ::-1 if e & 0x4000 else 1]
            out[y * 8:y * 8 + 8, x * 8:x * 8 + 8] = np.array([(0, 0, 0, 0)] + [(*rgb555(int(cg[(e >> 10 & 7) * 4 + c])), 255) for c in (1, 2, 3)], np.uint8)[t]
    return out


def heart():
    """面 11-4 の後半：割れた殻の中の炉（ghreactor.png）、コアの光（ghheart.png。画面に足す色。3 枚）、回る遮蔽板（ghvane.png。1 f に 1 枚、16 枚で一巡）、雷の粒・火花・球（ghmote.png 4 枚・ghzap.png 5 枚・ghplas.png）、
    黒い小型機（ghmidge.png）、脱出ポッドの体と上の部分（ghcradle.png・ghcowl.png）、決闘の部屋の地図（bg/gh_11-4e.png）。状態は scratch/verify/ghshaft.py の後に、コア（/tmp/k3_out.st・r1_10.st・r1_300.st・r1_out.st）と決闘（/tmp/ghcD_in.st・dv_s12_3.st）まで進めた物"""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify')); from ghplay import Play, two, u; from gunhazard_field import field
    load = lambda n: (p.e.load(open(f'/tmp/{n}.st', 'rb').read()), p.e.step([])); objs = lambda sel=None: Image.fromarray(render2(parse2(p.e.save()), 3, 0x6000, sel=sel))
    p = Play('/tmp/k3_out.st', 'c'); p.save = lambda *a: None; load('k3_out'); vane, glow = [], {}
    for f in range(16):
        w = p.w(); x, y = two(w, 0xF56), two(w, 0xF5A); im = Image.new('RGBA', (500, 500)); im.paste(objs(lambda o: o['pal'] == 3), (100, 100)); vane.append(im.crop((x + 20, y + 20, x + 180, y + 180))); a = backlight(p.e.save(), 0x5400)[64:192, 64:192]; glow[a.tobytes()] = a; p.guard(); p.step([])
    paper(vane, 'ghvane'); light = [a.copy() for a in glow.values()]; light = [light[i] for i in (0, 1, 3)]   # ほかの組は、札を書きかえる途中の物
    for a in light: a[(a[..., :3] == a[0, 0, :3]).all(-1)] = 0   # 四隅の暗い色は、足しても見えない
    paper([Image.fromarray(a) for a in light], 'ghheart')
    want = {(328 + i, 16): ('ghmote', i // 2) for i in (0, 2, 4, 6)} | {(356 + i, 16): ('ghzap', i // 2) for i in range(0, 10, 2)} | {(452, 32): ('ghplas', 0)}; got = {}
    for n, span in (('k3_out', 440), ('r1_10', 200)):
        load(n)
        for f in range(span):
            P = parse2(p.e.save()) if f > (380 if n == 'k3_out' else 60) else None
            for o in obj_list(P, 3) if P else []:
                k = want.get((o['name'], o['size']))
                if o['pal'] != 6 or not k or k in got or not 0 <= o['x'] < 220 or o['y'] > 180: continue
                z = o['size']; im = Image.fromarray(render2(P, 3, 0x6000, sel=lambda q: all(q[c] == o[c] for c in ('name', 'pal', 'x', 'y')))).crop((o['x'], o['y'] + 1, o['x'] + z, o['y'] + 1 + z)); got[k] = im.transpose(Image.FLIP_LEFT_RIGHT) if o['hf'] else im
            p.guard(); p.step([])
    for name in ('ghmote', 'ghzap', 'ghplas'): paper([got[k] for k in sorted(got) if k[0] == name], name)
    q = poses(p, '/tmp/r1_300.st', 0xBF97, 20, 700, own=True); paper([q[k] for k in sorted(q)], 'ghmidge')
    load('dv_s12_3'); im = objs(); body, cowl = im.crop((26, 108, 26 + 64, 108 + 104)), im.crop((40, 0, 40 + 60, 80))
    for part, name in ((body, 'ghcradle'), (cowl, 'ghcowl')): o = Image.new('RGBA', (112, 112)); o.paste(part, ((112 - part.width) // 2, (112 - part.height) // 2)); paper([o], name)
    p.e.em = None; im, solid, far = field('/tmp/r1_300.st'); r = im[96:352, 960:1216].copy(); y, x = np.mgrid[0:256, 0:256]; r[((x - 127.5) / 118) ** 2 + ((y - 127.5) / 129) ** 2 > 1] = 0; Image.fromarray(r).save(os.path.join(OUT, 'ghreactor.png'))
    im, solid, far = field('/tmp/ghcD_in.st'); Image.fromarray(im[:, :512]).save(os.path.join(ROOT, 'bg', 'gh_11-4e.png')); Image.fromarray(far).save(os.path.join(ROOT, 'bg', 'gh_11-4e_far.png'))


if __name__ == '__main__': {'crack': crack, 'tower': tower, 'dusk': dusk, 'lamp': lamp, 'face': face, 'mates': mates, 'aegis': aegis, 'meteor': meteor, 'heart': heart, 'summit': summit, 'spire': spire, 'ascent': ascent, 'bridge': bridge, 'engines': engines, 'sentinel': sentinel, 'bahia': bahia, 'vessel': vessel, 'data': data, 'galza': galza, 'bombard': bombard, 'chase': chase, 'rally': rally, 'lair': lair, 'depot': depot, 'ruins': ruins, 'village': village, 'manor': manor, 'midg': midg, 'gate': gate, 'tunnel': tunnel, 'sea': sea, 'shore': shore, 'vault': vault, 'fleet': fleet, 'rail': rail, 'plant': plant, 'peace': peace, 'cave': cave, 'trail': trail, 'jang': jang, 'den': den, 'tent': tent, 'wood': wood, 'crash': lambda: crash(sys.argv[2]), 'slug': slug, 'command': command, 'base': base, 'way': way, 'capital': capital, 'palace': palace, 'home': home, 'cruise': cruise, 'safad': safad, 'core': core, 'naval': naval, 'gale': gale, 'barak': barak, 'camil': camil, 'zern': zern, 'city': city, 'mine': mine, 'camp': camp, 'heli': heli, 'clark': clark, 'atlas': atlas, 'fire': fire, 'fallen': fallen, 'lowgun': lowgun, 'items': items, 'ray': ray, 'sun': sun, 'quay': quay, 'radar': radar, 'vent': vent, 'dura': dura, 'horn': horn, 'lubon': lubon, 'alp': alp, 'elene': elene, 'osten': osten, 'units': units, 'faces': faces, 'cars': cars, 'hurt': hurt, 'hill': hill, 'raised': raised, 'ship': ship, 'foot': foot, 'cell': cell, 'base': base, 'wall': wall, 'sankt': sankt, 'brenda': brenda}[sys.argv[1]]()
