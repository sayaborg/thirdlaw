"""検証 504：ヴァルケン ステージ3 の丸い部屋の発射機（$82:C460）に付く火花の絵を、処理・数え・向きと並べて f ごとに出す。使い方：python3 vlaunspark.py [状態=st_s3_room] [f=400]"""
import sys; sys.path[:0] = ['romtools']
from emu import Emu
from snesgfx import parse2, obj_list
st = sys.argv[1] if len(sys.argv) > 1 else 'st_s3_room'; N = int(sys.argv[2]) if len(sys.argv) > 2 else 400
e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); last = {}
for f in range(N):
    e.data.memory.assign(0x7E14D4, '<u2', 400); e.step([]); m = bytes(e.ram()[0x7E0000]); w = lambda a: int.from_bytes(m[a:a + 2], 'little'); O = [o for o in obj_list(parse2(e.save()), 3) if o['y'] < 224]
    for s in (0x15B2, 0x15EC):
        x, y = w(s + 0x22), w(s + 0x26); y -= 65536 if y > 32767 else 0
        q = sorted({('%03X' % o['name'], o['size'], o['pal']) for o in O if o['name'] >= 0x160 and o['size'] >= 16 and abs(o['x'] + o['size'] / 2 - x) < 6 and abs(o['y'] + 1 + o['size'] / 2 - y) < 6})
        k = ('%04X' % w(s), str(q))
        if last.get(s) != k: print('f', f, '枠 %04X' % s, '処理', k[0], '数え', [w(s + a) for a in (0x0E, 0x10, 0x12, 0x14, 0x16, 0x18, 0x1A, 0x34, 0x36)], '絵', k[1], '係', '%04X' % w(0x1578), [w(0x1578 + a) for a in (0x10, 0x12, 0x14)])
        last[s] = k
