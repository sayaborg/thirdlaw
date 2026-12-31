#!/usr/bin/env python3
"""ガンハザードの、面の間の会話（地図の上・母艦・傭兵協会・基地の中）を、任務の前と後に分けて取り出す。
  python3 romtools/gunhazard_between.py         … assets/original/text/gunhazard_dialog.json の「任務:before」「任務:after」を書き直す
  python3 romtools/gunhazard_between.py C5:B3EA  … 1 つの会話を読む（どれを入れるか決める時）
読む画面は src/page.html の「通信の記録」。並べた順は原作で出る順。寄り道・行き先の案内だけの会話と、仲間の有無で替わるもう片方は入れない。
会話の中の命令〔読〕：06・09 番地へ続く（すぐ後ろは処理のプログラムか、もう片方の文）、16・17 条件と番地（成り立てばそこへ続く。条件 81・82 は 2 バイト、83 は 1 バイトの値が付く）、02 25 処理を 1 つ呼ぶ（3 バイト）、14・15 値 1 つ。
"""
import json
import os
import sys

from gunhazard_dis import ROM
from gunhazard_text import CHARS, ROOT

# 条件のうち、成り立つとする物：8B クラークが乗っている（面 2-5 の後はいつも）
HOLDS = {0x8B}
# 今の様子で替わる会話：様子の札 → 条件の番号。札は開発版の側（src/game.js の tick）と同じ名前で、連れて来た僚機か、機体を降りている foot
TAGS = {'foot': 0x97, 'emil': 0x8E, 'ruven': 0x8F, 'sakata': 0x90, 'luke': 0x91, 'axel': 0x92, 'anita': 0x93, 'clark': 0x94, 'kage': 0x95}
ALONE = 0x96   # 僚機を連れていない
# 替わる所のある会話：名前 → 番地。文の違う札の分を「名前+札」に書く
VARIED = {'1-3:away': 'C6:0821', '3-3:join': 'C6:260C', '3-7:body': 'C6:3821', '3-7:won': 'C5:493D', '4-4:boss': 'C6:4CEB', '7-1:chase': 'C6:8398', '7-1:genos': 'C6:83CE',
          '7-1:go': 'C6:84C0', '7-5:end': 'C5:8ED5', '7-11:albion': 'C6:9FE8', '8-1e:duel': 'C6:B94E', '8-1e:bishop': 'C6:BAF7', '9-2:genos': 'C6:C24C', '9-4e:room': 'C6:C5D5',
          '9-6c:genos': 'C6:C93E', '10-3a:felder': 'C6:D5DB', '10-3a:genos': 'C6:D906', '11-4:lift': 'C6:ECD5'}
