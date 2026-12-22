# ヴァルケン：物を出す処理が、出した物の枠（$xxxx,X）へ直に書く決まった値を ROM のバンク $82・$84 から拾い、同じ処理の物に違う引数を渡す所を並べる（検証 371 章。プ）
# 拾い方：LDA #値 / STA $00nn,X の組。＋0（処理の番地。バンクは書かれないこともあるので番地だけで分ける）が書かれた所を 1 回の「出す」の始まりとし、次の ＋0 か RTS/RTL か 90 バイト先まで。乱数や計算で渡す値は「計算」と書く。逆アセンブルでなくバイトの並びで見るので、取りこぼしと誤検出がありうる
import collections, re
Z = open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc', 'rb').read(); G = collections.defaultdict(list)
for bank in (0x82, 0x84):
    B = Z[(bank & 127) * 0x8000:(bank & 127) * 0x8000 + 0x8000]
    H = [m.start() for m in re.finditer(rb'\xA9..\x9D\x00\x00', B, re.S)]
    for i, h in enumerate(H):
        end = min(h + 110, H[i + 1] if i + 1 < len(H) else 0x8000); F = {}; p = h + 6; proc = B[h + 1] | B[h + 2] << 8; pb = bank
        last = None
        while p < end:
            if B[p] in (0x60, 0x6B): break
            if B[p] == 0xA9: last = B[p + 1] | B[p + 2] << 8; p += 3
            elif B[p] == 0x9D and B[p + 2] == 0: F[B[p + 1]] = last; p += 3
            elif B[p] == 0x9E and B[p + 2] == 0: F[B[p + 1]] = 0; p += 3
            elif B[p] in (0xA5, 0xA6, 0xA4, 0x65, 0x85, 0x69, 0x29, 0x49, 0xE5, 0x05): p += 3 if B[p] in (0x69, 0x29, 0x49) else 2; last = None if B[p - 2] != 0x85 else last
            elif B[p] in (0xAD, 0xBD, 0xB9, 0x6D, 0xED, 0x8D, 0x20): p += 3; last = None
            elif B[p] in (0x22, 0xBF, 0xAF): p += 4; last = None
            else: p += 1
        G['%04X' % proc].append(('%02X:%04X' % (bank, 0x8000 + h), F))
n = 0
for k in sorted(G):
    L = G[k]; keys = sorted({f for _, F in L for f in F if f not in (2, 0x22, 0x26, 0x1C, 0x1E)}); diff = [f for f in keys if len({str(F.get(f, '-')) for _, F in L}) > 1]
    if len(L) > 1 and diff:
        n += 1; print(k, '出す所', len(L)); [print('   ', at, ' '.join('+%X=%s' % (f, '計算' if F[f] is None else '%X' % F[f]) if f in F else '+%X=無' % f for f in diff)) for at, F in L[:10]]
print('出す所', sum(map(len, G.values())), '処理', len(G), '引数の違う処理', n)
