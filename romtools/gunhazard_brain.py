#!/usr/bin/env python3
"""ガンハザードの敵の頭脳（行動の脚本）を ROM から読む。
  python3 romtools/gunhazard_brain.py B120 …      … 脚本を、日本語の命令の列で出す（番号は gunhazard_tables.py の「値」）
  python3 romtools/gunhazard_brain.py data        … 作った面の、敵の湧き方・行動の脚本・速さと武器の間を assets/original/gunhazardbrain.js に書く
脚本はバンク $A9。敵の欄 ＋38 が脚本、＋3A が今の命令、＋3C がその命令に入ってからの f 数。1 f に 1 命令ずつ、C1:EBC3 が動かす。
  頭の語：初めの態の番地。その後に、毎 f 上から見る条件の列（0 まで）。条件が成り立てば次の 1 語の命令を行い、成り立たなければその命令を飛ばす（C4:758C）。
  態：為（バンク $C1 の処理の番地と引数）の列。0 で、初めの態へ戻る。
  くじ（EC97）：バンク $C7 の表 [境・行き先] × n。0〜255 を引き、境が引いた数以下の最初の行へ行く。
条件の処理はバンク $C4 にあり、番地の所の語が命令の長さ。為の長さは、処理が C1:EBEA からの INY の列のどこへ飛ぶかで決まる。"""
import json
import os
import re
import sys

import gunhazard_dis as G
import gunhazard_tables as T
from gunhazard_tables import ROM, at

WORD = lambda a: at(0x290000 + a)
LOT = 0xEC97
JUMP = {0xEF54: 4, 0xEF4D: 4, 0xF089: 4, 0xF10F: 4, 0xEF6C: 4, 0xECC8: 10}   # 自分で次の番地を決める為の長さ
END = {0xF6EF, 0xF6FF, 0xEBF7}   # 居なくなる 2 つと、止まったまま
GO, SCRIPT = {0x75FF, 0x760F, 0x7624}, {0x7654}
ACT = {0xF712: '動いてよい', 0xF421: '相手の前へ、揺れながら寄る', 0xEDFA: '相手と反対の側を向く', 0xEEEC: '狙いの相手と同じ高さへ', 0xF099: '水の中なら行く', 0xF2E0: '目標へ動く（幅 8）', 0xF294: '目標へ動く、幅', 0xF0A3: '自機の横が、この間なら行く', 0xF0BD: '自機の画面の縦が、この間なら行く', 0xEE11: '相手の側を向く', 0xF1AF: '相手の左右、近い方から px の所へ・許す幅', 0xF548: '止まる印を下ろす', 0xF550: '止まる印を立てる', 0xF500: '左を向く', 0xF508: '右を向く', 0xF933: '会話', 0xEDC7: '会話が終わるまで待つ', 0xF1DE: '自機が横 8〜72・縦 40 px の内へ来るまで待つ', 0xF75B: '止まる', 0xF74E: '今の所を覚えて止まる', 0xEDA6: '待つ f', 0xF65E: '跳ぶ', 0xEE72: '目標の横', 0xEE7A: '目標の横＝乱数', 0xEE67: '目標の横＝今の横から', 0xF176: '相手との間合い・許す幅', 0xF85E: '撃ち続けるのをやめる', 0xF856: '武器の間で撃ち続ける', 0xED43: '横の速さ＝表の 0', 0xED6E: '横の速さ＝表の 2',
       0xF10F: '下の床へ降りられたら', 0xF67B: '下の床へ降りる', 0xEFC2: '相手がこの状態なら行く（4 盾を構える・FFFF 降りた人）', 0xF009: '自機がこの釦を押していれば行く', 0xF01B: '相手が自分を向いていれば行く', 0xEE38: '今の高さを覚える', 0xEF6C: '高さが同じなら', 0xF4CE: '旗を立てる（10 は速い動き）', 0xF4C6: '旗を下ろす', 0xF540: '速い動き', 0xF538: '並の動き', 0xF2D2: '目標へ動く（幅 8）', 0xF2AD: '目標へ動く（幅 4）',
       0xF3D3: '目標へ動く、期限 f', 0xF84E: '撃つ', 0xF831: '撃つ：間の札と長さ f', 0xF14B: 'この状態になるまで待つ', 0xF159: 'この状態を抜けるまで待つ', 0xEE86: '浮く高さ（床から 4n−768 px。飛ぶ間は画面の上から）', 0xF171: '自機との間合い・許す幅', 0xEEFB: '今の高さを保つ', 0xEED4: '自機の高さから px に合わせる', 0xF560: '向きを固める', 0xF558: '向きを固めるのをやめる', 0xF746: 'ダッシュの姿勢へ', 0xF866: '性質＋4000', 0xF86E: '性質＋100', 0xF876: '性質−100', 0xF568: '性質−80', 0xF570: '性質＋80',
       0xF915: '係を替える', 0xEF2C: '耐久を伏せる', 0xEF39: '耐久を満たす', 0xEF96: '欄の旗が無ければ', 0xEE97: '高さをくじで', 0xFD13: '相手の反対の端で、斜めに撃てる高さへ', 0xF975: '会話（会話の間も動く）', 0xF167: '落ち始めるまで待つ', 0xF81B: '構えを解く', 0xF43A: '相手へ揺れながら寄る', 0xF089: '強さの段が足りなければ脚本', 0xEF54: '脚本', 0xEF4D: '行く', 0xEDF0: '向きを裏返す', 0xF6EF: '消える', 0xF6FF: '消える（置き場へ戻る）', 0xEBF7: 'そのまま', 0xEC97: 'くじ', 0xED09: '相手の側へ、横・縦の速さ', 0xECC8: '相手の側へ、乱数の速さ'}
