#!/usr/bin/env python3
"""src/game.js の表 L2VOICE（レイノス2 の効果音の、優先と口）を、ディスクの IP.BIN（$06002000 に読まれる）の表 $06005344 から作る（試作 668）。
使い方：python3 tools/make_l2voice.py IP.BIN [--check]（行を出す。--check は src/game.js と同じかを見る）
  表は 1 件 4 バイト：[優先（小さいほど強い）, 口（0〜7。ビット 7 なら口 4〜7 のどれか）, 材料の番号 2 つ]。引くのは音を頼む処理 $06004FFC（プ）
  出すのは、assets/original/sound/se/ に音のある番号だけ。口 4〜7 のどれかの物は、口を書かない。優先 0 の行（$41・$63）は口を使わず別の命令で鳴るので、出さない"""
import glob, os, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
d = open(sys.argv[1], 'rb').read(); out = []
for n in sorted({os.path.basename(f)[5:7] for f in glob.glob(ROOT + '/assets/original/sound/se/l2_se*.mp3')}):
    p, v = d[0x3344 + 4 * int(n, 16):][:2]
    if p: out.append("'%s': [%d%s]" % (n, p, '' if v & 0x80 else ', %d' % v))
line = '  const L2VOICE = { ' + ', '.join(out) + ' };'
if '--check' in sys.argv:
    ok = line in open(ROOT + '/src/game.js', encoding='utf8').read(); print('同じ' if ok else 'NG 違う'); sys.exit(not ok)
print(line)
