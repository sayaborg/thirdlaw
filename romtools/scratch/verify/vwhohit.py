# ヴァルケンの実機：右と跳びだけで進み（sameplay.py の path と同じ入力）、敵の種類ごとに「撃った弾の数・自機に当てた数」を数える（検証 599 章）。種類は出た時の処理の番地。使い方：python3 vwhohit.py 状態 [f 数 1800]
import sys, struct, collections, warnings; sys.path[:0] = ['romtools']; warnings.filterwarnings('ignore')
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/' + sys.argv[1], 'rb').read()); e.data.update_ram(); N = int(sys.argv[2]) if len(sys.argv) > 2 else 1800
s16 = lambda v: v - 65536 if v > 32767 else v; live = {}; sh = {}; C = collections.defaultdict(lambda: [0, 0, 0]); wait = False
for f in range(N):
    e.step(['RIGHT'] + (['B'] if f % 90 < 20 else [])); r = e.ram()[0x7E0000]; w = lambda a: struct.unpack_from('<H', r, a)[0]
    P = lambda s: (s16(w(s + 0x22)), s16(w(s + 0x26))); me = P(0x14CA); foes = [t for t in range(0x1578, 0x17F6, 0x3A) if w(t)]
    for s in range(0x1578, 0x17F6, 0x3A):
        if s in foes and s not in live: live[s] = '%04X' % w(s); C[live[s]][0] += 1
        elif s not in foes: live.pop(s, None)
    gone = []
    for s in range(0x1286, 0x14CA, 0x3A):
        if w(s) and (s not in sh or abs(P(s)[0] - sh[s][1][0]) > 40):
            q = min(foes, key=lambda t: abs(P(t)[0] - P(s)[0]) + abs(P(t)[1] - P(s)[1]), default=None); k = live[q] if q else '-'; C[k][1] += 1; sh[s] = [k, P(s)]
        elif w(s): sh[s][1] = P(s)
        elif s in sh: gone.append(sh.pop(s))
    hit = f and w(0x14D4) < 256 and not wait; wait = w(0x14D4) < 256 and w(0x14FE) != w(0x14D4)
    if f == 0 or w(0x14D4) < 256 and not wait:   # 耐久は、傷のあとの無敵 $196A が始まってから（$14FE が追いついてから）戻す。毎 f 戻すと無敵が働かない（検証 416）
        for a in (0x14D4, 0x14FE): e.data.memory.assign(0x7E0000 + a, '|u1', 0); e.data.memory.assign(0x7E0001 + a, '|u1', 1)
    if hit:
        near = [g for g in gone if abs(g[1][0] - me[0]) < 45 and abs(g[1][1] - me[1]) < 45]
        C[near[0][0] if near else '触れた・爆発など'][2] += 1
print(sys.argv[1], '種類 [出た数, 撃った弾, 当てた回数]', {k: v for k, v in sorted(C.items())}, '弾の合計', sum(v[1] for v in C.values()), '当てた合計', sum(v[2] for v in C.values()))
