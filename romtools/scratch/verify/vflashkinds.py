"""検証 568：ヴァルケンの敵の枠（$1578〜$17BC）の、画面の中にいる物ごとに、撃たれた数え ＋14 に 10 を書き、光らせる処理 $82:8000 が数えを減らすか（減れば黄色く光る）を見る。
 python3 vflashkinds.py 番号 分ける数（状態を分けて並行に回す）"""
import sys, struct, glob, os, collections; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); R = {}; Y = {}; L = sorted(glob.glob('assets/original/romdata/states/*.bin'))[int(sys.argv[1])::int(sys.argv[2])]; A = e.data.memory
for p in L:
    st = os.path.basename(p)[:-4]
    try: e.load(open(p, 'rb').read())
    except Exception: continue
    done = set()
    for r in range(8):
        e.step(['RIGHT'] if r % 2 else []); m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]
        T = [(s, W(s)) for s in range(0x1578, 0x17BC, 0x3A) if W(s) >= 0x8000 and 16 <= W(s + 0x22) < 240 and 16 <= W(s + 0x26) < 208 and m[s + 2] == 0x83 and m[s + 3] == 0x82]
        for s, h in T: A.assign(0x7E0000 + s + 0x14, '<u2', 10)
        q = {}; X = {}
        for f in range(20):
            A.assign(0x7E14D4, '<u2', 200); e.step(['RIGHT'] if r % 2 else []); m = bytes(e.ram()[0x7E0000])
            for s, h in T:
                if W(s) == h: q.setdefault((s, h), []).append(W(s + 0x14)); X[s, h] = (W(s + 0x0A), W(s + 8))
        for (s, h), v in q.items():
            if len(v) >= 12: R.setdefault('%04X' % h, collections.Counter())[('光る' if v[-1] == 0 and v[0] in (9, 10) else '光らない' if len(set(v)) == 1 else 'ほか%s' % v[:12], X[s, h][0] > 0)] += 1; Y.setdefault('%04X' % h, set()).add('%d/%04X' % X[s, h]); R['%04X' % h][st] += 0
        e.run(25) if hasattr(e, 'run') else [e.step([]) for _ in range(25)]
for h, c in sorted(R.items()): print(h, {('%s%s' % (k[0], '' if k[1] else '（耐久 0）') if isinstance(k, tuple) else k): v for k, v in c.items() if v}, [k for k in c if isinstance(k, str)][:3], '耐久/箱', sorted(Y[h])[:5], sep='\t')
