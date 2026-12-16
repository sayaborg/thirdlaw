# 場面 10 の出口（終わりの物体 $84:A3E7）を確かめる。解析 80。
# 状態 st_sc10_tour_end（5E が出たあと）・st_sc10_play（出る前）から、自機を地図の (x, y) に置いて、終わりの待ち $01FE を見る。
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..'))
from emu import Emu
e = Emu('v'); mem = e.data.memory
ST = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'assets', 'original', 'romdata', 'states')
def rd16(r, a): return r[a] | (r[a + 1] << 8)
def s16(v): return v - 65536 if v >= 32768 else v
def w16(a, v): mem.assign(0x7e0000 + a, '<u2', int(v) & 0xffff)
def R(): return e.ram()[0x7e0000]
def place(x, y, n=3):
    for _ in range(n):
        r = R(); cx, cy = rd16(r, 0x1bc), s16(rd16(r, 0x1be)); w16(0x14ec, x - cx); w16(0x14f0, y - cy); w16(0x14ca + 0x18, 0); w16(0x14ca + 0x1c, 0); w16(0x14d4, 256); e.step([])
for fn in ('st_sc10_tour_end', 'st_sc10_play'):
    st = open(os.path.join(ST, fn + '.bin'), 'rb').read()
    for x, y in ((4550, 230), (4551, 230), (4552, 230), (4552, 0), (4560, 480)):
        e.load(st); e.step([]); place(x, y); r = R()
        print(fn, (x, y), '$01FE', hex(rd16(r, 0x1fe)), '右の限界 $19CA', s16(rd16(r, 0x19ca)))
