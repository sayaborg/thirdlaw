# レイノス：相手の耐久を −1 にしてから、知らせの文（$DA1A）・成功の旗（$B750）・主処理の替わり・相手の処理の移りまでの f を実機で見る（検証 452 章）
# 使い方：python3 -W ignore lykilltalk.py 状態 相手の処理の始め 終わり（16 進） [倒すまで待つ f] [見る f] [歩く向き]
import sys; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, sb, SLOTS, D
st, lo, hi = sys.argv[1], int(sys.argv[2], 16), int(sys.argv[3], 16); w0 = int(sys.argv[4]) if len(sys.argv) > 4 else 30; N = int(sys.argv[5]) if len(sys.argv) > 5 else 900; go = sys.argv[6].split('+') if len(sys.argv) > 6 else []
e = emu(); e.load(open(D + st + '.bin', 'rb').read()); byte = lambda a, v: e.data.memory.assign(0xFF0000 + a, '|u1', v & 255); u = lambda m, a: w16(m, a) & 0xFFFF
k0 = T = None; last = {}
for f in range(6000):
    m = mem(e); byte(0xB044, 16); L = [a for a in SLOTS if lo <= u(m, a) <= hi]
    if k0 is None and f >= w0 and L:
        T = max(L, key=lambda a: sb(m[a + 0x14])); k0 = f; print('f', f, '枠 %04X 処理 %04X 耐久 %d' % (T, u(m, T), sb(m[T + 0x14])), '画面', w16(m, 0xF096), w16(m, 0xF098)); byte(T + 0x14, -1)
    txt = u(m, 0xDA1A) << 16 | u(m, 0xDA1C); k = (['A'] if txt and f % 16 < 3 else []) + (go if k0 is None else []) + (['B'] if go and k0 is None and f % 100 < 70 else [])
    e.step(k); m = mem(e)
    if k0 is None:
        if f % 500 == 0: print('f', f, '画面', w16(m, 0xF096), w16(m, 0xF098), ['%04X:%d' % (u(m, a), sb(m[a + 0x14])) for a in SLOTS if u(m, a)][:8])
        continue
    s = {'処理': '%04X' % u(m, T), '文': '%X' % (u(m, 0xDA1A) << 16 | u(m, 0xDA1C)) if u(m, 0xDA1A) else '-', '旗': u(m, 0xB750) >> 8, '主': '%X' % (u(m, 0x8000) << 16 | u(m, 0x8002))}
    d = [q + ' ' + str(v) for q, v in s.items() if last.get(q) != v]
    if d: print(' +%d' % (f - k0), '・'.join(d), '縦', w16(m, T + 8), '時計', w16(m, 0x8076))
    last = s
    if f - k0 > N: break