COND = {0x78A7: '相手を向く', 0x7B32: '水の中', 0x7B48: '水の外か、相手が水の上（水の中では泳ぐ）', 0x78A0: '自機を向く', 0x75FC: '（ここまで）', 0x76E0: '面の段取りが引かせる', 0x77B2: '壁に当たった（床で）', 0x77C8: '壁に当たった（宙や水の中でも）', 0x7BAE: '置き場から離れすぎた px', 0x76F0: '画面の外 px', 0x79E7: '速さの向きを向く', 0x79FE: '動く向きを向く', 0x77E1: '相手との間が狭い px', 0x7660: '耐久が 1/4 を切った', 0x7683: '耐久が半分を切った', 0x788F: '自機を向く（向きを固めていなければ）',
        0x778A: '拍（256 f おき）で、旗 4000', 0x77A3: '旗 4000', 0x7654: '脚本', 0x760F: '割りこみ', 0x7624: '割りこみ', 0x75FF: '行く'}


def size(op):
    if op in JUMP: return JUMP[op]
    if not 0xE000 <= op < 0xFE00: return None
    seen, _ = G.flow(1, op); L = [0xEBF2 - int(m[1], 16) for m in (re.match(r'(?:JMP|BRA|B..) \$(EB[EF].)', q['text']) for q in seen.values()) if m and 0xEBEA <= int(m[1], 16) <= 0xEBF2]
    return max(L) if L and max(L) >= 2 else None


def lot(p):
    out, last = [], 256
    while True:
        p += 3; t = ROM[0x70000 + p]; out.append((last - t, at(0x70001 + p))); last = t
        if not t: return out


def script(s):
    """(初めの態, 条件 [(命令, 引数)], 態 {番地: [(命令, 引数)]}, 移る先の脚本)"""
    conds, p = [], s + 2
    while WORD(p):
        op = WORD(p); n = at(0x40000 + op); conds.append((op, [WORD(p + i) for i in range(2, n, 2)])); p += n
    todo, states = [WORD(s)] + [a[0] for o, a in conds if o in GO], {}
    more = [a[0] for o, a in conds if o in SCRIPT]
    while todo:
        q = p = todo.pop()
        if p in states: continue
        L = states[q] = []
        while WORD(p):
            op = WORD(p)
            if op == LOT: a = lot(WORD(p + 2)); todo += [g for _, g in a]; L.append((op, a)); break
            if op in END: L.append((op, [])); break
            n = size(op)
            if n is None: L.append((op, None)); break
            a = [WORD(p + i) for i in range(2, n, 2)]; L.append((op, a)); p += n
            if op in (0xF10F, 0xEF6C, 0xEF4D): todo.append(a[0])
            if op in (0xF052, 0xEFC2, 0xF009): todo.append(a[1])
            if op in (0xF01B, 0xF099): todo.append(a[0])
            if op in (0xF0A3, 0xF0BD, 0xEF96, 0xF0EC): todo.append(a[2])
            if op in (0xEF54, 0xF089): more.append(a[0])
            if op in (0xEF54, 0xEF4D): break
    return WORD(s), conds, states, more


def show(s, done):
    if s in done or s < 0x8000: return
    done.add(s); first, conds, states, more = script(s); hx = lambda a: ' '.join('%X' % v for v in a)
    print(f'脚本 {s:04X}：初めは {first:04X}\n  条件：' + '；'.join(f"{COND.get(o, '%04X' % o)} {hx(a)}".strip() for o, a in conds))
    for q, L in sorted(states.items()): print(f'  {q:04X}：' + '／'.join('くじ ' + ' '.join(f'{t}→{g:04X}' for t, g in a) if o == LOT else f"{ACT.get(o, '%04X' % o)} {'（読めない）' if a is None else hx(a)}".strip() for o, a in L))
    for m in more: show(m, done)


