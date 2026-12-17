"""検証 186：レイノスの BURST（弾の処理 $743C）の段の長さを実で測る。
  python3 lyburst.py [照準 +$1A（16 進、既定 0C00）] [撃つまでの f]
  状態は環境変数 ST（既定 st_stage2_play.bin。st_stage1 は遊ぶ前の画面なので撃てない）。装備の枠 0（$FFD056）を品 14（BURST）にし、弾の数 $FFD09A を 99、照準を固定して 1 回撃つ。
  毎 f：全体の時計 $804C、弾の ＋$19（段）・＋$27（印）・＋$2A（年）・速さ ＋$1E／＋$22 を出し、段が変わった f を並べる。"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from leynos_watch import emu, mem, w16, D
A = int(sys.argv[1], 16) if len(sys.argv) > 1 else 0x0C00
W = int(sys.argv[2]) if len(sys.argv) > 2 else 120
e = emu(); e.load(open(D + os.environ.get('ST', 'st_stage2_play.bin'), 'rb').read()); e.run(1)
put = lambda a, v: e.data.memory.assign(0xFF0000 + a, '>u2', v)
def s32(m, a): v = w16(m, a) << 16 | w16(m, a + 2); return (v - (1 << 32) if v >= 1 << 31 else v) / 65536
for f in range(W):
    e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16)
    put(0xD056, 14); put(0x8096, 0); put(0xD09A, 0x99)
    e.step([])
slot = None; prev = None; t0 = None; rows = []
for f in range(700):
    e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16)
    put(0xD056, 14); put(0x8096, 0); put(0xD09A, 0x99); put(0xB030 + 0x1A, A)
    e.step(['A'] if f < 30 and slot is None else [])
    m = mem(e)
    if slot is None:
        for a in range(0xA950, 0xB710, 0x2C):
            if w16(m, a) == 0x743C: slot = a; t0 = f; print('出た f', f, '枠 %X' % a); break
        if slot is None: continue
    if w16(m, slot) != 0x743C: print('消えた f', f - t0, '年', prev and prev[2]); break
    clk = w16(m, 0x804C); md = m[slot + 0x19]; mk = m[slot + 0x27]; age = w16(m, slot + 0x2A)
    v = (md, mk, age)
    if prev is None or md != prev[0]: rows.append((f - t0, age, clk, md, mk, s32(m, slot + 0x1E), s32(m, slot + 0x22)))
    prev = v
last = None
for r in rows:
    print('f%4d 年%4d 時計%5d 段%d 印%02X 速さ(%.3f,%.3f)' % r, '' if last is None else '前の段 %d f' % (r[0] - last))
    last = r[0]
