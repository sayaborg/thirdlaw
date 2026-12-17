"""検証 69：任務 5 の 2 つ目の区域の地形の当たり（地図 3 枚目）を、1 つ目（col.json の "5"）と比べる（実）。"""
import sys, os, json, zlib, base64, struct
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
import leynos2_weapon_fire as W
from leynos2_col import layer
e = W.e
def mem():
    m = bytearray(e.ram()); m[0::2], m[1::2] = m[1::2], m[0::2]; return bytes(m)
MS = os.environ.get('MS', '5'); c1 = json.load(open(sys.argv[1]))[MS]; b1 = zlib.decompress(base64.b64decode(c1['z']))
for st in sys.argv[2:]:
    W.load(st); e.run(2); r = mem()
    P = struct.unpack('>6I', r[0x12F968:0x12F980]); D = struct.unpack('>6H', r[0x12F9AC:0x12F9B8])
    w, h, b = layer(r)
    nz = lambda B: sum(1 for i in range(0, len(B), 2) if B[i:i + 2] != b'\x80\x80')
    diff = [i // 2 for i in range(0, min(len(b), len(b1)), 2) if b[i:i + 2] != b1[i:i + 2]]
    print(st, 'ptr', ['%X' % p for p in P], 'dims', D, 'size', w, h, 'nonempty', nz(b), 'vs zone1', c1['w'], c1['h'], nz(b1), 'diff cells', len(diff))
    if diff:
        xs = [d % w for d in diff]; ys = [d // w for d in diff]
        print('  diff x cells', min(xs), max(xs), 'y', min(ys), max(ys), '-> px', min(xs) * 16 - 1024, max(xs) * 16 + 16 - 1024)
    if len(sys.argv) > 2 and st == sys.argv[-1]:
        json.dump({'w': w, 'h': h, 'z': base64.b64encode(zlib.compress(b, 9)).decode()}, open('/tmp/m5z2col.json', 'w'))
