# レイノス2：試合 4 人目の投げる物（毎 f の処理 $060A7674）を自機の体に重ね、じかに当たるか・傷・消えるかを見る（検証 426 章。325.2 の【未】の答え）
#  使い方：python3 romtools/scratch/verify/l2d4hit.py 状態 f 数 重ねるか（1/0）
import os, sys; sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')]
from saturn_emu import Sat
st, N, PUT = sys.argv[1], int(sys.argv[2]), sys.argv[3] == '1'; e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read()); e.run(1); O = 0x06018824; M = O + 360; B = O + 120 * 112
L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2)
s = lambda v: v - 65536 if v > 32767 else v
def w(a, v, n=2):
    for i in range(n): e.poke8(a + i, v >> 8 * (n - 1 - i) & 255)
while e.peek16(0x06018A58) & 0x200:   # 会話を START で閉じる（検証 222）
    for i in range(20): e.step(['START'] if i < 10 else [])
last = -999; on = {}; w(M + 0x1C, 700); hp = 700; hits = []
for f in range(N):
    if f - last > 400 and L(B) == 0x060A60DC and e.peek16(B + 16) == 0: w(B - 36 + 28, 0x060A5E18, 4); last = f   # 止まっている時に、投げる所の入口へ
    for n in range(4, 220):
        b = O + 120 * n
        if L(b + 4) != 0x060A7674:
            if n in on: print(f, '枠', n, '消えた。出てから', f - on.pop(n), 'f 代わり %08X' % L(b + 4))
            continue
        if n not in on: on[n] = f; print(f, '枠', n, '出た 位置', s(e.peek16(b + 0x20)) / 16, s(e.peek16(b + 0x22)) / 16, '自機', s(e.peek16(M + 0x20)) / 16, s(e.peek16(M + 0x22)) / 16, '耐久', e.peek16(b + 0x1C), '傷の欄 r11＋16・18・26', [e.peek16(b + 8 + k) for k in (16, 18, 26)])
        if PUT and 10 <= f - on[n] < 14: w(b + 0x20, e.peek16(M + 0x20)); w(b + 0x22, (e.peek16(M + 0x22) - 24 * 16) & 0xFFFF)
    e.step([]); q = s(e.peek16(M + 0x1C))
    if q < hp: hits.append((f, hp - q, [f - t for t in on.values()]))
    hp = q
    if hp < 300: w(M + 0x1C, 700); hp = 700
print(st, '重ねた' if PUT else '重ねない', '自機の減り（f, 量, 出ている物の年）', [h for h in hits if h[2]])
