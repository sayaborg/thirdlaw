# ヴァルケン場面 6：母艦に乗っている間に撃ち続けると、前の味方機（処理 $82:D2F3、枠 $1578）がどうなるか（検証 469 章）。使い方：python3 v6ally.py f数
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
from PIL import Image
e = Emu('v'); W = lambda m, a: struct.unpack_from('<h', m, a)[0]; e.load(open('assets/original/romdata/states/st_s6_start.bin', 'rb').read()); last = None; ims = []
for f in range(int(sys.argv[1])):
    m = bytes(e.ram()[0x7E0000]); e.data.memory.assign(0x7E14D4, '<u2', 300); q = ('%04X' % (W(m, 0x14CA) & 0xFFFF), '%04X' % (W(m, 0x1578) & 0xFFFF))
    if q != last or f % 60 == 0 and f > 400: print('f', f, '時計', W(m, 0x19C2), '自機', q[0], W(m, 0x14EC), W(m, 0x14F0), '味方', q[1], W(m, 0x159A), W(m, 0x159E), '耐久', W(m, 0x1582), '会話', W(m, 0x1B7A) != 0)
    if last and q[1] != last[1]: ims.append(Image.fromarray(e.em.get_screen()))
    last = q; e.step(((['A'] if f % 16 < 3 else []) if W(m, 0x1B7A) else []) + (['Y'] if f > 430 else []))
if ims: o = Image.new('RGB', (256 * len(ims[:4]), 224)); [o.paste(i, (k * 256, 0)) for k, i in enumerate(ims[:4])]; o.save('/tmp/s6b.png')