# ゲームに渡す命令の名前（src/brain.js が動かす）。ここに無い命令は [skip, 番地] になる
WORDS = {0xEE43: 'goalHere', 0xEE67: 'goalBy', 0x78E5: 'faceMate', 0xF0EC: 'ifMark', 0xF510: 'bump', 0xF5C9: 'hail', 0xF5B4: 'clear', 0xEEA9: 'levelDice', 0xEEBF: 'levelMate', 0xF519: 'advance', 0xF578: 'await', 0xF712: 'move', 0xF75B: 'stop', 0xF74E: 'stop', 0xEDA6: 'wait', 0xF65E: 'jump', 0xEE72: 'goal', 0xEE7A: 'goalAny', 0xF176: 'range', 0xF85E: 'cease', 0xF856: 'auto', 0xF10F: 'downElse', 0xF67B: 'down', 0xEE38: 'markY', 0xEF6C: 'ifSameY', 0xF4CE: 'flag', 0xF4C6: 'unflag', 0xF540: 'fast', 0xF538: 'slow',
         0xF2D2: 'reach', 0xF2AD: 'reach', 0xF2F7: 'reach', 0xF3D3: 'reachIn', 0xF84E: 'fire', 0xF831: 'burst', 0xF14B: 'until', 0xF159: 'while', 0xF746: 'dash', 0xF866: 'fire2', 0xF86E: 'auto2', 0xF876: 'cease2', 0xF4DE: 'set', 0xF4D6: 'unset', 0xEE86: 'level', 0xF372: 'reach', 0xF2E0: 'reach', 0xF294: 'reach', 0xF0A3: 'ifMine', 0xF0BD: 'ifMineY', 0xEE11: 'toward', 0xF1AF: 'beside', 0xF9E5: 'sound', 0xF548: 'free', 0xF550: 'still', 0xF560: 'lock', 0xF558: 'unlock', 0xF500: 'turnL', 0xF4EE: 'mask', 0xF4E6: 'unmask', 0xF508: 'turnR', 0xF933: 'say', 0xEDC7: 'hush', 0xF167: 'falling', 0xF43A: 'sway', 0xF421: 'swayFront', 0xEDFA: 'away', 0xF089: 'rank', 0xEF54: 'script', 0xEF4D: 'goto', 0xEDF0: 'flip', 0xEDEC: 'flip', 0xF6EF: 'gone', 0xF6C2: 'die', 0xEEE4: 'levelHero', 0xEEEC: 'levelFoe', 0xF6FF: 'left',
         0xEBF7: 'stay', 0xEFC2: 'ifState', 0xF009: 'ifFire', 0xF01B: 'ifFaced', 0xF570: 'burn', 0xF568: 'coast', 0xF5D3: 'put', 0xF8F0: 'fly', 0xEF2C: 'shut', 0xEF39: 'bare', 0xEF96: 'ifClear', 0xEE97: 'levelAny', 0xFD13: 'snipe', 0xF975: 'say', 0xF8DC: 'coast', 0xED8C: 'dirX', 0xEC97: 'lot', 0xED09: 'leap', 0xECC8: 'leap', 0xF998: 'drop', 0xF9C4: 'volley', 0xF052: 'crowd', 0xF915: 'task', 0xF889: 'brace', 0xF171: 'besideHero', 0xEEFB: 'levelHere', 0xEED4: 'levelBy', 0x7E54: 'scout', 0xF315: 'reachAt', 0xED35: 'lift', 0xEE28: 'dirX', 0xEE30: 'dirX', 0xF1DE: 'near', 0xF7F8: 'crouch', 0xF81B: 'rise', 0xEDB7: 'wait', 0xF7ED: 'about', 0xFA0E: 'awayNear', 0xFA06: 'awayRight', 0xED6E: 'dirX', 0xED43: 'dirX',
         0x7757: 'phase', 0x7B32: 'wet', 0x7B48: 'dry', 0x7B89: 'wetFast', 0x7745: 'leftOff', 0xF099: 'ifWet', 0x77FF: 'drift', 0x7984: 'behind', 0x7990: 'behindFoot', 0x7BE3: 'bared', 0x777A: 'stateIs', 0x76A5: 'foot', 0x77C8: 'block', 0x77CC: 'high', 0x7AAB: 'low', 0x7A10: 'hover', 0x78A7: 'face', 0x78A0: 'faceHero', 0x75FC: 'end', 0x76E0: 'ordered', 0x77B2: 'wall', 0x7BAE: 'strayed', 0x76F0: 'offscreen', 0x79E7: 'faceGo', 0x79FE: 'faceGo', 0x77E1: 'closer', 0x7660: 'weak', 0x7683: 'half', 0x7F1B: 'rage', 0x788F: 'faceHero', 0x7979: 'hero', 0x778A: 'hurtBeat', 0x77A3: 'hurt', 0x7654: 'script', 0x760F: 'call', 0x7624: 'call', 0x75FF: 'goto', 0x7B24: 'spent'}
