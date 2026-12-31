#!/usr/bin/env python3
"""ガンハザードの面と敵の定義の表を、ROM から直接読む（面を動かさなくてよい）。
  python3 romtools/gunhazard_tables.py stage 0 [場面]   … 面（番号と面の対応は docs/GUNHAZARD_COVERAGE.md）の、置いてある物と、湧く敵の決まり
  python3 romtools/gunhazard_tables.py foe C2:B712      … 敵の定義
  python3 romtools/gunhazard_tables.py lamps            … 時間で色の替わる灯（面の行の通し番号・始めの位置と、色の番号・替わり方）
面の行（$C7:3F53 から面ごとの番地、場面ごとに 7 バイト）：湧く敵の表 a・置いてある物の表 b・置き場の圧縮データの番号・敵の強さ
  表 a・b：5 バイトの頭の後、範囲の行 10 バイト［左・右・上・下・中身の番地］が $FFFF まで。画面の左上がその範囲に入ると中身が効く。
  湧く敵の中身：同時に居る数・次までの間 f・絵の番号 2 つ、の後に 1 種類 10 バイト［定義・性質・絵・色など・重み］が 0 まで。枠が空いている間だけ、4 f のうち 3 f で数え、間がたつと 0〜255 を引く。重みの分だけ当たり、外れたらすぐ引き直す（実際の間はほぼ 4/3 倍で一定。C1:26CE）。
  置いてある物の中身：頭 8 バイトの後、1 種類 10 バイト［定義・性質・絵・色など・横・縦のずれ］。置き場の行は 7 バイト［横・縦・種類・中身 2 バイト］で、種類が 38〜3F は箱。画面の左 64・右 128・上 64・下 128 px の外に入ると出る。
敵の定義（$C2）：＋00 作る係（$C4）、＋04 性質、＋0A 地形に当たる縦の線の番地（［位置から足もとまで・全体の長さ］。横の幅は無い）、＋18 弾の当たる箱の番地、＋0C・＋0E 倒した時の経験値と賞金（どちらも × 4 の強さの段乗。$C1:D193）、＋12 落ちる時の係（$C1）、＋1A 耐久（負なら、出た物の記録のどの欄に入っているか）"""
import sys

from gunhazard_dis import ROM

at = lambda o: ROM[o] | ROM[o + 1] << 8
s8 = lambda v: v - 256 if v > 127 else v


def lzss(p):
    """形 4：札の bit が 1 なら 1 字、0 なら前の字の写し"""
    n = at(p + 1); p += 3; out = bytearray(); bits = []

    def byte():
        nonlocal p
        p += 1; return ROM[p - 1]

    def bit():
        if not bits: b = byte(); bits.extend(b >> i & 1 for i in range(8))
        return bits.pop(0)
    while len(out) < n:
        if bit(): out.append(byte()); continue
        if bit():
            lo, hi = byte(), byte(); k = (hi & 7) + 2 if hi & 7 else byte() + 1; d = hi >> 3 << 8 | lo
        else: k = (bit() << 1 | bit()) + 3; d = byte()
        for _ in range(k):
            if len(out) < n: out.append(out[-d])
    return bytes(out)


def raw(p): return ROM[p + 3:p + 3 + at(p + 1)]


def planes(p):
    """形 2：0 でない字だけを入れた、32 バイトの組（偶数の字 16 と奇数の字 16）"""
    n = at(p + 1); f = ROM[p + 3]; p += 4; out = bytearray(); assert not f & 0x80 and f & 0x7F == 1, hex(f)
    while len(out) < n:
        a = bytearray()
        while len(a) < 32:
            m = ROM[p]; p += 1
            for i in range(8):
                if m >> i & 1: a.append(ROM[p]); p += 1
                else: a.append(0)
        for i in range(16): out += bytes((a[i], a[16 + i]))
    return bytes(out)


def unpack(num):
    o = 0x7D400 + 3 * (num & 0x3FFF); p = (ROM[o + 2] & 0x3F) << 16 | at(o); return {0: raw, 2: planes, 4: lzss}[ROM[p] & 15](p)


def quota(ptr):
    """湧く敵の表の頭の 3 バイト：この面で湧く敵を倒す点の合計。倒すたびに定義の ＋0C × 4 の（強さの段）乗が引かれ、0 になると湧かなくなる（$C1:26C0・$C3:5CB4）"""
    return at(0x70000 + ptr) | ROM[0x70000 + ptr + 2] << 16


def slots(ptr, level):
    """範囲ごとの、色の組 3 つの強さの段（$C1:2E95・303C）。敵の性質の下 3 bit が組の番号（性質の 0x40 が立つ敵は、下 3 bit が段そのもの）"""
    v = at(0x70000 + ptr + 4); return [min(4, (v >> 5 * i & 15) + level) if v >> 5 * i & 16 else None for i in range(3)]


def groups(ptr):
    """範囲の中身が使う色の組（$C1:2EFA。中身の ＋6 が並びの番地、0x80 で終わる）。組の番号 × 2。$1CB6 からの、組ごとの強さの段になる"""
    q = at(0x70000 + ptr + 6); out = []
    if not q: return out
    q += 0x70000
    while ROM[q] != 0x80 and len(out) < 9: out.append(ROM[0x70000 + at(q + 1)] & 0x7E); q += 3
    return out


