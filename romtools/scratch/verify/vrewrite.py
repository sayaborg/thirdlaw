"""検証 355：ヴァルケンの処理（バンク 82・84）が、物の欄 耐久 ＋0A・箱 ＋08・歩きの最高 ＋0E・傷 ＋2C・考える ＋1A・武器 ＋1E に定数を書く所を全部拾う（LDA #値 → STA 欄、間に 4 命令まで STA が続く形も）。 python3 vrewrite.py"""
r = open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc', 'rb').read()
N = {0x0A: '耐久', 0x08: '箱', 0x0E: '歩きの最高', 0x2C: '傷', 0x36: '欄36'}
for b in (2, 4):
    d = r[b * 0x8000:(b + 1) * 0x8000]
    for i in range(len(d) - 6):
        if d[i] != 0xA9: continue
        p = i + 3; v = d[i + 1] | d[i + 2] << 8
        while p + 1 < len(d) and d[p] in (0x85, 0x64) :
            if d[p] == 0x85 and d[p + 1] in N: print('$%02X:%04X %s ← %s' % (0x80 + b, i + 0x8000, N[d[p + 1]], '%04X' % v if d[p + 1] in (8, 0x36) else v if v < 32768 else v - 65536))
            p += 2