MADE = {'9-8': (115, 0), '7-11': (92, 0), '8-6': (101, 0), '4-6': (48, 0), '9-9': (116, 0), '11-1': (122, 0), '11-2': (123, 0), '11-3': (124, 0), '11-4': (125, 0), '11-4b': (126, 0), '11-4c': (127, 0), '11-4d': (126, 1), '11-4e': (128, 1), '1-1': (0, 0), '1-2': (1, 0), '1-3': (2, 0), '1-5b': (5, 0), '1-5c': (6, 0), '2-1': (12, 0), '2-2': (13, 0), '2-3a': (14, 0), '2-3b': (15, 0), '2-4': (16, 0), '2-5a': (17, 0), '2-5b': (18, 0), '2-5c': (19, 0), '2-6a': (20, 0), '2-6b': (21, 0), '2-7': (22, 0), '2-8': (23, 0), '3-1': (26, 0), '3-2': (27, 0), '3-3': (28, 0), '3-5': (30, 0), '3-6': (31, 0), '3-7': (32, 0), '4-2': (38, 0), '4-3b': (40, 0), '4-3c': (42, 0), '4-3f': (42, 0), '4-3e': (39, 3), '4-4': (44, 0), '4-5a': (45, 0), '4-5b': (46, 0), '4-8': (50, 0), '5-6': (60, 0), '5-7': (61, 0), '5-8': (62, 0), '5-9': (63, 0), '5-4': (56, 0), '5-5a': (59, 0), '5-5b': (58, 0), '6-1': (65, 0), '6-2': (66, 0), '6-3a': (67, 0), '6-3b': (68, 0), '6-3c': (69, 0), '6-4': (70, 0), '6-5': (71, 0), '6-6': (73, 1), '6-7': (74, 0), '7-1': (80, 0, 1), '7-2': (81, 0), '7-3': (82, 0), '7-4': (83, 0), '7-5': (84, 0), '7-6': (85, 0), '7-7': (86, 1), '7-8': (87, 0), '7-9a': (88, 0), '7-9b': (89, 0), '7-9c': (90, 0), '7-12': (93, 0), '8-1': (94, 0), '8-2': (97, 0), '8-3': (98, 0), '8-4': (99, 0), '8-1b': (94, 2), '8-1c': (95, 0), '8-1e': (95, 1), '9-1': (102, 0), '9-2': (103, 0), '9-3': (104, 0), '9-4': (105, 0), '9-4b': (106, 0), '9-4c': (107, 0), '9-4d': (108, 0), '9-5': (110, 0), '9-6': (111, 0), '9-6b': (112, 0), '9-6c': (113, 0), '10-1': (117, 0), '10-2': (118, 0), '10-3a': (119, 0), '10-3b': (120, 0)}   # 面の番号と場面。3 つ目：場面が進むと、横の範囲で湧く敵が足される面の、その場面
STILL = {'1-4': 3, '1-5a': 4, '4-3a': 39, '4-3d': 43, '4-5c': 47, '7-9d': 91, '8-1d': 96, '8-5': 100, '9-4e': 109, '9-6d': 114, '9-6e': 115, '10-3c': 121}   # 湧く敵も置き場の表も使わない面の番号。強さの段だけを入れる
CREW = 8   # 降りて逃げる兵の色の組（$1CBE）。この組を使わない面では、機体から兵が降りない（$C4:1D43）
EJECT = 0xE44E   # 倒れた時の効果の並び（$C2:8000 から）のうち、乗っていた兵が降りて逃げる物（係 $C4:1D3B）
CAST = {0xB26A: [0xF2EA, 0xF32A], 0xAE92: [0xB00E], 0xAFCE: [0xCF9C, 0xCFE4], 0xB2E8: [0xCFBC, 0xD024], 0xB482: [0xF100, 0xF242, 0xF16E, 0xF27A, 0xF1E4, 0xF2B2], 0xBF97: [0xDF36], 0xBF5E: [0xF536], 0xBCFE: [0x9C62, 0x9D22], 0xAF8A: [0x97A8], 0xBB33: [0x812E, 0xA49E, 0xC31E, 0xBFB0, 0xBFFE, 0xC492, 0xC4BE], 0xBD73: [0xBD1E], 0xC202: [0xDD2A, 0xDDA2, 0xA0E6, 0xBC44, 0xB73A, 0xC03C, 0xC090, 0xC220, 0xC250, 0xC662, 0x93A8, 0x93C0, 0x9680, 0xCB14, 0xCB46, 0xCC5E, 0xECAE, 0xDDDC, 0xECE0, 0xED18, 0xED4C, 0xED6E], 0xDF36: [0xC4D0, 0xC506, 0xC638], 0xC009: [0xC58C], 0xC04F: [0xA808], 0xDC3E: [0xBCE6, 0xC19A, 0xC1E0, 0x93D8, 0x97CE, 0x9838], 0xC248: [0x98B2, 0x98D4, 0xF362], 0xBAE7: [0xEF96], 0xB4CE: [0xEE0A, 0xEE34], 0xB2AA: [0x908A], 0xB056: [0xDBD4], 0xB712: [0x899C], 0xC28E: [0xAAD4], 0xC2D4: [0xABA2], 0xBE7F: [0xA920], 0xBDBF: [0xAC6C], 0xC088: [0xA87E, 0xA8A8], 0xBBFD: [0x913A, 0x9174, 0x919E, 0x91EC, 0x9636, 0x9AA4, 0x9AF2], 0xBC85: [0x94F2], 0xB74A: [0xA550, 0xA5A6, 0x9740, 0x976C, 0x9FEC, 0x9F4A, 0x9F0C], 0xB796: [0x9FBE, 0x9F94], 0xB3D6: [0x9FBE, 0x9FCC], 0xC0F4: [0xA042], 0xD8A2: [0xA0D0], 0xC498: [0xF680], 0xC138: [0xA1E4], 0xC308: [0xA112, 0xD1BE, 0xD258, 0xF7DE], 0xE002: [0xC9EC, 0xC92A, 0xC946], 0xDCC6: [0xC978], 0xB0D0: [0x9ACC], 0xBE3B: [0xDE4E], 0xC17E: [0xA704, 0xC6C6, 0xFE12]}   # 面の表に無く、段取りが出す敵と、その行動の脚本（アーク：飛ぶ段から地上の一騎打ち 81AE へ移る。面 3-2 のヘリ。面 3-7 のツェルネンコの、一体の時と、飛ぶ上半身。面 4-2 の砲艦。面 4-4 のヴァルチャー。面 4-5 の浮く戦車）
DROP = 0xF998
SOUND, MUTE = 0xF9E5, (0x33, 0x3B)   # 効果音の頼みと、頼んでも音の出ない番号（実）
THINK = 0xEBC3   # 脚本で動く敵の係（定義の ＋2A）


