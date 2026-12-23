# ヴァルケン：ある処理の物が画面に出た所を撮り、試作の絵と並べる（検証 394 章）。使い方：python3 -W ignore … 状態 処理[,処理…](16進) 出力.png [f 数 600] [絵の名前]
#  4 枚目以後は、物の画面の位置（＋22・＋26）と、まわり 80×80 px を 3 倍で並べる。出力は原作の画面なので docs/ に置かない
import sys, struct, json, base64, io; sys.path[:0] = ['romtools']
from PIL import Image
from emu import Emu
st, hs, out = sys.argv[1], [int(x, 16) for x in sys.argv[2].split(',')], sys.argv[3]; N = int(sys.argv[4]) if len(sys.argv) > 4 else 600
e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); im = Image.new('RGB', (1240, 500), (60, 60, 90)); k = 0; last = -99; seen = {}
for f in range(N):
    for a, v in ((0x7E14D4, 250), (0x7E14D5, 1)): e.data.memory.assign(a, '|u1', v)
    e.step([]); m = bytes(e.ram()[0x7E0000]); W = lambda q: struct.unpack_from('<H', m, q)[0]; S = lambda q: struct.unpack_from('<h', m, q)[0]
    for q in range(0x600, 0x1A00, 2):
        if W(q + 2) not in (0x8283, 0x8483) or W(q) not in hs: continue
        x, y = S(q + 0x22), S(q + 0x26); seen.setdefault(W(q), [f, 0, x, y, '%04X' % W(q + 6)])[1] += 1
        if k < 9 and f - last >= 25 and 8 < x < 248 and 8 < y < 216:
            last = f; c = Image.fromarray(e.em.get_screen()).convert('RGB').crop((x - 40, y - 40, x + 40, y + 40)).resize((240, 240), 0); im.paste(c, (k % 5 * 248, k // 5 * 250)); k += 1; print('f%d 処理 %04X 位置 (%d,%d) 語 %04X' % (f, W(q), x, y, W(q + 6)))
print('見た物 {処理: [始めの f, のべ f, 横, 縦, 語]}', {'%04X' % a: v for a, v in seen.items()})
if len(sys.argv) > 5:
    a = Image.open(io.BytesIO(base64.b64decode(json.load(open('assets/original/art.json'))['vx_' + sys.argv[5]].split(',')[1]))).convert('RGBA'); a = a.resize((a.width * 3, a.height * 3), 0); im.paste(a, (4 * 248, 250), a)
im.save(out)
