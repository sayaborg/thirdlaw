# ヴァルケン ステージ1：最後の敵が出た時の画面の左の限り（$84:A4C7）と、自機を画面の横 192 まで押す動きを実機で見る（検証 451 章）
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/st_bot_4800.bin', 'rb').read()); W = lambda m, a: struct.unpack_from('<h', m, a)[0]; g = None; m = bytes(e.ram()[0x7E0000])
for f in range(3000):
    e.data.memory.assign(0x7E14D4, '<u2', 400); talk = W(m, 0x1B7A)
    if g is None and not talk and f > 300: e.data.memory.assign(0x7E14EC, '<u2', W(m, 0x14EC) + 2); e.data.memory.assign(0x7E14F0, '<u2', 60)   # 右の壁は、位置を書いて越える
    if g is not None and f - g == 200: e.data.memory.assign(0x7E14EC, '<u2', 60)   # 左へ離して、押す動きと左の限りを見る
    e.step((['A'] if f % 16 < 3 else []) if talk else ['RIGHT'] + (['B'] if f % 90 < 60 else []) if g is None else []); m = bytes(e.ram()[0x7E0000])
    if g is None and any(W(m, a) & 0xffff == 0xA9D0 for a in range(0x1578, 0x17F7, 0x3A)): g = f
    if (g is None and f % 200 == 0) or (g is not None and (f - g) % 30 == 0): print('f', f if g is None else '+%d' % (f - g), '会話' if W(m, 0x1B7A) else '', '左限', W(m, 0x19C8), '右限', W(m, 0x19CA), '画面', W(m, 0x19CC), W(m, 0x19CE), '自機の画面の横', W(m, 0x14EC))
    if g is not None and f - g > 600: break
