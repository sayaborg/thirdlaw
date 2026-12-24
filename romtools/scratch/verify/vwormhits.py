# ヴァルケン場面 10 の実機：長い敵が出て戻るまでに、自機に何回当たるか・節ごとの内わけ・頭の道を並べる（検証 608 章）。自機は横 911・縦 203 のあたりの壁ぎわに居続ける（右と跳びを押す）か、KEEP=1 で何も押さない。
# 使い方：python3 vwormhits.py [数える f 2300]。耐久は IF=1 で傷のあとの無敵を残す（無敵の数え $196A が 0 の時だけ耐久を戻し、傷は受けたことにした耐久 $14FE の減りで数える）
import sys, os, struct, json, warnings; sys.path[:0] = ['romtools']; warnings.filterwarnings('ignore')
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/st_sc10_play.bin', 'rb').read()); e.data.update_ram(); s = lambda v: v - 65536 if v > 32767 else v
N = int(sys.argv[1]) if len(sys.argv) > 1 else 2300; IF = os.environ.get('IF'); STOP = int(os.environ.get('STOP', 99999)); clk = None; f = 0; ev = []; old = 0; hp0 = 256; log = []
def put(a, v): e.data.memory.assign(a, '|u1', v & 255); e.data.memory.assign(a + 1, '|u1', v >> 8)
for T in range(3 * N):
    r = e.ram()[0x7E0000]; w = lambda a: struct.unpack_from('<H', r, a)[0]
    if not IF or w(0x196A) == 0 and w(0x14D4) == w(0x14FE): put(0x7E14D4, 256); put(0x7E14FE, 256); hp0 = 256
    else: hp0 = w(0x14FE)   # 無敵の間の減りは、次の f に $14FE から書き戻される（$82:93FE〜）ので、$14FE の減りだけを傷と数える
    tk = clk == w(0x19C2); clk = w(0x19C2)
    e.step((['A'] if T % 16 < 4 else []) if tk else ([] if f > STOP else ['RIGHT'] + (['B'] if f % 90 < 20 else []))); r = e.ram()[0x7E0000]; w = lambda a: struct.unpack_from('<H', r, a)[0]
    if tk: continue
    f += 1; out = w(0x7A); px, py = w(0x19CC) + s(w(0x14EC)), w(0x19CE) + s(w(0x14F0)); d = max(0, hp0 - w(0x14FE if IF else 0x14D4))
    H = [(w(0x19CC) + s(w(q + 0x22)), w(0x19CE) + s(w(q + 0x26))) for q in range(0x400, 0x2058, 2) if w(q) == 0xCA2A]
    B = sum(1 for q in range(0x1578, 0x2058, 0x3A) if w(q) == 0xCA85)
    if out and not old: ev.append([f, 0, 0, None, []])
    if ev:
        if d: ev[-1][1] += 1; ev[-1][2] += d
        if out: ev[-1][3] = f
        if out and H and (f - ev[-1][0]) % 20 == 0: ev[-1][4].append((H[0][0], H[0][1], px, py, B))
    old = out
    if f >= N: break
for a, n, d, z, p in ev: print('出た', a, '戻った', z, '長さ', (z or f) - a, '当たり', n, '傷', d); print('   頭・自機・体の数（20 f ごと）', ' '.join('%d,%d/%d,%d/%d' % q for q in p[:40]))
