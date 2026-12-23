"""設計の見直し 106：ヴァルケン ステージ2 の奥（st_s2_inside）から、自機を画面の横 83 に置き続けて奥まで進め、終わりの敵（種類 2C、処理 ＋28＝$A603 → $A62B）の
地図の横（画面の横 ＋22 ＋ 画面 $19CC）と、左の限り $19C8 が替わる f の前後を出す。 python3 romtools/scratch/verify/vs2enter.py [自機の画面の縦] [置く横]"""
import sys, glob, struct; sys.path.insert(0, 'romtools')
from emu import Emu
Yp, Xp = int(sys.argv[1]) if len(sys.argv) > 1 else 112, int(sys.argv[2]) if len(sys.argv) > 2 else 83
e = Emu('v'); e.load(open(glob.glob('assets/original/romdata/states/**/st_s2_inside.bin', recursive=True)[0], 'rb').read())
r = lambda a: struct.unpack_from('<H', e.ram()[0x7E0000], a)[0]; s16 = lambda v: v - 65536 if v >= 32768 else v; w = lambda a, v: e.data.memory.assign(0x7E0000 + a, '<u2', v & 0xffff)
b = old = None; after = 0; far = 0; still = 0; YS = [136, 40, 64, 88, 112, 160, 184, 200, 24]; yi = 0
for f in range(int(sys.argv[3]) if len(sys.argv) > 3 else 4000):
    go = r(0x19C8) < 9000   # 限りが替わったあとは、自機を置くのをやめる
    cam = r(0x19CC); still = 0 if cam > far else still + 1; far = max(far, cam)
    if still > 50: yi += 1; still = 0; Yp = YS[yi % len(YS)]   # 地形につかえたら、別の高さで進む
    if go: w(0x14EC, Xp); w(0x14F0, Yp); [w(0x14CA + o, 0) for o in (0x18, 0x1A, 0x1C, 0x1E)]
    w(0x14D4, 256); e.step(['B'] if r(0x3CE) & 255 == 1 and f % 8 < 4 else [])   # 会話は B で送る
    if b is None: b = next((s for s in range(0x600, 0x1A00, 2) if r(s + 2) in (0x8283, 0x8483) and r(s) and r(s + 0x28) in (0xA603, 0xA62B)), None)
    v = (r(0x19C8), r(0x19CA), r(b + 0x28) if b else 0)
    if v != old or f % (20 if b else 400) == 0 or after and after < 40:
        print('f%d 画面 %d,%d 限り %d〜%d 自機の画面 %d,%d 敵 %s' % (f, r(0x19CC), r(0x19CE), v[0], v[1], s16(r(0x14EC)), s16(r(0x14F0)), 'なし' if not b else '%04X 画面 %d,%d 地図 %d' % (v[2], s16(r(b + 0x22)), s16(r(b + 0x26)), r(0x19CC) + s16(r(b + 0x22)))))
    old = v
    if not go: after += 1
    if after > 200: break
