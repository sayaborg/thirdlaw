"""検証 341：ヴァルケンの面の始めに、自機より先に艦から出る 3 機（$84:8C94 → $82:99CA → $82:99DC）を実で見る。 python3 vescort.py 場面 [f]"""
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
N = int(sys.argv[1]); F = int(sys.argv[2]) if len(sys.argv) > 2 else 900
e = Emu('v'); e.load(open('assets/original/romdata/states/st_sc13_play.bin', 'rb').read())
R = lambda: e.ram()[0x7E0000]; r = lambda a: struct.unpack_from('<h', R(), a)[0]
W = lambda a, v: [e.data.memory.assign(0x7E0000 + a + i, '|u1', (v >> (8 * i)) & 255) for i in (0, 1)]
W(0x19D0, N - 1); W(0x0202, 0); W(0x01FE, 2); W(0x14D2, 0x8026); st = None; live = {}
for f in range(F + 1500):
    W(0x14D4, 256); e.step(['B'] if f % 24 < 2 else [])
    if st is None:
        if r(0x19D0) == N: st = f
        else: continue
    g = f - st; now = {}
    if g > F: break
    for a in range(0x0600, 0x1A00, 2):
        if r(a) & 0xFFFF in (0x99CA, 0x99DC) and r(a + 2) & 0xFF == 0x83 and r(a + 2) >> 8 & 0xFF == 0x82: now[a] = (r(a + 0x22), r(a + 0x26))
    for a in now:
        if a not in live: print(g, 'f 出た 枠 %04X' % a, '画面', now[a], '自機', r(0x14EC), r(0x14F0), '処理 %04X' % (r(0x14CA) & 0xFFFF), '残り', r(0x0218))
    for a in live:
        if a not in now: print(g, 'f 消えた 枠 %04X' % a, '終わり', live[a])
    live = now
    if live and g % 10 == 0: print('   ', g, sorted(live.values()))
