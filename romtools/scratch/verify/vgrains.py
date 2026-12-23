"""検証 507：ヴァルケンの奥行きのある粒（$82:F433。星・雪）を、呼ぶ所と、呼ぶ所が渡す値、層の除数で全部拾う。使い方：python3 vgrains.py [ROM]"""
import glob, sys, subprocess
f = sys.argv[1] if len(sys.argv) > 1 else glob.glob('/home/claude/rom/valken/*.sfc')[0]; r = open(f, 'rb').read(); r = r[512:] if len(r) % 1024 == 512 else r
at = lambda b, a: (b & 0x7F) * 0x8000 + a - 0x8000; w = lambda o: r[o] | r[o + 1] << 8
for b in (0x82, 0x83, 0x84, 0x80): print('除数の候補 %02X:ED74' % b, [w(at(b, 0xED74) + 2 * i) for i in range(5)])
i = r.find(b'\x33\xF4')
while i >= 0:
    print('%02X:%04X' % (0x80 + i // 0x8000, i % 0x8000 + 0x8000)); i = r.find(b'\x33\xF4', i + 1)
# 状態ごとに、処理が $F433 の枠と、渡す値（枠の ＋4〜＋C：動く範囲 左・右・上・下 と絵）を出す
sys.path[:0] = ['romtools']; from emu import Emu
import os; e = Emu('v')
for p in sorted(glob.glob('assets/original/romdata/states/st_*.bin')):
    try: e.load(open(p, 'rb').read()); e.step([])
    except Exception: continue
    m = bytes(e.ram()[0x7E0000]); g = lambda a: m[a] | m[a + 1] << 8
    for h in (0xF433, 0xF432):
        for a in range(0x0800, 0x1FC6, 2):
            if g(a) == h: print(os.path.basename(p), '場面 %02X' % m[0x14A0] if False else '', '%04X' % a, ['%04X' % g(a + i) for i in range(4, 14, 2)], '送り', g(0x19CC), g(0x19CE), '風', g(0x1EC2), g(0x1EC4))
