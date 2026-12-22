"""検証 361：レイノス2 の物の処理が、自分の耐久（r11＋20。物の ＋1C）へ値を書く所を全部拾う（プ）。/tmp/d1〜d7.txt（逆アセンブル）を使う。直前 8 命令で r0 に入れた元も出す。"""
import re, collections
R = collections.defaultdict(list)
for m in range(1, 8):
    T = [l.rstrip() for l in open('/tmp/d%d.txt' % m)]
    for i, l in enumerate(T):
        if 'mov.w r0,@(20,r11)' not in l: continue
        src = '?'
        for j in range(i - 1, i - 9, -1):
            x = T[j][10:].strip()
            if re.search(r',r0($|\s)', x) or re.match(r'(add|sub|and|or) .*r0', x): src = x; break
        R[src].append('%d:%s' % (m, l[:8]))
for w, a in sorted(R.items(), key=lambda q: -len(q[1])): print(len(a), w, a[:14])