def gaps(d):
    """武器の間 f [主, 副]：定義の ＋2C の係ごとに、値の置き場が違う（C4:736B〜73E0）。撃つたびに 6 f 前後が足される（C4:73E1）"""
    how, v = at(0x20000 + d + 0x2C), at(0x20000 + d + 0x38); rec = lambda k: ROM[0x70000 + v + k]
    return {0x736B: lambda: [rec(10), 0], 0x7399: lambda: [v & 255, 0], 0x73A2: lambda: [0, rec(11)], 0x73B0: lambda: [0, v >> 8], 0x73B9: lambda: [rec(10), rec(11)], 0x73D0: lambda: [v & 255, v >> 8], 0x7447: lambda: [58, 0]}.get(how, lambda: [0, 0])()



def aims(d):
    """撃てる角度：武器の記録（定義の ＋38。バンク C7）の頭の語が、バンク C2 の [砲の向きの下限, 上限 + 1]・[境, 角] × n（境 $C0 まで。角は 1 周 256、0 が真上、$40 が水平）を指す。
    ＋4 の語は、同じ順の、弾の出る所 [前, 下] px（砲の付け根から）。返す [下限, 上限, [境, 水平から上への角, 前, 上] …]。記録を使わない敵は None"""
    if at(0x20000 + d + 0x2C) not in (0x736B, 0x73B9): return None
    rec = 0x70000 + at(0x20000 + d + 0x38); a, m = 0x20000 + at(rec), 0x20000 + at(rec + 4); s = lambda a: (at(a) ^ 0x8000) - 0x8000; out = [ROM[a], ROM[a + 1] - 1]
    while len(out) < 3 or out[-1][0] < 0xC0: a += 2; out.append([ROM[a], 0x40 - ROM[a + 1], s(m), -s(m + 2)]); m += 4
    return out


def boxes(d):
    """当たる箱（定義の ＋18）：[左, 幅, 上の端, 高さ, 札] が 9 バイトずつ。頭の 1 バイトが奇数なら、残りの 7 bit が箱の数。物の位置から。右向きの値で、左を向くと左右が逆（C1:01E4〜0546）。札 3 の箱は弾を止め、傷を通さない（C1:DE1D）。その時だけ 5 つ目に 1"""
    b = 0x20000 + at(0x20000 + d + 0x18); n = ROM[b] >> 1 if ROM[b] & 1 else 1; s = lambda a: (at(a) ^ 0x8000) - 0x8000
    return [[s(b + 9 * i + 1), at(b + 9 * i + 3), s(b + 9 * i + 5), at(b + 9 * i + 7), *([1] if ROM[b + 9 * i + 9] == 3 else [])] for i in range(n)]


END = {0xD206: 'ghkill', 0xD20B: 'ghkill', 0xD26A: 'ghpops'}   # 倒れた時の係（定義の ＋1C）→ 爆発の組の名前（src/sim.js の BLASTS）。ほかの係は、面の側で決める


# 撃つ部品の係：体の絵の並びの「腕」の印（gunhazard_arms.py の parts）が指す番地。面を動かして、見えた絵から集めた
MOUNT = {'B056': (0x6E92, 0x6E9B), 'B090': (0x6EA1, 0x6EAF), 'B10A': (0x6EC4,), 'B17E': (0x6ED3,), 'B40E': (0x6F72, 0x6F78), 'B506': (0x707A,), 'B796': (0x70F5, 0x70FB), 'B7D0': (0x7101, 0x7107), 'C17E': (0x7D12,), 'BD44': (0x6E92, 0x6E9B),
         'C04F': (0x7BB7,), 'DC3E': (0x9E62, 0x9E73), 'DF36': (0x9EE3,), 'DF7A': (0x9EE8,)}
#  撃ってよい時を決める係（部品の記録の ＋4。C1:D433）→ [どちらの銃（0 主・1 副）, 決まり]。flat：銃の高さが相手に掛かる（差 0x18 px 未満）、front：相手が向いている側にいる、above：相手が砲の口より上で、向いている側にいる、line：砲の前 4〜200 px・上下 8 px の箱（C2:FCBE）に相手の体が掛かる。ほかの係は、画面の中にいれば撃つ
WHEN = {0xD670: (0, 'flat'), 0xD683: (1, 'front'), 0xD6BB: (1, 'front'), 0xD719: (1, 'above'), 0xD7AB: (0, 'line'), 0xE543: (1, 'few')}


