"""検証 70：敵の枠 81〜112 の動きの番地（+4）を毎 f 0 にして（$06032900 が数える物を無くし、（「敵がいない」を起こす）、任務 4 の止め（$06037D0E）と、$06037D64 が $0602F9D4 を呼んで組をたどり直す所（実）。
止めの前と、止めが解けた拍のあとで、置き場の表の記録の種類（−4＝出しずみ）を比べる。"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
import leynos2_weapon_fire as W
from leynos2_place import read
e = W.e
def W16(a, v): e.poke8(a, (v >> 8) & 255); e.poke8(a + 1, v & 255)
def L32(a): return (e.peek16(a) << 16) | e.peek16(a + 2)
def mem():
    m = bytearray(e.ram()); m[0::2], m[1::2] = m[1::2], m[0::2]; return bytes(m)
def types(): return {(g['key'] // 16 - 1024, i): r[0] for g in read(mem())['groups'] for i, r in enumerate(g['recs'])}
W.load(sys.argv[1] if len(sys.argv) > 1 else 'l2_run_m4_1500.st'); e.run(1); W.setslot(2, 27)
prev = None; T0 = None; KILL = '--kill' in sys.argv
sys.argv = [a for a in sys.argv if a != '--kill']
for f in range(int(sys.argv[2]) if len(sys.argv) > 2 else 4000):
    W16(0x060189A8, 700)
    if KILL:
        for n in range(81, 113): W16(0x06018824 + 120 * n + 4, 0); W16(0x06018824 + 120 * n + 6, 0)
    s = (e.peek8(0x0602F9CE), e.peek8(0x06018A58))
    if s != prev:
        cx = L32(0x0602F954) / 16 - 1024
        print(f, 'stop', s[0], 'msg', s[1], 'cx', cx, 'ptr', hex(L32(0x0602F95C)), flush=True)
        if s[0] == 1 and (prev is None or prev[0] == 0): T0 = types()
        if s[0] == 0 and prev and prev[0] == 1 and T0:
            e.step([]); T1 = types()
            for k in sorted(T1):
                if T0.get(k) != T1[k]: print('   記録が変わった 鍵', k[0], '番', k[1], T0.get(k), '→', T1[k])
            print('   止めの間の記録の変化はここまで'); break
    prev = s
    keys = (['RIGHT'] if s[0] == 0 or True else []) + (['B'] if f % 2 == 0 else []) + (['C'] if s[1] and f % 20 == 0 else [])
    e.step(keys)
