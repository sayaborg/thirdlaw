"""ガンハザード：地図に描かれた壊せる物（定義 CBA0）の、壊れた跡を取り出すための状態を作る：ghcrack.py 始めの状態.st 出力.st
画面の中の CBA0 の耐久を 0 にして、跡が描き終わるまで待つ。跡の絵は、続けて gunhazard_field.py 出力.st フォルダ で地図ごと取り出す"""
import sys
from ghplay import Play, cam, two, u

if __name__ == '__main__':
    p = Play(sys.argv[1], 'ghcrack'); p.save = lambda *a: None
    for f in range(90):
        w = p.w(); c = cam(w); p.guard()
        for a in range(0xE80, 0x1340, 0x40):
            if f == 4 and u(w, a) and u(w, a + 0x30) == 0xCBA0: print(f'枠 {a:04X} 横 {two(w, a + 0x16) + c[0]} 縦 {two(w, a + 0x1A) + c[1]} 耐久 {two(w, a + 0x24)}'); p.put(a + 0x24, 0)
        p.step([])
    open(sys.argv[2], 'wb').write(p.e.save())