def when(d):
    """撃ってよい時の決まり [主, 副]。部品の係は LDX #記録／JMP D433 で終わる（途中の BRA・BRL は追い、分かれ道は飛んだ先を読む）"""
    out = ['', '']
    for k in MOUNT.get('%04X' % d, ()):
        pc, rec, m, x = k + 1, None, False, False
        for _ in range(40):
            q = G.D.dis1(ROM, 0xC1, pc, m, x); m, x = q['m8'], q['x8']
            if q['mn'] == 'LDX' and q['mode'].startswith('imm'): rec = q['v']
            if q['mn'] in ('JMP', 'RTS'): break
            pc = int(q['text'].split('$')[1], 16) if q['mn'] in ('BRA', 'BRL', 'BEQ', 'BNE') else pc + q['n']
        if q['text'].startswith('JMP $D433') and rec and at(0x70000 + rec + 4) in WHEN: i, name = WHEN[at(0x70000 + rec + 4)]; out[i] = name
    return out


def fx(p):
    """効果の並び（$C4:1882。0 で終わる）"""
    L, p = [], 0x20000 + (p | 0x8000)
    while at(p) and len(L) < 16: L.append(at(p)); p += 2
    return L


def body(d):
    """速さの表は、坂の番号ごと（0 宙・1 平地・2〜6 坂）の限り 1/256 px／f。7 つずつ、並の動きと速い動き"""
    t = at(0x20000 + d + 0x32); sp = [at(0x20000 + t + 2 * i) for i in range(14)]
    return {'walk': sp[:7], 'dash': sp[7:], 'acc': at(0x20000 + d + 0x30), 'up': (0x10000 - at(0x20000 + d + 0x34)) & 0xFFFF, 'gap': gaps(d), **({'aim': aims(d), 'turn': at(0x70000 + at(0x20000 + d + 0x38) + 6) / 256} if aims(d) else {}), 'hp': T.hp(d), 'xp': at(0x20000 + d + 0x0C), 'end': END.get(at(0x20000 + d + 0x1C), ''), **({'crew': 1} if at(0x20000 + d + 0x1C) in END and EJECT in fx(at(0x10000 + at(0x20000 + d + 0x1C) + 1)) else {}),
            'tall': at(0x20000 + at(0x20000 + d + 0x0A) + 2), **({'when': when(d)} if any(when(d)) else {}), 'tread': ROM[0x20000 + d + 0x26], 'slam': int(not at(0x20000 + d + 4) & 0x307), 'jolt': at(0x20000 + d + 4) >> 3 & 1, 'box': boxes(d)}


OWN = [6, 8, 9, 31, 33]   # 段（0〜4）でなく、その敵だけの色の組（TIERS からの組の番号）：面 8-6 の殴る機体の 2 番機・隊長機、水中の守備隊、面 7-4 の兵士の戦車、面 9-6 の管理官の戦車
TIERS = 0x26A44   # 強さの段の色（$C2:6A42。1 組 16 色で、先頭は透明）。$C1:2E95〜・303C が、組の段と面の段を足した番号（4 まで）で選ぶ


def livery():
    """機体の敵の色。tiers：組の番号（段 0〜4 と OWN）→ 色の並び（BGR555）、base：絵 → その絵がどの組の色で描いてあるか（色の 7 割と 7 種類以上が並びと合う絵か、小さくて、5 種類以上の色が全部合う絵だけ）"""
    import glob
    from collections import Counter
    from PIL import Image
    tiers = {t: [ROM[a] | ROM[a + 1] << 8 for a in range(TIERS + 32 * t, TIERS + 32 * t + 30, 2)] for t in [*range(5), *OWN]}; base = {}
    for f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original', 'sprites', 'gunhazard', 'gh*.png'))):
        n = os.path.basename(f)[:-4]
        if n.startswith('gh_') or n.startswith('ghruin'): continue
        c = Counter(r >> 3 | g >> 3 << 5 | b >> 3 << 10 for r, g, b, a in Image.open(f).convert('RGBA').getdata() if a); total = sum(c.values()) or 1
        fit = [(sum(c[v] for v in q) / total, len(c.keys() & set(q))) for q in tiers.values()]; fit = dict(zip(tiers, fit)); t = max(tiers, key=lambda i: fit[i])
        if fit[t][0] >= 0.7 and fit[t][1] >= 7 or fit[t][0] == 1 and fit[t][1] >= 5: base[n] = t
    return {'tiers': tiers, 'base': base}


HAND = 0xD4C2   # 作業員：頭脳の係は違うが、湧く時は敵と同じ脚本で動く（面 8-1 の工場）


TURRETS = (0xB894, 0xB8D9, 0xB939, 0xB966, 0xB993, 0xB9B3, 0xB9E0)   # 回る砲台の定義


