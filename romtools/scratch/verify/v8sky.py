# ヴァルケン場面 8：自機が動ける範囲と、シャトルとの位置を、上・下・右・左へ飛ばして測る（検証 462 章）。使い方：python3 v8sky.py
import sys; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); b = open('assets/original/romdata/states/st_sc08_play.bin', 'rb').read(); (e.load if hasattr(e, 'load') else e.em.set_state)(b)
W = lambda a: int.from_bytes(bytes(e.ram()[0x7E0000])[a:a + 2], 'little'); S = lambda v: v - 65536 if v & 32768 else v
def go(name, keys, n):
    xs, ys = [], []
    for f in range(n):
        e.data.memory.assign(0x7E14D4, '<u2', 900); e.step(['A'] if f % 16 < 3 and W(0x1B7A) else keys); xs.append(S(W(0x14EC)) + S(W(0x19CC))); ys.append(S(W(0x14F0)) + S(W(0x19CE)))
    print(name, '地図の横 %d〜%d' % (min(xs), max(xs)), '縦 %d〜%d' % (min(ys), max(ys)), '終わり 自機の画面', S(W(0x14EC)), S(W(0x14F0)), 'カメラ', S(W(0x19CC)), S(W(0x19CE)), '砲の地図', S(W(0x160E)) + S(W(0x19CC)), S(W(0x1612)) + S(W(0x19CE)), '時計', W(0x19C2))
go('始まり', [], 300); go('上', ['UP', 'B'], 500); go('下', ['DOWN', 'B'], 900); go('右', ['RIGHT', 'B'], 500); go('左', ['LEFT', 'B'], 500)
