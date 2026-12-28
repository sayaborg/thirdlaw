#!/usr/bin/env python3
"""ガンハザードの敵の頭脳（行動の脚本）を ROM から読む。
  python3 romtools/gunhazard_brain.py B120 …      … 脚本を、日本語の命令の列で出す（番号は gunhazard_tables.py の「値」）
脚本はバンク $A9。敵の欄 ＋38 が脚本、＋3A が今の命令、＋3C がその命令に入ってからの f 数。1 f に 1 命令ずつ、C1:EBC3 が動かす。
  頭の語：初めの態の番地。その後に、毎 f 上から見る条件の列（0 まで）。条件が成り立てば次の 1 語の命令を行い、成り立たなければその命令を飛ばす（C4:758C）。
  態：為（バンク $C1 の処理の番地と引数）の列。0 で、初めの態へ戻る。
  くじ（EC97）：バンク $C7 の表 [境・行き先] × n。0〜255 を引き、境が引いた数以下の最初の行へ行く。
条件の処理はバンク $C4 にあり、番地の所の語が命令の長さ。為の長さは、処理が C1:EBEA からの INY の列のどこへ飛ぶかで決まる。"""
import re
import sys

import gunhazard_dis as G
from gunhazard_tables import ROM, at

WORD = lambda a: at(0x290000 + a)
LOT = 0xEC97
JUMP = {0xEF54: 4, 0xEF4D: 4, 0xF089: 4, 0xF10F: 4, 0xEF6C: 4, 0xECC8: 10}   # 自分で次の番地を決める為の長さ
END = {0xF6EF, 0xF6FF, 0xEBF7}   # 居なくなる 2 つと、止まったまま
GO, SCRIPT = {0x75FF, 0x760F, 0x7624}, {0x7654}
ACT = {0xF712: '動いてよい', 0xF75B: '止まる', 0xEDA6: '待つ f', 0xF65E: '跳ぶ', 0xEE72: '目標の横', 0xEE7A: '目標の横＝乱数', 0xF176: '相手との間合い・許す幅', 0xF85E: '撃ち続けるのをやめる', 0xF856: '武器の間で撃ち続ける', 0xED43: '横の速さ＝表の 0', 0xED6E: '横の速さ＝表の 2',
       0xF10F: '下の床へ降りる、できなければ', 0xF67B: '下の床へ降りる', 0xEE38: '今の高さを覚える', 0xEF6C: '高さが同じなら', 0xF4CE: '旗を立てる（10 は速い動き）', 0xF4C6: '旗を下ろす', 0xF540: '速い動き', 0xF538: '並の動き', 0xF2D2: '目標へ動く（幅 8）', 0xF2AD: '目標へ動く（幅 4）',
       0xF3D3: '目標へ動く、期限 f', 0xF84E: '撃つ', 0xF831: '撃つ：間の札と長さ f', 0xF14B: 'この状態になるまで待つ', 0xF159: 'この状態を抜けるまで待つ', 0xEE86: '狙いの向き', 0xF746: 'ダッシュの姿勢へ', 0xF866: '性質＋4000', 0xF86E: '性質＋100', 0xF876: '性質−100', 0xF568: '性質−80', 0xF570: '性質＋80',
       0xF915: '係を替える', 0xF167: '落ち始めるまで待つ', 0xF81B: '構えを解く', 0xF43A: '相手へ揺れながら寄る', 0xF089: '強さの段が足りなければ脚本', 0xEF54: '脚本', 0xEF4D: '行く', 0xEDF0: '向きを裏返す', 0xF6EF: '消える', 0xF6FF: '消える（置き場へ戻る）', 0xEBF7: 'そのまま', 0xEC97: 'くじ', 0xED09: '相手の側へ、横・縦の速さ', 0xECC8: '相手の側へ、乱数の速さ'}
COND = {0x78A7: '相手を向く', 0x78A0: '自機を向く', 0x75FC: '（ここまで）', 0x76E0: '面の段取りが引かせる', 0x77B2: '壁に当たった', 0x7BAE: '置き場から離れすぎた px', 0x76F0: '画面の外 px', 0x79E7: '速さの向きを向く', 0x79FE: '動く向きを向く', 0x77E1: '相手との間が狭い px', 0x7660: '耐久が 1/4 を切った',
        0x778A: '拍（256 f おき）で、旗 4000', 0x77A3: '旗 4000', 0x7654: '脚本', 0x760F: '割りこみ', 0x7624: '割りこみ', 0x75FF: '行く'}


def size(op):
    if op in JUMP: return JUMP[op]
    if not 0xE000 <= op < 0xFB00: return None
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
            if op in (0xEF54, 0xF089): more.append(a[0])
            if op in (0xEF54, 0xEF4D): break
    return WORD(s), conds, states, more


def show(s, done):
    if s in done or s < 0x8000: return
    done.add(s); first, conds, states, more = script(s); hx = lambda a: ' '.join('%X' % v for v in a)
    print(f'脚本 {s:04X}：初めは {first:04X}\n  条件：' + '；'.join(f"{COND.get(o, '%04X' % o)} {hx(a)}".strip() for o, a in conds))
    for q, L in sorted(states.items()): print(f'  {q:04X}：' + '／'.join('くじ ' + ' '.join(f'{t}→{g:04X}' for t, g in a) if o == LOT else f"{ACT.get(o, '%04X' % o)} {'（読めない）' if a is None else hx(a)}".strip() for o, a in L))
    for m in more: show(m, done)


if __name__ == '__main__':
    done = set()
    for a in sys.argv[1:]: show(int(a, 16), done)