def dial(v):
    """回る砲台の決まり：置き場の値の指す $C2 の表。[向く範囲の始め, 終わり（1 周 256。0 が真上、時計回り。同じなら全部の向き）, …, ＋6 の語：1 f に回る角（1/256 目盛り）, …, ＋10：撃つ間 b → 2b + 2 f]。返す [範囲のまん中, 左右の幅, 回る角, 間]"""
    a = 0x20000 + v; lo, hi = ROM[a], ROM[a + 1]; wide = (hi - lo) % 256 or 256; return [(lo + wide / 2) % 256, wide / 2, at(a + 6) / 256, 2 * ROM[a + 10] + 2]



def turrets(b, spots): return [[x, y, *dial(q['par'])] for z, p in (T.zones(b) if b and spots else []) for x, y, k, v in T.spots(spots) if k < 0x38 for q in [T.kind(p, k)] if q['foe'] in TURRETS]


def data():
    from gunhazard_cast import table as cast
    from gunhazard_arms import seats
    foes, scripts, waves, posts, boxes_, traps, guns, crews = {}, {}, {}, {}, {}, {}, {}, []

    def add(s):
        k = '%04X' % s
        if s < 0x8000 or k in scripts: return
        first, conds, states, more = script(s); put = lambda o, a: drop(a[0]) if o == DROP else ['skip', '%04X' % o] if o == SOUND and a[0] & 255 in MUTE else [WORDS[o], *(a or [])] if o in WORDS else ['skip', '%04X' % o]
        scripts[k] = ['%04X' % first, [put(o, a) for o, a in conds], {'%04X' % q: [put(o, a) for o, a in L] for q, L in states.items()}]
        for m in more: add(m)

    def drop(p):   # 敵が敵を放す命令（C4:38A7）。放す物の表は $C7：[定義, 性質, 札, 横, 縦, 脚本]
        d, par = at(0x70000 + p), at(0x7000A + p); foe(d, par); return [WORDS[DROP], '%04X' % d, '%04X' % par]

    def rank(p, level, q): i = q['attr'] & 7; return min(i, 4) if q['attr'] & 0x40 else 0 if i > 2 else T.slots(p, level)[i] or 0   # 強さの段：色の組ごと。性質に 0x40 が立つ敵は、下 3 bit が段そのもの（測：97 面の保存した状態で、耐久の倍率と全部合う）

    def foe(d, par, cast=False):   # cast：頭脳の係を持たない定義でも、同じ脚本で動く物（味方の機体や通りかかる艇）
        if not cast and at(0x20000 + d + 0x2A) != THINK: return False
        foes['%04X' % d] = body(d); add(par); return True
    for name, (n, scene, *more) in MADE.items():
        a, b, spots, level = T.row(n, scene); zones = [z for k in more for z in T.zones(T.row(n, k)[0])] + (T.zones(a) if a else [])   # 範囲の狭い方を先に見る
        if any(CREW in T.groups(p) for x in (a, b) if x for p in [at(0x70000 + x + 3), *(p for _, p in T.zones(x))] if p): crews.append(name)
        waves[name] = [level, [[*z, *T.waves(p)[:2], [['%04X' % q['foe'], q['attr'] >> 11 & 3, '%04X' % q['par'], q['weight'], rank(p, level, q)] for q in T.waves(p)[2] if foe(q['foe'], q['par'], q['foe'] == HAND)]] for z, p in zones], T.quota(a) if a else 0]
        posts[name] = [[x, y, '%04X' % q['foe'], '%04X' % q['par'], rank(p, level, q)] for z, p in (T.zones(b) if b and spots else []) for x, y, k, v in T.spots(spots) if k < 0x38 for q in [T.kind(p, k)] if foe(q['foe'], q['par'])]
        traps[name] = [[x, y, '%04X' % q['foe'], k if q['foe'] == 0xBA7D else 5 if q['attr'] & 0x8000 else 6, v if q['foe'] != 0xBA7D else q['par'], rank(p, level, q)] for z, p in (T.zones(b) if b and spots else []) for x, y, k, v in T.spots(spots) if k < 0x38 for q in [T.kind(p, k)] if q['foe'] in (0xBA7D, 0xB85A)]   # しかけた物：[横, 縦, 定義, 付いた面（3 床・4 天井・5 左の壁・6 右の壁）, 値, 強さの段]
        guns[name] = turrets(b, spots)
        boxes_[name] = [[x, y, k - 0x38, v & 0x7F] for z, p in (T.zones(b) if b and spots else []) for x, y, k, v in T.spots(spots) if 0x38 <= k < 0x40]
        for t in (posts, boxes_, guns): t[name] = [q for i, q in enumerate(t[name]) if q not in t[name][:i]]   # 範囲が 2 つある面でも、同じ物は 1 度だけ
    for name, n in STILL.items(): _, b, spots, level = T.row(n, 0 if n != 3 else 1); waves[name] = [level, [], 0]; guns[name] = [list(q) for q in dict.fromkeys(map(tuple, turrets(b, spots)))]
    for d, L in CAST.items():
        for q in L: foe(d, q, True)
    for k in scripts:   # 番地の引数は、行き先と同じ書き方にそろえる
        for L in (scripts[k][1], *scripts[k][2].values()):
            for c in L:
                if c[0] in ('script', 'goto', 'call', 'rank', 'downElse', 'ifSameY'): c[1] = '%04X' % c[1]
                elif c[0] == 'task': c[1:] = ['%04X' % v for v in c[1:]]
                elif c[0] == 'crowd': c[2] = '%04X' % c[2]
                elif c[0] == 'ifClear': c[3] = '%04X' % c[3]
                elif c[0] in ('ifState', 'ifFire'): c[2] = '%04X' % c[2]
                elif c[0] in ('ifFaced', 'ifWet'): c[1] = '%04X' % c[1]
                elif c[0] in ('bump', 'hail', 'clear', 'faceMate'): c[1] = '%04X' % c[1]
                elif c[0] == 'ifMark': c[1], c[3] = '%04X' % c[1], '%04X' % c[3]
                elif c[0] in ('ifMine', 'ifMineY'): c[3] = '%04X' % c[3]
                elif c[0] == 'lot': c[1:] = [[t, '%04X' % g] for t, g in c[1:]]
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original', 'gunhazardbrain.js'); line = lambda o: '{\n' + ',\n'.join(f'    {json.dumps(k)}: {json.dumps(v)}' for k, v in o.items()) + ' }'
    with open(out, 'w') as f:
        f.write('// ガンハザードの敵の湧き方・置き場・行動の脚本・速さの表（ROM の表。romtools/gunhazard_brain.py data が書く。手で直さない）。動かすのは src/brain.js。\n'
                '//  foes：敵の定義の番地ごとに、速さの限り walk・dash（1/256 px／f。[宙, 平地, 坂…]）、加速 acc（1/65536 px／f²）、跳ぶ速さ up（1/256 px／f）、武器の間 gap [主, 副] f、撃てる角度 aim [砲の向きの下限, 上限, [境, 水平から上への角, 弾の出る所の前, 上] …]（1 周 256。境と下限・上限は真上が 0）と、砲の回る速さ turn（1 f に 1/256 周の何倍か）、耐久 hp、倒した時の点 xp、倒れた時の爆発の組 end、\n'
                '//   when：撃ってよい時の決まり [主, 副]（flat・front・above・line。WHEN）、地形に当たる縦の長さ tall px、歩く絵 1 枚で進む tread px、ダッシュの自機とぶつかるか slam（C1:A8BF）、パラライザーで止まるか jolt（C4:3442）、弾の当たる箱 box［左, 幅, 上の端, 高さ, 弾を止める板なら 1］（右を向いた時の、物の位置から px）\n'
                '//  guns：回る砲台。[横, 縦, 向く範囲のまん中（1 周 256。0 が真上、時計回り）, 左右の幅, 1 f に回る角, 撃つ間 f]（dial）\n'
                '//  seats：絵の名前 → コマごとの、砲の角で替わる腕の付け根 [前, 上] px（体の中心から。無いコマは null。romtools/gunhazard_arms.py の seat）\n'
                '//  cast：人の姿（romtools/gunhazard_cast.py）。walk 歩く絵のコマの並び、pace 絵 1 枚で進む px、idle・act 足を止めている間の並び [コマ, f]…、hurl 撃たれて飛ぶ、down 倒れている\n'
                '//  livery：機体の敵の色。tiers 組の番号（0〜4 は強さの段）→ 色の並び（BGR555）、base 絵 → その絵の段\n'
                '//  scripts：[初めの態, 条件, 態]。命令は [名前, 引数…]。waves：面ごとに [強さ, 範囲, 倒す点の合計]。範囲は [[左, 右, 上, 下（画面の左上がこの中の時）, 同時に居る数, 間, [[定義, 出る側（0 左・1 右・2 上・3 下）, 脚本, 重み, 強さの段]…]]…]。posts：[横, 縦, 定義, 脚本, 強さの段]。boxes：箱と中身 [横, 縦, 何（0 修理キット・1 品・2 特殊武器の弾・3 武器・4 部品・5 特殊武器・6 お金。C0:6BB9）, 番号か量]。traps：しかけた物 [横, 縦, 定義, 付いた面（3 床・4 天井・5 左の壁・6 右の壁）, 値, 強さの段]。crews：倒した機体（foes の crew）から兵が降りる面\n'
                f"const GHBRAIN = {{\n  foes: {line(foes)},\n  scripts: {line(scripts)},\n  waves: {line(waves)},\n  posts: {line(posts)},\n  boxes: {line(boxes_)},\n  traps: {line(traps)},\n  guns: {line(guns)},\n  seats: {line(seats())},\n  crews: {json.dumps(crews)},\n  livery: {line(livery())},\n  cast: {line(cast())} }};\nif (typeof module !== 'undefined') module.exports = {{ GHBRAIN }};\n")
    print(len(foes), len(scripts), os.path.getsize(out))


if __name__ == '__main__':
    if sys.argv[1:] == ['data']: data(); sys.exit()
    done = set()
    for a in sys.argv[1:]: show(int(a, 16), done)
