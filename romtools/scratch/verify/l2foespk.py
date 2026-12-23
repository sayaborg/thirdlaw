# レイノス2：敵の弾の「当たった時の火花の番号」（物の r10＋1）を、飛んでいる弾の記録の番号（r10＋36 → $060390EC＋20n）ごとに集め、試作の L2SPKN と比べる（検証 522 章）
#  r10 は、＋40 が弾の処理 $06035374、＋36 が記録の番地の物を主記憶から探して見つける。使い方：python3 -W ignore romtools/scratch/verify/l2foespk.py f数 状態…
import sys, re, collections, os; sys.path[:0] = ['romtools']
from saturn_emu import Sat
N = int(sys.argv[1]); SP = re.search(r"L2SPKN = '(\d+)'", open('src/l2scene.js', encoding='utf-8').read()).group(1)
e = Sat(); e.run(2); pat = re.compile(b'(..)\x03\x06(..)(?=\x03\x06\x74\x53)', re.S); T = collections.defaultdict(collections.Counter)
for st in sys.argv[2:]:
    e.load(open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read()); e.run(1)
    for f in range(N):
        e.step(['RIGHT'] if f % 240 < 90 else ['LEFT'] if f % 240 > 200 else [])
        if f % 3: continue
        for i in range(4):
            for a, v in ((0x060189A8, 9), (0x060189A9, 0)): e.poke8(a, v)
        r = e.ram()[0x100000:0x200000]; k = r.find(b'\x03\x06\x74\x53')
        while k >= 0:
            if k >= 40 and r[k - 4:k - 2] == b'\x03\x06':
                p = r[k - 1] << 8 | 0; lo = r[k - 1] << 8 | r[k - 2] if 0 else (r[k - 2 + 1] << 8 | r[k - 2]); n = (lo - 0x90EC) / 20
                if 0 <= n < 45 and n == int(n): T[int(n)][(st, r[(k - 40 + 1) ^ 1])] += 1
            k = r.find(b'\x03\x06\x74\x53', k + 2)
    print(st, 'ここまでの記録', sorted(T), flush=True)
for n in sorted(T):
    s = collections.Counter()
    for (st, v), c in T[n].items(): s[v] += c
    print('記録', n, '火花の番号', dict(s), '試作', SP[n], '合う' if set(map(str, s)) == {SP[n]} else '★ちがう')
