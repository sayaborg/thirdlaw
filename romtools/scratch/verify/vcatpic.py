# ヴァルケン ステージ2：射出機（種類 0x24、$82:AD22）が自分の絵を描くかを見る（検証 392 章）。同じ状態から、原作のひな形 $83:9B42 の物を置いた時と置かない時で、60 f の間の OBJ の表（$049C）と画面を比べる。使い方：python3 -W ignore …
import sys, struct; sys.path[:0] = ['romtools']
import numpy as np
from emu import Emu, ROM
rom = open(ROM['v'], 'rb').read()[0x19B42:0x19B54]; e = Emu('v')
def run(st, on):
    e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); e.step([]); m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]; put = lambda a, v: [e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]; s = min(s for s in range(0x1578, 0x17BD, 0x3A) if W(s) == 0)
    if on: [put(s + i, 0) for i in range(0, 0x3A, 2)]; [put(s + i, rom[i] | rom[i + 1] << 8) for i in range(0, 18, 2)]; put(s + 0x22, 200); put(s + 0x26, 60); put(s + 0x28, 0xFFFF)
    out = []
    for f in range(60): e.step([]); m = bytes(e.ram()[0x7E0000]); out.append((W(0x6BC), np.array(e.em.get_screen())[:, :, :3].copy(), W(s)))
    return out
for st in sys.argv[1:] or ('st_s2_gate',):   # 583：st_s2_gate は会話で止まっているので、動いている状態を引数で渡す
   
    a, b = run(st, 0), run(st, 1); print(st, '置いた物がいる f', sum(q[2] in (0xAD22, 0xAD34) for q in b), 'OBJ の数がちがう f', sum(x[0] != y[0] for x, y in zip(a, b)), '画面のちがう px（物のまわり 64×64）', max(int((x[1][28:92, 168:232] != y[1][28:92, 168:232]).any(2).sum()) for x, y in zip(a, b)))
    print('   f ごとに、物のまわり 64×64 のちがう px', [int((x[1][28:92, 168:232] != y[1][28:92, 168:232]).any(2).sum()) for x, y in zip(a, b)][:40])
    from PIL import Image; c = Image.new('RGB', (260 * 6, 230))
    for i, f in enumerate((1, 3, 6, 9, 20, 40)): c.paste(Image.fromarray(b[f][1]), (i * 260, 0))
    c.save('/tmp/catpic_%s.png' % st)
