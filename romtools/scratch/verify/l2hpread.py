"""検証 346：レイノス2 の敵の処理のうち、自分の耐久（r11＋20）を「0 以下か」以外の比べ方で読む所（プ）。/tmp/d1〜d7.txt（逆アセンブル）を使う。"""
import re, collections
R = collections.defaultdict(list)
for m in range(1, 8):
    T = [l.rstrip() for l in open('/tmp/d%d.txt' % m)]
    for i, l in enumerate(T):
        if 'mov.w @(20,r11),r0' not in l: continue
        w = ' | '.join(x[10:].split(';')[0].strip() for x in T[i + 1:i + 7])
        if re.search(r'cmp/p[lz] r0', ' | '.join(w.split(' | ')[:2])): continue
        R[w].append('%d:%s' % (m, l[:8]))
for w, a in R.items(): print(a[:8], len(a), w)
