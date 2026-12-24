# ヴァルケン：自機と敵の足もとの煙（処理 $82:9DF0、コマの表 $84:8B49）が出る f・位置（持ち主のまん中から）・命と、その間の持ち主の横の速さ（検証 556）。使い方：python3 vdashsmoke.py 状態 [f 数]
import sys, struct, collections; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % sys.argv[1], 'rb').read()); N = int(sys.argv[2]) if len(sys.argv) > 2 else 160; old = {}; px = {}; L = collections.defaultdict(list); born = {}; life = []
for f in range(N):
    e.data.memory.assign(0x7E14D4, '<u2', 250); e.step((['RIGHT'] if f < N * .6 else []) + (['A'] if 10 <= f < N * .6 else [])); m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]; S = lambda a: struct.unpack_from('<h', m, a)[0]
    T = [t for t in [0x14CA] + list(range(0x1578, 0x17BC, 0x3A)) if W(t)]
    for s in range((0x9B0 - 0x600) % 0x3A + 0x600, 0x1286, 0x3A):
        k = W(s) == 0x9DF0 and W(s + 0x10) == 0x8B49
        if k and s in old and not old[s]:
            t = min(T, key=lambda t: abs(S(s + 0x22) - S(t + 0x22)) + abs(S(s + 0x26) - S(t + 0x26))); L['自機' if t == 0x14CA else '%04X' % W(t)].append((f, S(s + 0x22) - S(t + 0x22), S(s + 0x26) - S(t + 0x26), '段%04X' % W(t), '速%.1f' % (S(t + 0x19) / 256 if 0 else S(t + 0x1A)))); born[s] = f
        if not k and old.get(s) and s in born: life.append(f - born.pop(s))
        old[s] = k
for k, v in L.items(): print(k, len(v), v[:14])
print('命', collections.Counter(life))
