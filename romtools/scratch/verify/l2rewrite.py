"""検証 355：レイノス2 の任務ごとのコードで、物（r11）の耐久 ＋20・装甲 ＋22 に書く所と、その前の 8 命令で r0 に入る物を拾う。元の値を読んで足し引きする所は除く。 python3 l2rewrite.py 任務…"""
import re, sys
for n in sys.argv[1:]:
    L = [l.rstrip() for l in open('/tmp/d%s.txt' % n)]; seen = set()
    for i, l in enumerate(L):
        m = re.search(r'^([0-9A-F]{8})\s+mov\.w r0,@\((20|22),r11\)', l)
        if not m: continue
        src = [q for q in L[max(0, i - 8):i] if re.search(r',r0\b', q)]
        s = src[-1][10:].strip() if src else '?'
        if '@(20,r11)' in s or '@(22,r11)' in s: continue
        print('任務', n, m[1], '耐久' if m[2] == '20' else '装甲', '←', s)