def zones(ptr):
    """範囲の行。返す [((左, 右, 上, 下), 中身の番地)]"""
    o = 0x70000 + ptr + 5; out = []
    while at(o) != 0xFFFF: out.append((tuple(at(o + 2 * i) for i in range(4)), at(o + 8))); o += 10
    return out


def waves(ptr):
    o = 0x70000 + ptr; most, gap = at(o), at(o + 2); o += 8; out = []
    while at(o): out.append(dict(foe=at(o), attr=at(o + 2), art=at(o + 4), par=at(o + 6), weight=at(o + 8))); o += 10
    return most, gap, out


def spots(num):
    d = unpack(num); out = []
    for i in range(0, len(d) - 6, 7):
        x, y = d[i] | d[i + 1] << 8, d[i + 2] | d[i + 3] << 8
        if x == 0xFFFF: break
        out.append((x, y, d[i + 4], d[i + 5] | d[i + 6] << 8))
    return out


def kind(ptr, k): o = 0x70000 + ptr + 8 + 10 * k; return dict(foe=at(o), attr=at(o + 2), art=at(o + 4), par=at(o + 6), dx=s8(ROM[o + 8]), dy=s8(ROM[o + 9]))


def foe(d): return [at(0x20000 + d + 2 * i) for i in range(40)]


def row(area, scene): o = 0x70000 + at(0x73F53 + 2 * area) + 7 * scene; return at(o), at(o + 2), at(o + 4), ROM[o + 6]


def stage(area, scene=None):
    many = (at(0x73F53 + 2 * area + 2) - at(0x73F53 + 2 * area)) // 7
    for s in range(many) if scene is None else [scene]:
        a, b, num, level = row(area, s); print(f'面 {area} 場面 {s}：強さ {level}')
        show = lambda z: ' '.join(f'{v:04X}' for v in z)
        for z, p in zones(a) if a else []:
            most, gap, L = waves(p); print(f'  湧く 画面の左上 横 {z[0]}〜{z[1]} 縦 {z[2]}〜{z[3]}：同時に {most}、{gap} f ごと  ' + '、'.join(f'{q["foe"]:04X}（性質 {q["attr"]:04X}、{q["weight"]}/256、耐久 {hp(q["foe"])}）' for q in L))
        if not b or not num: continue
        P = spots(num)
        for z, p in zones(b):
            for x, y, k, v in P: print(f'  置く {x},{y} ' + (f'箱 {k:02X} 中身 {v:04X}' if k >= 0x38 else '種類 {:02X} 定義 {foe:04X} 性質 {attr:04X} 値 {par:04X} 耐久 {}'.format(k, hp(kind(p, k)['foe']), **kind(p, k))))


def hp(d): v = at(0x20000 + d + 0x1A); return v if v < 0x8000 else f'物の欄 {v & 0x7FFF:02X}'   # 負の値は、出た物の記録の欄に入っている


LAMPS = {0x7953: 0x9E37, 0x8631: 0xA2BC, 0x8652: 0xA2E3, 0x8658: 0xA2E3, 0x8660: 0xA2EC, 0x8676: 0xA301, 0x8699: 0xA328, 0x86B4: 0xA339}   # 色 A と色 B の間を往復する係（$C0:0F1F を呼ぶ所）→ 表（$C2）
TURNS = {0x7C71: 0x9E4F, 0x802F: 0xA01F, 0x8624: 0xA2AB, 0x8668: 0xA2FD, 0x867E: 0xA312}   # 並んだ色を順に回す係（$C0:0EB1）


def lamps():
    """面の始めの行（$C7:0D33 から 133 面。中身は $C2）の、F3 FE の後の係の並びから拾う。表は［始めの色の番号・色の数・間（＋1 f で 1 段）］。往復は、その後に色 A の並び・数・色 B の並び"""
    H = [at(0x70D33 + 2 * i) for i in range(133)]; rgb = lambda o: '#%02x%02x%02x' % tuple((at(o) >> s & 31) * 8 for s in (0, 5, 10))
    for i, h in enumerate(H):
        q = 0x20000 + h; b = ROM[q:0x20000 + min([v for v in H if v > h] or [h + 60])]; f = b.find(b'\xf3\xfe')
        for o in range(f + 2, len(b) - 1, 2) if f >= 0 else ():
            k = b[o] | b[o + 1] << 8; t = 0x20000 + (LAMPS.get(k) or TURNS.get(k) or 0)
            if t == 0x20000: continue
            n = ROM[t + 1]; print(i, f'始め {at(q + 4)},{at(q + 6)}', f'色 {ROM[t]:02X} から {n}、{ROM[t + 2] + 1} f ごと', '回す' if k in TURNS else [[rgb(t + p + 2 * j) for j in range(n)] for p in (3, 4 + 2 * n)])


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'stage': stage(*map(int, a[1:]))
    elif a[0] == 'lamps': lamps()
    else: d = foe(int(a[1].split(':')[1], 16)); print(' '.join(f'{2 * i:02X}:{v:04X}' for i, v in enumerate(d)))
