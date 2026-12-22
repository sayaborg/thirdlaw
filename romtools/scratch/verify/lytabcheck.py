"""検証 350：試作の leynos.js が写した表（箱 BOX・輪の向き RING_DIR・輪のこま ringRow）を ROM と照らす。
 python3 lytabcheck.py   （試作の値は node で読む。違う行だけを並べる）"""
import json, struct, subprocess
rom = open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md', 'rb').read()
js = r"""const fs=require('fs');const t=fs.readFileSync('src/leynos.js','utf8');const g=(a,b)=>t.slice(t.indexOf(a),t.indexOf(b,t.indexOf(a)));
const BOX=eval('('+g('const BOX = {','};').slice(12)+'})');const D=eval(g('const RING_DIR = ',', RING_END').slice(17));const L=require('./src/leynos.js');
console.log(JSON.stringify({BOX,D,R:Array.from({length:48},(_,i)=>L.ringRow(i))}))"""
q = json.loads(subprocess.check_output(['node', '-e', js]))
b = lambda o, n: list(struct.unpack_from('>%dh' % n, rom, o))
bad = 0
for k, v in sorted(q['BOX'].items(), key=lambda t: int(t[0])):
    r = b(0xBDA4 + 8 * int(k), 4)
    if r != v: bad += 1; print('箱', k, 'ROM', r, '試作', v)
print('箱', len(q['BOX']), '行、違い', bad)
D = [[struct.unpack_from('>h', rom, 0xB7AC + 8 * k + 4)[0], struct.unpack_from('>h', rom, 0xB7AC + 8 * k + 6)[0]] for k in range(16)]
print('向き 16 方位', '合う' if D == q['D'] else ['違う', D, q['D']])
R = []
for i in range(48):   # こまは 8 バイトずつ。0x80（負）で終わる。値 ÷8 が向き
    r = []
    for c in rom[0xB82C + 8 * i:0xB82C + 8 * i + 9]:
        if c & 0x80: break
        r.append(c >> 3)
    R.append(r)
d = [(i, a, c) for i, (a, c) in enumerate(zip(R, q['R'])) if a != c]
print('輪のこま 48、違い', len(d), d)
