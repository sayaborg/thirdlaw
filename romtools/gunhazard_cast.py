#!/usr/bin/env python3
"""ガンハザードの人の絵と、姿の並び。人の定義（バンク $C2）の ＋1E が歩く絵の並び（バンク $C4）、＋26 が絵 1 枚で進む px、＋27 が枚数、＋3A が立っている間の並び [絵, 長さ − 1]…、＋3E がもう 1 つの身ぶりの並び（＋3C の係が 9A9B の人だけ）。
並びは、行動の脚本の命令で始まり、足を止めている間くり返す。歩く絵は距離で進み（$C1:1752）、止まると最後の絵のまま。
絵は、その人が枠にいる状態の VRAM と色から、部品の並びのまま描く（gunhazard_arms.paint）。横のコマは、立つ・身ぶり・歩く・そのほか（more）の順で、同じ絵は 1 度だけ。
並びは gunhazard_brain.py data が assets/original/gunhazardbrain.js の cast に書く（番号は横のコマ）。
使い方: python3 romtools/gunhazard_cast.py [絵の名前…] → <名前>.png。後で tools/add_gunhazard_art.py
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gunhazard_brain import ROM, at

# 絵の名前 → [定義, その人の居る状態 {色の組の名前: 状態}, ほかの姿の絵 {名前: 番地}]
CAST = {
    'ghhand': [0xD4C2, {'': 'ghbri_0_48'}, {}], 'ghpres': [0xD53A, {'': 'ghcave_11'}, {}], 'ghsol': [0xD5B8, {'': 'ghbpe_in'}, {}], 'ghbren': [0xD5FC, {'': '1-6'}, {}],
    'ghvil': [0xD644, {'': 'ghosten2_end'}, {'hurl': 0xE616, 'down': 0xE61C}], 'ghkid': [0xD694, {'': 'ghvillage_15'}, {}], 'ghmihail': [0xD694, {'': 'ghcity_09'}, {}], 'ghpapa': [0xD714, {'': 'ghcity_ph36'}, {}],
    'ghrand': [0xD754, {'': 'ghsankt_2C'}, {}], 'ghfel': [0xD794, {'': 'ghbri_0_68'}, {}], 'ghanita': [0xD7DA, {'': 'gh81_8-1C_0'}, {}], 'ghkeel': [0xD81E, {'': 'ghpeace_26'}, {'hurl': 0xE8B7}],
    'ghjose': [0xD85E, {'': 'duC202_06'}, {}], 'ghjan': [0xD920, {'': 'ghcave_6-6', 'red': 'ghjang_3C'}, {'hurl': 0xE9E7, 'down': 0xEA11}], 'ghjana': [0xD968, {'': 'ghjang_0', 'red': 'ghjang_3C'}, {'hurl': 0xEA0B, 'down': 0xEA17}],
    'ghcamil': [0xD9B0, {'': 'cam2_10'}, {}], 'ghcol': [0xDA30, {'': 'arc_1F'}, {}], 'ghsuit': [0xC3CA, {'': 'gh81a_3'}, {}], 'ghruv': [0xE0AA, {'': 'gh43_4-3E'}, {}]}
N = 16   # 一辺の半分 px


def beat(p):
    """並び [絵, 長さ − 1]… （0 で終わり、次の並びの番地が付く。始めへ戻る物は 1 周だけ。くり返しは短い形にする）"""
    L, p = [], 0x40000 + p
    while at(p) > 0x8000 and len(L) < 32: L.append((at(p), ROM[p + 2] + 1)); p += 3
    if not L: return L
    n = next(n for n in range(1, len(L) + 1) if len(L) % n == 0 and L == L[:n] * (len(L) // n)); return L[:n]


def poses(name):
    """絵の番地の並び（横のコマの順）と、番号で書いた姿の表"""
    d, _, more = CAST[name]; q = 0x20000 + d; walk = [at(0x40000 + at(q + 0x1E) + 2 * i) for i in range(ROM[q + 0x27])]; idle, act = beat(at(q + 0x3A)), beat(at(q + 0x3E)) if at(q + 0x3C) == 0x9A9B else []
    L = list(dict.fromkeys([*(k for k, _ in idle), *(k for k, _ in act), *walk, *more.values()])); no = L.index
    return L, {'pace': ROM[q + 0x26], 'walk': [no(k) for k in walk], 'idle': [[no(k), f] for k, f in idle], 'act': [[no(k), f] for k, f in act], **{k: no(v) for k, v in more.items()}}


def table(): return {name: poses(name)[1] for name in CAST}


if __name__ == '__main__':
    from PIL import Image
    from gunhazard_arms import OUT, flat, paint
    from snesgfx import parse2
    for name in sys.argv[1:] or CAST:
        d, states, _ = CAST[name]; L, _ = poses(name)
        for skin, state in states.items():
            P = parse2(open('/tmp/' + state + '.st', 'rb').read()); w = P['ram'][:0x20000]; u = lambda a: w[a] | w[a + 1] << 8
            a = next(a for a in (*range(0xE80, 0x1340, 0x40), 0x180) if u(a) and u(a + 0x30) == d); O = Image.new('RGBA', (2 * N * len(L), 2 * N))
            for i, k in enumerate(L): O.paste(paint(P, u(a + 0xA), flat(k, w[a + 5], None), N).transpose(Image.FLIP_LEFT_RIGHT), (2 * N * i, 0))
            path = name + ('_' + skin if skin else ''); O.save(OUT + path + '.png', optimize=True); print(path, len(L))
