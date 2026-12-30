#!/usr/bin/env python3
"""ガンハザードの「面の段取りの表」を ROM から読む。面を始めて、今の表の場所を主記憶から取り、段ごとの処理を逆アセンブルして出す。
  python3 romtools/gunhazard_script.py 面 [進めるフレーム数（始めの値 300）]    面の名前の代わりに、エミュレータの状態 .st でもよい
  python3 romtools/gunhazard_script.py talk 面 [進めるフレーム数]   … 段ごとに始まる会話だけを、始まり方・番地・頭の文で並べる
  python3 romtools/gunhazard_script.py said                     … 物の行動の脚本（バンク $A9）が始める会話を、全部の面の分、番地の順に並べる
  python3 romtools/gunhazard_script.py points 番地 数            … 地域の地図の点の表（$C7。5 の地域は 3524 10、6 の地域は 3624 13）。点ごとに、条件の違う行と、着いた時・倒した時などの会話の頭を並べる。「共通」だけの点は、稼ぎだけの面
進める係の物（枠 $0E40〜$1340 のうち、処理の番地が $EAA7 の物）の ＋8〜＋A が表の場所（$C7 の中）。表は 2 バイトの番地の並びで 0 で終わり、今の段は主記憶 $1CE4。
番地は $C4 の処理。段は毎フレーム呼ばれ、$1CE4 を 1 つ増やすと次へ進む。処理が続く語（待つ画面の位置など）を取る段があり、その語は番地ではない。
会話は $C4:556E（A＝文の番地、Y＝始め方）で予約する。Y の上 2 bit が窓の種類（KIND）、下 14 bit が始まるまでの間（f）。予約は 4 つまで重なり、$C4:54D6 が毎フレーム数えて始める。"""
import sys

import dis65816 as D
from gunhazard import WRAM, Game, data
from gunhazard_dis import flow
from gunhazard_map import right

D.lorom = lambda bank, at: (bank & 0x3F) << 16 | at   # この ROM は HiROM

KIND = (('C5', '止まる'), ('C6', '止まる'), ('C5', '進む'), ('C6', '進む'))   # Y の上 2 bit → 文のバンクと、会話の間に面が止まるか（$C4:5516 の表）
SAY = {0x6B04: 0xC001, 0x6B11: 0x8001, 0x6B1E: 0x4001}   # 次の語を文の番地に取る段 → Y
CALL = bytes([0x22, 0x6E, 0x55, 0xC4])


def says(v, after):
    """段の処理 v が予約する会話 → [(文の番地, Y)]。after は表の次の語"""
    if v in SAY: return [(after, SAY[v])]
    seen, nexts = flow(0xC4, v); out = []
    for pc in seen:
        p = 0x40000 | pc; q = p - 6   # すぐ前に LDA #文 と LDY #Y が並ぶ形だけ（順はどちらもある）
        if data[p:p + 4] == CALL and {data[q], data[q + 3]} == {0xA9, 0xA0}: got = {data[i]: data[i + 1] | data[i + 2] << 8 for i in (q, q + 3)}; out.append((got[0xA9], got[0xA0]))
    return out


def points(at, n):
    """点 n 個の表：点ごとに行（会話の表の番地・条件・旗。6 バイト）が続き、次の点の番地で終わる。会話の表は $C5 の文の番地が 7 つ"""
    import gunhazard_text as T
    w = lambda a: data[0x70000 | a] | data[0x70001 + a] << 8; at, n = int(at, 16), int(n); P = [w(at + 2 * i) for i in range(n)]
    head = lambda p: ''.join(T.read(0x50000 | p)[0].split())[:50] if p else ''
    for i, p in enumerate(P):
        for q in range(p, P[i + 1] if i + 1 < n else p + 12, 6):
            r = w(q); print(f'点 {i + 1}  条件 {w(q + 2):04X} {w(q + 4):04X}  ' + ({0x3B06: '共通', 0x3B14: '共通（後の訪問）'}.get(r) or ' ｜ '.join(head(w(r + 2 * j)) for j in range(7))))


def talk(stage, frames=300):
    import gunhazard_text as T
    at, _ = table(stage, frames); n = 0; done = set()
    while v := data[at + 2 * n] | data[at + 2 * n + 1] << 8:
        for text, y in says(v, data[at + 2 * n + 2] | data[at + 2 * n + 3] << 8) if v > 0x4000 else ():
            if (text, y) in done: continue
            done.add((text, y)); bank, how = KIND[y >> 14]
            print(f'{stage} 段 {n} $C4:{v:04X} → ${bank}:{text:04X}（{y & 0x3FFF} f 後、面は{how}）{" ".join(T.read((int(bank, 16) & 0x3F) << 16 | text)[0].split())[:40]}')
        n += 1


OPS = {0xF92E: 0, 0xF933: 1, 0xF970: 2, 0xF975: 3}   # 行動の脚本の、会話を始める為（次の語が文の番地）→ KIND


def said():
    import gunhazard_text as T
    for a in range(0x8000, 0xFFFC, 2):
        v, text = (data[0x290000 | a + k] | data[0x290000 | a + k + 1] << 8 for k in (0, 2))
        if v in OPS: bank, how = KIND[OPS[v]]; print(f'$A9:{a:04X} → ${bank}:{text:04X}（面は{how}）{" ".join(T.read((int(bank, 16) & 0x3F) << 16 | text)[0].split())[:40]}')


def table(stage, frames):
    g = Game(); made = stage.endswith('.st'); g.start(0, '1-1' if made else stage)
    if made: g.e.load(open(stage, 'rb').read()); g.e.step([])
    else:
        for f in range(int(frames)): g.e.step(right(f))
    w = g.e.ram()[WRAM]; word = lambda a: int(w[a]) | int(w[a + 1]) << 8
    at = next((word(a + 8) | int(w[a + 10] & 0x3F) << 16 for a in range(0xE40, 0x1340, 0x40) if word(a) == 0xEAA7), None)
    if at is None: sys.exit('進める係の物が無い（この面は別の形で進む）')
    return at, word(0x1CE4)


def main(stage, frames=300):
    at, now = table(stage, frames); print(f'表 ${0xC00000 | at:06X}、今の段 {now}'); done = set()
    for n in range(64):
        v = data[at + 2 * n] | data[at + 2 * n + 1] << 8
        if not v: break
        print(f'段 {n}：${v:04X}')
        if v > 0x4000 and v not in done: done.add(v); print('    ' + '\n    '.join(D.dis(data, 0xC4, v, 28)))


if __name__ == '__main__':
    {'points': points, 'talk': talk, 'said': said}.get(sys.argv[1], main)(*sys.argv[1 + (sys.argv[1] in ('points', 'talk', 'said')):])
