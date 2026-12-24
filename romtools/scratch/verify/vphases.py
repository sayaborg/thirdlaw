# ヴァルケン：物の処理（バンク 82）が、自分の枠の ＋0 を別の番地に書きかえる所を並べ、前と後の処理が呼ぶ共通の道具の違いを出す（検証 595 章）。使い方：python3 vphases.py
#  処理は番地からまっすぐ読み、分かれは両方たどる（JSR の中は、名前のある道具だけ見る）。D ＝ 自分の枠
import sys, re, subprocess, collections; sys.path[:0] = ['romtools']
from emu import ROM
r = open(ROM['v'], 'rb').read(); O = lambda a: 2 * 0x8000 + (a & 0x7FFF)
T = {0x8662: '地形の点', 0x85DF: '地形の点2', 0xA2E6: '床', 0x874B: '床', 0x8000: '描く', 0x801A: '描く', 0x801D: '描く', 0x822F: '撃たれる', 0x822C: '撃たれる', 0x82BB: '触れる＋撃たれる', 0x82B8: '触れる', 0x8124: '撃たれる2', 0x8121: '撃たれる2', 0x81A4: '撃たれる3',
     0xA142: '上限', 0xA115: '重さ＋上限', 0xA11B: '上限2', 0xE661: '重さ', 0xE628: '重さ', 0xE681: '重さ', 0xA2BE: '箱で消える', 0xA8DD: '箱で消える', 0xA8E2: '箱で消える', 0xA906: '箱で消える', 0xA903: '箱で消える', 0xA916: '持ち主へ', 0xC82A: '触れる傷', 0x84E9: '自機に触れる', 0x84F4: '自機に触れる', 0xA36F: '倒れる', 0xE614: '送りを引く', 0xE793: '目標を地図へ', 0xE70F: '寄る', 0xE6AF: '寄る半'}
G = {0x849FCA: '銃', 0x84A173: '銃', 0x849F35: '銃', 0x849FD5: '銃', 0x849FD8: '銃'}
LEN = {}
def ilen(op, m8, x8):
    a = [2,2,2,2,2,2,2,2,1,0,1,1,3,3,3,4, 2,2,2,2,2,2,2,2,1,3,1,1,3,3,3,4]
    lo = op & 0x1F
    if op in (0x20, 0xFC, 0x4C, 0x6C, 0x7C, 0xF4, 0x62, 0x82, 0x44, 0x54, 0xDC): return 3
    if op in (0x22, 0x5C): return 4
    if op in (0x40, 0x60, 0x6B, 0xDB, 0xCB, 0xEB, 0xFB): return 1
    if op in (0x00, 0x02, 0x42): return 2
    if lo == 9: return 2 if m8 else 3
    if op in (0xA0, 0xA2, 0xC0, 0xE0): return 2 if x8 else 3
    return a[lo]
def scan(a0, lim=700):
    S, seen, U, N = [(a0, 0, 0)], set(), set(), []
    while S and len(seen) < lim:
        a, m, x = S.pop(); la = None
        while 0x8000 <= a < 0xFFFC and a not in seen:
            seen.add(a); i = O(a); op = r[i]; w = r[i + 1] | r[i + 2] << 8; n = ilen(op, m, x)
            if op == 0xE2: m |= r[i + 1] >> 5 & 1; x |= r[i + 1] >> 4 & 1
            if op == 0xC2: m &= ~(r[i + 1] >> 5) & 1; x &= ~(r[i + 1] >> 4) & 1
            if op in (0xA9, 0xA2, 0xA0) and n == 3: la = w
            if op in (0x85, 0x86, 0x84) and r[i + 1] == 0 and la and la >= 0x8A00: N.append((a, la))
            if op in (0x20, 0x4C):
                if w in T: U.add(T[w])
                elif op == 0x4C: S.append((w, m, x))
                elif 0x9A00 <= w < 0x9E00 or w >= 0xAD00: S.append((w, m, x)) if w < 0xE000 else None
            if op in (0x22, 0x5C):
                l = w | r[i + 3] << 16
                if l in G: U.add(G[l])
            if op in (0x60, 0x6B, 0x40, 0x4C, 0x5C, 0x6C, 0x7C): break
            if op == 0x80: a = a + 2 + (r[i + 1] ^ 128) - 128; continue
            if op == 0x82: a = (a + 3 + w) & 0xFFFF; continue
            if op & 0x1F == 0x10: S.append((a + 2 + (r[i + 1] ^ 128) - 128, m, x))
            a += n
    return U, N
Q, D = list(int(x, 16) for x in sys.argv[1:]), {}
if not Q:   # 種類の表 $84:D712 のひな形の先頭（処理）と、バンク 82・84 で枠の先頭に書く番地
    for b in (2, 4):
        for a in range(0x8000, 0xFFF0):
            i = b * 0x8000 + (a & 0x7FFF)
            if r[i] in (0xA9, 0xA2) and r[i + 3] in (0x85, 0x86) and r[i + 4] == 0: Q.append(r[i + 1] | r[i + 2] << 8)
while Q:
    a = Q.pop()
    if a in D or not 0x9E00 <= a < 0xFFF0: continue
    D[a] = scan(a); Q += [n for _, n in D[a][1]]
for a in sorted(D):
    for at, n in sorted(set(D[a][1])):
        if n in D and n != a:
            lost = D[a][0] - D[n][0]; got = D[n][0] - D[a][0]
            if lost or got: print('%04X → %04X' % (a, n), '無くなる', ' '.join(sorted(lost)) or '—', '｜増える', ' '.join(sorted(got)) or '—')