# 飛ぶ面には僚機が付いて来ないので、艦に乗っている人の無線の分をいつも使う会話：名前 → (番地, 札)
ABOARD = {'8-5:wreck': ('C6:BE08', 'luke')}
VALUES = {0x81: 4, 0x82: 4, 0x83: 3}   # 値の付く条件 → 番地までのバイト数
# 任務の番号（src/game.js の MISSIONS）か、任務の途中の面の名前 → (前, 後)。値は会話の番地か、(番地, 始めの何頁まで)。続きが別の任務の後に出る会話は、そこで切る
BETWEEN = {
    '7-9d': (['C5:9A22', 'C6:54E9'], []),   # 任務の途中で、サカタを呼びに行く
    'G1': ([], ['C5:20EE']),
    'G2': (['C5:2237'], ['C5:23DC', 'C5:28CA']),
    'G3': (['C5:24FC'], []),
    'G4': (['C5:2825', 'C5:26A6'], []),
    'G5': (['C5:CD72'], ['C5:2A9C']),
    'G6': (['C5:3175'], ['C5:328E']),
    'G8': (['C5:2B93', 'C5:2C4B'], ['C5:2E7C']),
    'G10': ([], ['C5:30AB']),
    'G11': ([], ['C5:3791']),
    'G12': ([], ['C5:3403']),
    'G13': (['C5:CF68'], []),
    'G14': ([], ['C5:3D3E', 'C5:3D8E']),
    'G15': ([], ['C5:3FAC']),
    'G16': (['C6:2804', 'C6:289B', 'C6:28C1', 'C6:2A28', 'C5:4252'], ['C5:43A2']),
    'G17': ([], ['C5:45E0']),
    'G18': (['C5:482E'], ['C5:49DE', 'C6:2AD8']),
    'G19': (['C5:D0A8', 'C6:3CBB', 'C5:4F1C'], ['C5:52F6']),
    'G20': (['C5:6151', 'C6:4567', 'C5:5429', 'C5:558B'], []),
    'G21': (['C5:5A60'], ['C5:5BEF']),
    'G22': (['C5:5C5E'], ['C5:5DE2']),
    'G23': (['C5:51FF'], ['C5:5FC6']),
    'G24': (['C5:4F88', 'C5:D3AB', 'C5:62A8'], ['C5:63E4']),
    'G25': (['C5:64C4'], ['C5:658D']),
    'G26': (['C5:66DC'], ['C5:6737']),
    'G28': (['C5:6B30'], ['C5:6CDE']),
    'G29': (['C5:684D', 'C5:68CB'], ['C5:6994']),
    'G30': (['C5:D619', 'C5:6D71'], ['C5:6FC7', 'C5:701E']),
    'G31': (['C5:7302'], []),
    'G32': (['C5:7458'], ['C5:7576']),
    'G33': (['C5:765A'], ['C5:7712']),
    'G34': (['C5:77B5'], ['C5:791E']),
    'G35': (['C6:78AC'], ['C5:79D2', 'C5:7CCB']),
    'G36': (['C5:7EC6'], []),
    'G37': (['C5:D786', 'C5:7FDD'], ['C5:820F']),
    'G38': (['C5:82FF'], ['C5:83FF']),
    'G39': (['C5:853A'], [('C5:8763', 6)]),
    'G40': (['C5:8855'], ['C5:8981', 'C5:8AB3']),
    'G41': ([('C5:8C74', 8), 'C5:8D1F'], ['C5:9B34']),
    'G42': (['C5:8FAA'], ['C5:9207']),
    'G43': (['C5:931C'], ['C5:93E0']),
    'G44': (['C5:94B0'], ['C5:943C']),
    'G45': (['C5:96C1'], ['C5:9738']),
    'G46': (['C5:9BE9'], ['C5:9CD4']),
    'G47': (['C5:D825'], ['C5:9E88']),
    'G48': (['C5:9F0E', 'C5:9F6C'], ['C5:A17F']),
    'G49': (['C5:A31C'], ['C5:A44F']),
    'G50': (['C5:A5A8'], ['C5:A65B', 'C5:A6D4']),
    'G51': (['C6:A312', 'C5:A2C4', 'C5:A8D5'], ['C5:A9DF']),
    'G52': (['C5:ACBA'], []),
    'G53': (['C5:B337'], []),
    'G54': ([], ['C5:B3EA']),
    'G56': (['C5:B679'], []),
    'G58': (['C5:BD53'], ['C5:BF01']),
    'G59': (['C5:DA3A', 'C6:B1E1', 'C6:B33F'], []),
    'G61': ([], ['C6:E47D', 'C6:E6FD']),
    'G62': (['C5:C4BB'], []),
    'G63': ([], ['C5:CB04']),
}
# 話し手の名前（窓には出ないので、話し手が替わった頁の頭に付ける）→ 顔の番号の始めと終わり。顔の絵は gunhazard_faces.py が番号ごとに出す
NAMES = {'アルベルト': (0x00, 0x04), 'ブレンダ': (0x05, 0x0B), 'クラーク': (0x0C, 0x0C), 'エミル': (0x0D, 0x11), 'ルヴェン': (0x12, 0x15), 'サカタ': (0x16, 0x19), 'アクセル': (0x1A, 0x1D), 'アニタ': (0x1E, 0x21), 'リチャード': (0x22, 0x25), '大統領': (0x26, 0x28), 'ランドルフ': (0x29, 0x29), 'サファド': (0x2A, 0x2A), 'カミーラ': (0x2B, 0x2D), 'エルガー': (0x2E, 0x2F), 'レジネフ': (0x30, 0x30), 'グラント': (0x31, 0x33), '総司令': (0x34, 0x34), 'ジェノス': (0x3A, 0x3D), 'ルーク': (0x3E, 0x40), 'ヨハンセン': (0x44, 0x44), 'バルミング': (0x4A, 0x4C), 'キール': (0x4D, 0x4F), 'ホセ': (0x53, 0x54), 'ボンゴ村長': (0x80, 0x81), '市民の代表': (0x90, 0x92)}
NAMED = {i: n for n, (a, b) in NAMES.items() for i in range(a, b + 1)}


