# レイノス（MD）：通信の文を ROM から取り出して、字に直す。出力は assets/original/text/leynos_dialog.json（原作の文。外へ出さない）。
# 形（解析 04・16）：1 ページ＝話し手の番号（1 バイト）＋字の符号（1 バイト 1 字）＋ $FF。文の終わりは $FE。$80 は続く 2 バイトが引数、$81 は入力待ち。
# 字の絵：符号ごとに 2 バイト（上半分と下半分の絵の番号）の表 $168D2、絵は $8CB2 から 8 バイトずつ（1 ビット 1 点、8×8）。1 字は 8×16。
import json, os, sys
R = open(os.environ.get('LEYNOS_ROM', '/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md'), 'rb').read()
CH = {0: ' '}
for i, c in enumerate('0123456789'): CH[1 + i] = c
for i in range(26): CH[0x0B + i] = chr(65 + i); CH[0x25 + i] = chr(97 + i)
for i, c in enumerate('あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをんがぎぐげござじずぜぞだづでどばびぶべぼぱぁぇゃゅょっ'): CH[0x3F + i] = c
for i, c in enumerate('アイウエカキクコサシスタチツテトナニネノハフマムメラリルレロワンガギグゴザズジダデドバビブボパポァッャ'): CH[0x87 + i] = c
CH.update({0xBA: '！', 0xBB: '？', 0xBC: '，', 0xBD: '．', 0xBE: 'ー', 0xBF: '―', 0xC0: '・', 0xC1: '’'})
def text_at(a):
    """a から $FE まで。ページの並び [{'speaker': n, 'text': '…'}] と、終わりの番地"""
    pages = []
    while R[a] != 0xFE and len(pages) < 40:
        pre = ''
        while R[a] in (0x80, 0x81):   # ページの頭に来る制御の符号
            if R[a] == 0x80: pre += '〔80:%02X%02X〕' % (R[a + 1], R[a + 2]); a += 3
            else: pre += '〔待ち〕'; a += 1
        if R[a] == 0xFE: pages.append(dict(speaker=None, text=pre)); break
        # 話し手の番号の前の 0 は、装備を選ぶ窓を開くページの印（実：4 面目の始めの文 1E45C の 2 ページ目。画面の話し手は次の 1 バイトの 8 番。試作 470。前は 0 を話し手、次の番号を字の「7」と読んでいた）
        equip = R[a] == 0; a += equip
        sp = R[a]; a += 1; s = pre
        while R[a] not in (0xFF, 0xFE):
            c = R[a]; a += 1
            if c == 0x80: s += '〔80:%02X%02X〕' % (R[a], R[a + 1]); a += 2
            elif c == 0x81: s += '〔待ち〕'
            else: s += CH.get(c, '〔%02X〕' % c)
        if R[a] == 0xFF: a += 1
        pages.append(dict(speaker=sp, text=s, **({'equip': 1} if equip else {})))
    return pages, a + 1
if __name__ == '__main__':
    # 文の番地：プログラムの中で $DA1A・$DA1E に入れている即値を全部拾う（$1DF00〜$1F000 の範囲）
    addrs = set()
    for i in range(0, 0x40000, 2):
        if R[i:i + 2] in (b'\x21\xfc', b'\x23\xfc') and R[i + 2:i + 4] == b'\x00\x01' and 0xDF00 <= int.from_bytes(R[i + 4:i + 6], 'big') <= 0xF000: addrs.add(0x10000 + int.from_bytes(R[i + 4:i + 6], 'big'))
    for a in range(0x4934, 0x4940, 4): addrs.add(int.from_bytes(R[a:a + 4], 'big'))   # 3 面目の艦ごとの文の表
    out = {}; unk = set()
    for a in sorted(addrs):
        try: pages, end = text_at(a)
        except IndexError: continue
        out['%X' % a] = pages
        for p in pages:
            import re
            unk |= set(re.findall(r'〔([0-9A-F]{2})〕', p['text']))
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    json.dump(out, open(os.path.join(root, 'assets/original/text/leynos_dialog.json'), 'w'), ensure_ascii=False, indent=1)
    print('文の数', len(out), 'ページの数', sum(len(v) for v in out.values()), '字に直せなかった符号', sorted(unk))
