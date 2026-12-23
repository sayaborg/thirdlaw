# レイノス：ある処理の物が画面に出た所を撮る（検証 394 章）。使い方：python3 -W ignore … 状態 処理(16進) 出力.png [f 数 3000]
#  右へ進む操縦（leynos_watch.bot_right、撃たない）で動かす。まわり 60×60 px を 4 倍で 10 枚まで並べる。出力は原作の画面なので docs/ に置かない
import sys; sys.path[:0] = ['romtools']
import numpy as np
from PIL import Image
from leynos_watch import watch, bot_right, w16, s16
st, h, out = sys.argv[1], int(sys.argv[2], 16), sys.argv[3]; N = int(sys.argv[4]) if len(sys.argv) > 4 else 3000
im = Image.new('RGB', (1240, 500), (60, 60, 90)); q = {'k': 0, 'last': -99, 'n': 0}
def hook(e, m, f):
    for a in range(0xA950, 0xB710, 0x2C):
        if w16(m, a) != h: continue
        q['n'] += 1; X, Y = s16(w16(m, a + 0xC)), s16(w16(m, a + 8))
        if q['k'] < 10 and f - q['last'] >= 13 and 30 < X < 290 and 30 < Y < 194:
            q['last'] = f; g = Image.fromarray(np.array(e.em.get_screen())[:, :, :3].astype('uint8')); k = q['k']; im.paste(g.crop((X - 30, Y - 30, X + 30, Y + 30)).resize((240, 240), 0), (k % 5 * 248, k // 5 * 250)); q['k'] += 1; print('f%d 枠 %04X 位置 (%d,%d)' % (f, a, X, Y))
watch(st, N, bot_right(shoot=False), hook=hook); print('居た のべ f', q['n']); im.save(out)
