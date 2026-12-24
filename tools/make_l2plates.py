#!/usr/bin/env python3
"""src/sim.js の表 L2PLATES（レイノス2 の装甲 10 種類）と L2DEVS（装置）の行を、ディスクの DIR04/PROGRAM/MAIN.BIN（$06050000 に読まれる）から作る。
使い方：python3 tools/make_l2plates.py MAIN.BIN [--check]（行を出す。--check は src/sim.js と同じかを見る）
確かめ方：プ＋実（装甲の画面で 10 種類を順に選び、重さと段 20 の守り A・B・C が全部この表と同じ。試作 651）
  $0605E890  付けられる機体（装甲 10 × 機体 8。1 なら付く）
  $0605E8E2  1 段の重さ（16 ビット。番号 1〜10）
  $0605E8F6  守り：弾の種類 A・B・C ごとに 11 行（0 行目は空き）、1 行 26 バイト（段 0〜25）
守り p は、任務の中では傷の式の行 [1000 − 6p, 400p] になる（始めの装甲の 69・29・53 と、任務の中の表 $0602527C の 586・27600、826・11600、682・21200 が合う）
装置（39 個。4 つまで）：重さ $0605E33E（番号 0 は空き）、中身 $0605E390（1 件 32 バイト、16 ビットの欄 16 個）。欄の番号と処理（プ）、名前と重さは装置の画面（実）：
  1 HIT CAPACITY（耐久に足す。$060538F8）、2 E-PACK（力に足す。$060538B8）、6 ARMOR LEVEL EX（段の上の限りに足す。25 まで。$06053722）：付けた数だけ足す
  7 EXTRA WEAPON BAY（武器の枠。番号 22・23 は同じ中身 1）も足す
  8 HYPER BOOSTER（噴射の熱の増え方 100・80・60 %。$06053A36）、9 POWERED DASH（ダッシュの値の百分率に 0・5・10・20 を足す。$06053AEA）、10 HI SPEED RELOADER（込め直しの数え ÷ 4 × 4・3・2。$06053E3A）、11 ADVANCED AIM UNIT（武器の照準の速さの組から 0・4・6 を引く。$06053F10）、12 ES-SYSTEM（力の満タンと今の量を 2^段 倍。$06053D02。999 で止めたあとに掛ける）：いちばん大きい段 1 つだけが効く
  入れていない物：0・3・4・5（力の配り方の装置。配り方で変わるのは動きの値だけで、WEAPON・REPAIR は任務で読まれない。解析 06 の 8 章）、36（欄 14。自動の照準が、敵の弾と敵のどちらを先にねらうか。$060FB7E0 の ＋14 を $06020C4C が読む。プ）。試作の照準は手で動かす
  13 ENEMY D-ANALYZER：自動の照準がねらっている敵の耐久を、計器に棒で出す（試作 665。プ $0602F5F4 → $060292CC → $0602A61A＋実）
  38 G-UNIT は GALLIVER に始めから付いていて付け外しでき、39 α-SYSTEM は GARWIN だけの外せない装置（検証 633.2・634）。38 の欄 0（力の配り方の点 5）は、上のわけで入れていない。欄 15 は跳ぶ速さの百分率に 10 を足す（実：跳ぶ速さ 10.40 → 11.20）"""
import os, sys
NAMES = ['LTM ASSAULT ARMOR', 'XRM ASSAULT ARMOR', 'SOLID-L', 'HYBRYX PRO 800', 'SOLID-MAX ES COAT', 'FORCE-1', 'BRONTIC 3758', 'HVM ASSAULT ARMOR', 'HYPER BRONTIC 9000', 'DYNANIUM HG']
DEVS = [('HIT CAPACITY +50', 5, 'hp', 1), ('HIT CAPACITY +100', 6, 'hp', 1), ('HIT CAPACITY +200', 7, 'hp', 1), ('E-PACK +50', 19, 'pow', 2), ('E-PACK +100', 20, 'pow', 2), ('E-PACK +200', 21, 'pow', 2),
        ('ARMOR LEVEL EX +2', 17, 'lv', 6), ('ARMOR LEVEL EX +5', 18, 'lv', 6), ('HYPER BOOSTER 1', 24, 'cool', 8), ('HYPER BOOSTER 2', 25, 'cool', 8), ('POWERED DASH 1', 26, 'dash', 9), ('POWERED DASH 2', 27, 'dash', 9), ('POWERED DASH 3', 28, 'dash', 9),
        ('HI SPEED RELOADER 1', 29, 'load', 10), ('HI SPEED RELOADER 2', 30, 'load', 10), ('HI SPEED RELOADER 3', 31, 'load', 10),
        ('ADVANCED AIM UNIT 1', 32, 'aim', 11), ('ADVANCED AIM UNIT 2', 33, 'aim', 11), ('ES-SYSTEM 1', 34, 'es', 12), ('ES-SYSTEM 2', 37, 'es', 12), ('ENEMY D-ANALYZER', 35, 'ana', 13),
        ('EXTRA WEAPON BAY 1', 22, 'bay', 7), ('EXTRA WEAPON BAY 2', 23, 'bay', 7),
        ('G-UNIT', 38, 'hp', 1, 'es', 12), ('α-SYSTEM', 39, 'cool', 8, 'dash', 9, 'load', 10, 'aim', 11, 'jump', 15)]   # 名前、画面の番号、（欄の名前、欄の番号）…
def devs(path):
    d = open(path, 'rb').read(); w = lambda a: d[a - 0x06050000] << 8 | d[a - 0x06050000 + 1]
    return ["  '%s': { kg: %d, %s }," % (nm, w(0x0605E33E + 2 * n), ', '.join('%s: %d' % (key, w(0x0605E390 + 32 * (n - 1) + 2 * col)) for key, col in zip(q[::2], q[1::2]))) for nm, n, *q in DEVS]
def lines(path):
    d = open(path, 'rb').read(); at = lambda a, n: list(d[a - 0x06050000:a - 0x06050000 + n]); out = []
    for i, nm in enumerate(NAMES):
        w = at(0x0605E8E0 + 2 * (i + 1), 2); fit = ''.join(map(str, at(0x0605E890 + 8 * i, 8)))
        out.append("  '%s': { kg: %d, fits: '%s', p: [%s] }," % (nm, w[0] << 8 | w[1], fit, ', '.join('[%s]' % ', '.join(map(str, at(0x0605E8F6 + 26 * (11 * t + i + 1), 26))) for t in range(3))))
    return out
if __name__ == '__main__':
    L = lines(sys.argv[1]); V = devs(sys.argv[1])
    if '--check' in sys.argv:
        s = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'sim.js'), encoding='utf-8').read()
        ok = '\n'.join(L) in s and '\n'.join(V) in s; print('同じ' if ok else '違う'); sys.exit(0 if ok else 1)
    print('\n'.join(L + ['', *V]))
