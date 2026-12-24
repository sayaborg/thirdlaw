#!/usr/bin/env python3
"""ヴァルケンの場面 7・10・12・13 の敵の絵を、部品ごとに取る（試作 603。検証は実機の画面と並べて）。出す所：assets/original/sprites/suits/
歩く機体（種類 12・32・36・66・68。描く処理 $82:A4FB）：部品の語の並びは、ひな形の ＋06（下の表 SUITS）。並びの始めほど手前。左上の置き場は組の ＋22（歩きの 8 枚の表）
  種類 6E（場面 14 のエース。試作 648）：組 $83:C736 の ＋20（描く処理 $84:C7EB）が姿の表 $84:CA28［置き場, 語の並び］× 20。始めの 8 つが歩きで、脚は 3 枚 1 組のまま前後と上下に動くだけ。ここでは姿 0 の脚を取り、ほかの機体と同じく関節で分ける
  絵：m○○torso 体・m○○front 手前の脚より前の腕と武器・m○○thighn など、脚を関節で 3 つに分けた物（n 手前、f 奥）
  脚の関節（絵の px）：自機と同じ形（膝が前）を全高で伸び縮みさせた寸法（src/sim.js の sized）が、脚の絵の足の裏・足首・膝に合う所。page.html の表 MECH_ART と同じ値
戦車（種類 38。$82:B90F）：車体（置き場 $83:A24B・語 A273）と、砲塔 4 向き（A253・A27B。左から 左向きの近く・左・右向きの近く・右。向きは返さない）。弾と同じ sprites/shots に置く
ジープ（種類 6C。$82:D79D）：左への速さで 3 枚（表 $83:C1AA の行：速さの上の桁・語・置き場）。絵は左向き
歩く機体の絵は右向き（語のまま）、車体は左向き、ジープは描いたまま（左向き）
種類 12 の状態 st_sc10_k12：st_sc10_play の空いた枠 $15B2 を岩の崩れる物 $82:C9E5 にして右へ進み、出来事（絵の入れかえ $84:F38F）のあとの状態"""
import json, os, struct, sys
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tools')]
from emu import Emu
from PIL import Image
from pics import cut_leg
from valken_boss7 import bank, rom, sheet, words
from valken_shots import one, parse2, ROOT
W = lambda a, n=1: struct.unpack_from('<%dH' % n, rom, a & 0x7FFF)
walk0 = lambda group: W(W(group + 0x22)[0])[0]   # 組の、歩きの始めの置き場
#  種類: [状態, 進める f, 語の並び, 置き場, 体の部品, 前の部品, 手前の脚, 奥の脚（部品の並び）, 脚の関節, 表のあるバンク（無ければ $83）]
J36, J66 = dict(hip=[9, 1.6], knee=[11.5, 7], ank=[8, 13], footTop=13), dict(hip=[8, 1.6], knee=[10.5, 7], ank=[6.5, 13], footTop=12)
SUITS = {'36': ['s7_x', 100, 0xA1D7, walk0(0xA093), [2], [0], [1], [3], J36], '12': ['sc10_k12', 0, 0xA1E7, walk0(0xA0C5), [2], [0], [1], [3], J36], '66': ['sc0c_11', 2, 0xC374, walk0(0xC342), [2], [0], [1], [3], J66],
    '32': ['sc07_dusk', 1, 0xA3ED, walk0(0xA2AD), [0, 1, 2], [], [3], [4], dict(hip=[9, -4.8], knee=[11.5, 3], ank=[6, 11.7], footTop=13)],
    '68': ['sc0d_11', 2, 0xC3E4, walk0(0xC3B2), [2], [0], [1], [3], dict(hip=[14, 7], knee=[18, 16.2], ank=[11.5, 26], footTop=28)],
    '6e': ['sc14_play', 0, 0xCCC4, 0xCA78, [0, 1, 2], [], [3, 4, 5], [6, 7, 8], dict(hip=[8.5, 3], knee=[11.5, 11.5], ank=[8.5, 20.5], footTop=16), bank(4)]}
if __name__ == '__main__':
    e, out, J = Emu('v'), os.path.join(ROOT, 'sprites', 'suits'), {}; os.makedirs(out, exist_ok=True)
    def put(name, q): q[0].save(os.path.join(out, name + '.png')); J[name] = q[1]; print(name, q[0].size, q[1])
    def state(n, f):
        e.load(open(os.path.join(ROOT, 'romdata', 'states', 'st_%s.bin' % n), 'rb').read())
        for _ in range(f): e.step([])
        return parse2(e.save())
    for k, (st, f, tiles, at, body, front, near, far, L, *r) in SUITS.items():
        P, Q = state(st, f), words(at, tiles, *r); put('m%storso' % k, sheet(P, [Q[i] for i in body]))
        if front: put('m%sfront' % k, sheet(P, [Q[i] for i in front]))
        legs = [sheet(P, [Q[i] for i in q]) for q in (near, far)]
        for s, (im0, _) in zip('nf', legs):
            for part, im in zip(('thigh', 'shin', 'foot'), cut_leg(im0, L)): im.save(os.path.join(out, 'm%s%s%s.png' % (k, part, s)))
        J['m%slegs' % k] = [at for _, at in legs]; print(k, 'legs', J['m%slegs' % k])
    # 物の位置をまん中にした正方形のコマを横に並べ、弾と同じ所に置く（画面は名前 pic とコマ fr で引く）
    def strip(name, P, rows, n, flip=False):
        im = Image.new('RGBA', (n * len(rows), n))
        for i, L in enumerate(rows): q, at = sheet(P, L); c = Image.new('RGBA', (n, n)); c.paste(q, (n // 2 + at[0], n // 2 + at[1])); im.paste(c.transpose(Image.FLIP_LEFT_RIGHT) if flip else c, (n * i, 0))
        im.save(os.path.join(ROOT, 'sprites', 'shots', name + '.png')); print(name, im.size)
    P = state('s7_x', 2); strip('v7tank', P, [words(0xA24B, 0xA273)], 64, True); strip('v7turret', P, [words(0xA253 + 8 * i, 0xA27B + 8 * i) for i in range(4)], 64)
    strip('v12jeep', state('sc12_play', 2), [words(*W(0xC1AA + 6 * i + 2, 2)[::-1]) for i in range(3)], 48); json.dump(J, open(os.path.join(out, 'suits.json'), 'w'))
