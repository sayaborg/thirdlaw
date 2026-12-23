"""ヴァルケン：自機を動かさずに待ち、頼まれた効果音を数え、試作が持つ番号に無い物を出す（試作 463）
  python3 -W ignore romtools/scratch/verify/vsoundscan.py f の数 状態…   → 状態：番号×回数（持っていない番号には * を付け、始めの 6 回の f を出す）"""
import sys, os, collections; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); have = {f[4:6] for f in os.listdir('assets/original/sound/se') if f.startswith('v_se')}; ram = lambda: bytes(e.ram()[0x7E0000])
for st in sys.argv[2:]:
    e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); C = collections.Counter(); F = collections.defaultdict(list); w0 = ram()[0x100]
    for f in range(int(sys.argv[1])):
        e.data.memory.assign(0x7E14D4, '|u1', 255); e.step([]); m = ram(); w1 = m[0x100]
        while w0 != w1: w0 = 4 if w0 == 0x13 else w0 + 1; k = '%02x' % m[0x100 + w0]; C[k] += 1; F[k].append(f)
    print(st, ' '.join('%s%s×%d' % ('' if k in have else '*', k, n) for k, n in sorted(C.items())), ' ／ '.join('%s: %s' % (k, F[k][:6]) for k in sorted(C) if k not in have))
