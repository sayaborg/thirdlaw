# ヴァルケン：NAPALM を選んだまま、成功（$01FE＝2）か失敗（耐久 −1）で場面を替え、選んでいる武器・力・レベルがどうなるか（検証 423 章）
#  使い方：python3 romtools/scratch/verify/vweapcarry.py 状態 next|die [フレーム]
import sys; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % sys.argv[1], 'rb').read()); W = lambda a: (lambda r: int(r[a]) | int(r[a + 1]) << 8)(e.ram()[0x7E0000])
def poke(a, v): [e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]
e.step([]); poke(0x6E, 2); n = 0
while W(0x1F0) != 4 and n < 8: e.step(['X']); [e.step([]) for _ in range(30)]; n += 1
poke(0x5C, 7); poke(0x64, 9); poke(0x14D4, 90)
see = lambda: ('場面', W(0x19D0), '選んだ武器', W(0x1F0), '力', [W(0x5C + 2 * i) for i in range(5)], 'レベル', [W(0x66 + 2 * i) for i in range(5)], '耐久', W(0x14D4))
print(sys.argv[1:], see()); last = None
for f in range(int(sys.argv[3]) if len(sys.argv) > 3 else 2500):
    if f == 5: poke(0x1FE, 2) if sys.argv[2] == 'next' else poke(0x14D4, 0xFFFF)
    e.step(['A'] if f % 40 < 3 else (['START'] if f % 40 in (20, 21) and W(0x19D0) == 0xFFFF else [])); s = see(); k = (s[1], s[3], s[7][4], s[9] > 200)
    if k != last: print(f, s, flush=True)
    last = k
print('終わり', see())
