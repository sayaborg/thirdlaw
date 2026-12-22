"""検証 351：レイノス2 で乱数（$06003400 を呼び gbr＋0 を読む所）を引く所を、全任務と共通部分から拾い、あとの数命令（何でかけて何に入れるか）を並べる。同じ形（番地を除いた命令の並び）は 1 つにまとめる。
 python3 l2randscan.py [出す命令の数]   （/tmp/d1〜d7.txt・/tmp/core.txt＝sh2dis.py の出力）"""
import re, sys, glob, collections
N = int(sys.argv[1]) if len(sys.argv) > 1 else 14; G = collections.OrderedDict(); T = collections.Counter()
for tag, f in [('共', '/tmp/core.txt')] + [('m%d' % i, '/tmp/d%d.txt' % i) for i in range(1, 8)]:
    L = []
    for l in open(f):
        m = re.match(r'\s*([0-9A-Fa-f]{8})[:\s]+(.*)', l)
        if m: L.append((int(m[1], 16), re.sub(r'\s+', ' ', m[2]).strip()))
    for i, (a, t) in enumerate(L):
        if '=0x06003400' not in t: continue
        T[tag] += 1; reg = re.search(r',(r\d+)', t)[1]; j = i + 1
        while j < i + 8 and ('jsr @' + reg) not in L[j][1]: j += 1
        seq = [q[1] for q in L[j + 1:j + 1 + N]]; key = ' | '.join(re.sub(r'0x60[0-9a-f]{5}( ;)?', '#', s) for s in seq[:8]); G.setdefault(key, []).append((tag, a, L[max(0, i - 3):i], seq))
print('引く所', dict(T), '形', len(G))
for k, v in G.items(): print(len(v), ' '.join('%s:%X' % (t, a) for t, a, _, _ in v[:7]), '‖', ' | '.join(v[0][3]))