def lines(at, holds=()):
    """番地 'C5:B3EA' の会話 → [[顔の番号, 1 頁の文], …]"""
    bank, p = (int(at[:2], 16) - 0xC0) << 16, int(at[3:], 16); out, who, text, seen = [], None, '', set()
    word = lambda q: ROM[bank + q] | ROM[bank + q + 1] << 8

    def cut():
        nonlocal text
        t = '　'.join(text.split())
        if t.strip('　・'): out.append([who, t])
        elif t: out.append([who, '・・・・・・'])
        text = ''
    while ROM[bank + p]:
        c = ROM[bank + p]; a = ROM[bank + p + 1]
        if c >= 0xFC: text += CHARS.get(c << 8 | a, ''); p += 2
        elif c == 0x04 or c == 0x02 and a != 0x25: cut(); who = a; p += 2
        elif c == 0x05: cut(); who = ROM[bank + p + 2]; p += 3
        elif c == 0x02: p += 4
        elif c in (0x06, 0x09):
            p = word(p + 1)
            if p in seen: break
            seen.add(p)
        elif c in (0x16, 0x17):
            n = p + VALUES.get(a, 2); p = word(n) if a in HOLDS or a in holds else n + 2
        elif c in (0x14, 0x15): p += 2
        elif c == 0x0F: cut(); p += 1
        elif c in (0x0E, 0x18): text += ' '; p += 1
        else: text += 'アルベルト' if c == 0x13 else CHARS.get(c, ''); p += 1
    cut(); return out


def pages(at, holds=(), more={}):
    """more：その場だけの人の、顔の番号 → 名前"""
    out, last = [], None
    for w, t in lines(at, holds):
        name = NAMED.get(w) or more[w]; out.append({'who': f'{w:02x}', 'text': (name + '：' if name != last else '') + t}); last = name
    return out


if __name__ == '__main__':
    if len(sys.argv) > 1:
        for a in sys.argv[1:]:
            for w, t in lines(a): print(f'{w if w is not None else 0:02X}', t)
        sys.exit()
    path = os.path.join(ROOT, 'assets', 'original', 'text', 'gunhazard_dialog.json'); book = json.load(open(path, encoding='utf-8'))
    for m, sides in BETWEEN.items():
        for side, L in zip(('before', 'after'), sides):
            if L: book[f'{m}:{side}'] = [q for a in L for q in (pages(a) if isinstance(a, str) else pages(a[0])[:a[1]])]
    for k in [k for k in book if '+' in k]: del book[k]
    more, name = {0x60: 'エレミヤ少尉', 0x43: 'ビショップ', 0x83: 'カゲミツ', 0xB8: '隊長'}, None   # 顔の表に名前の無い人は、会話の表で付けた名前を引きつぐ。その表にも無い顔だけ、ここで付ける
    for k in VARIED:
        for q in book[k]:
            if '：' in q['text'] and '（' not in q['text']: name = q['text'].split('：')[0]
            more.setdefault(int(q['who'], 16), name)
    for k, at in VARIED.items():
        base = book[k] = pages(at, (ALONE,), more)
        for tag, c in TAGS.items():
            q = pages(at, (c,) if c != TAGS['foot'] else (c, ALONE), more)
            if q != base: book[f'{k}+{tag}'] = q
    for k, (at, tag) in ABOARD.items(): book[k] = pages(at, (TAGS[tag],))
    book.pop('G65:before', None)
    json.dump(book, open(path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
