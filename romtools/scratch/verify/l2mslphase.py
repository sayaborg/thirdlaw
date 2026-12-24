"""レイノス2 の敵の誘導弾（処理 $06036528、枠 4〜199）を、段（押し出し $06036620・飛ぶ $06036660）と r11+1（ねらうか）で分け、その段の弾だけがいる f に、噴射の光（絵 0x73480〜0x736FF）と、新しく出た煙の枠（$06036F34）を数える。使い方：python3 l2mslphase.py 状態 f"""
import sys, gzip, glob, collections; sys.path[:0] = ['romtools', 'tools']
from saturn_emu import Sat
from leynos2_vdp1 import parse, cmds
e = Sat(); e.run(2); e.load(gzip.open(glob.glob('assets/original/romdata/states/**/%s.st.gz' % sys.argv[1], recursive=True)[0]).read()); e.run(2)
u32 = lambda p: e.peek16(p) << 16 | e.peek16(p + 2); N = collections.Counter(); old = set(); T = collections.defaultdict(list)
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step(['RIGHT']); S = collections.Counter(); sm = set()
    for k in range(4, 200):
        b = 0x06018824 + 120 * k; h = u32(b + 4)
        if h == 0x06036528: S['%04X ねらう%d 大きさ%d' % (u32(b) & 0xffff, e.peek8(b + 9), e.peek8(b + 10))] += 1
        elif h in (0x060368A8, 0x06036F34): sm.add((k, e.peek16(b + 32), e.peek16(b + 34)))
    new = sm - old; old = sm
    if len(S) == 1:
        s, n = next(iter(S.items())); L = sum(0x73480 <= q['src'] < 0x73700 for q in cmds(parse(e.save())[0])); N[s, '弾'] += n; N[s, '光'] += L; N[s, '煙'] += len(new)
        if new and n == 1: T[s].append(f)
for s in sorted({k[0] for k in N}): print(sys.argv[1], s, {k: N[s, k] for k in ('弾', '光', '煙')}, '弾 1 つの時に煙が出た f', T[s][:14])
