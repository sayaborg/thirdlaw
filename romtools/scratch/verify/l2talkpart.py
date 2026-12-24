"""検証 570：レイノス2 の会話が出ている状態を全部拾い、その時の主記憶の台本から文を引いて、試作の組（text/leynos2_talk.json）のどれと同じかを見る。文そのものは出さない（組の名前と一致の数だけ）。
 python3 l2talkpart.py [進める f]"""
import sys, glob, json, os, collections; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import leynos2_faces as F
from saturn_emu import Sat
T = json.load(open('assets/original/text/leynos2_talk.json')); tx = json.load(open(F.LINES)); e = Sat(); e.run(2); w = e.peek16; seen = {}
N = int(sys.argv[1]) if len(sys.argv) > 1 else 240
def rd(): m = b''.join(e.peekL16(p).to_bytes(2, 'big') for p in range(0x200000, 0x300000, 2)); return lambda a, n: m[a - 0x200000:a - 0x200000 + n]
for p in sorted(glob.glob('/home/claude/rom/saturn_save/l2_*.st')):
    st = os.path.basename(p)[3:-3]; e.load(open(p, 'rb').read()); e.run(1); last = None
    for f in range(0, N, 8):
        t = w(0x06018A58); k = t >> 8
        if k and k != last:
            last = k
            try: pg = F.scripts(rd(), tx, {}).get(k)
            except Exception as x: print(st, 'f', f, '番号', k, '台本が読めない', type(x).__name__); continue
            if not pg: print(st, 'f', f, '番号', k, '頁なし'); continue
            s = [q['text'] for q in pg]; hit = [a for a, b in T.items() if str(k) in b and [q['text'] for q in b[str(k)]] == s]; key = (k, tuple(hit), all(s))
            m = [c for c in st.replace('5b', '5').replace('5c', '5').split('_') if c[0] == 'm' and c[1:].isdigit()]; seen.setdefault((m[0] if m else '?',) + key, []).append(st + ':%d' % f)
        e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 188); e.step(['START'] if False else []); e.run(7)
for (m, k, hit, ok), v in sorted(seen.items(), key=str): print(m, '会話', k, '同じ文の組', list(hit) or 'なし', '読めない行' if not ok else '', len(v), v[:4])
