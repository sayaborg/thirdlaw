# レイノス：倒した大きい相手が落ちる間（1 面目の艦 $5B0E、4c の番人 $6148）を実機で見る（検証 452 章）。耐久を −1 にして、画面の位置・文・成功の旗を数え $8076 で並べる
# 使い方：python3 -W ignore lyfall.py 状態 処理 [画面の縦に置き直す値]
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, sb, D
e = emu(); e.load(open(D + sys.argv[1] + '.bin', 'rb').read()); h = int(sys.argv[2], 16); y0 = int(sys.argv[3]) if len(sys.argv) > 3 else None
byte = lambda a, v: e.data.memory.assign(0xFF0000 + a, '|u1', v & 255)
def word(a, v): byte(a, v >> 8); byte(a + 1, v)
u = lambda m, a: w16(m, a) & 0xFFFF; s = lambda v: v - 65536 if v > 32767 else v; m = mem(e)
T = next(a for a in range(0xB3A0, 0xB55A, 0x2C) if u(m, a) == h); f16 = lambda m, a: s(u(m, a)) + u(m, a + 2) / 65536
print(sys.argv[1], '枠 %X' % T, '画面', f16(m, T + 0xC), f16(m, T + 8), '主 %X' % (u(m, 0x8000) << 16 | u(m, 0x8002)))
if y0 is not None: word(T + 8, y0)
byte(T + 0x14, -1)
if h == 0x5B0E: word(T + 0x1A, -1)   # 艦は残りの砲の数 ＋1A も負になってから倒れる（$5BFA〜$5C08）
c0 = u(m, 0x8076); pt = pc = ph = None; flag = 0; bl = 0
for f in range(1500):
    byte(0xB044, 16); m = mem(e); txt = u(m, 0xDA1A) << 16 | u(m, 0xDA1C); e.step(['A'] if txt and f % 16 < 3 else []); m = mem(e); c = u(m, 0x8076); hh = u(m, T)
    line = '数え ＋%d' % (c - c0)
    if hh != ph: print(line, '処理 %X' % hh, '画面 %.1f %.1f' % (f16(m, T + 0xC), f16(m, T + 8)), '速さ %.2f %.2f' % (f16(m, T + 0x1E), f16(m, T + 0x22)))
    elif c != pc and (c - c0) % 16 == 0 and hh and not flag: print(line, '画面 %.1f %.1f' % (f16(m, T + 0xC), f16(m, T + 8)), '速さ %.2f %.2f' % (f16(m, T + 0x1E), f16(m, T + 0x22)))
    t = u(m, 0xDA1A) << 16 | u(m, 0xDA1C)
    if t and not pt: print(line, '文 %X（始まりの少しあとの場合あり）' % t)
    if u(m, 0xB750) and not flag: flag = f; print(line, '成功の旗')
    pt, pc, ph = t, c, hh
    if flag and f - flag > 60: break
