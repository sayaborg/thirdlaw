# 検証の記録に残る【未】を全部拾い、同じ行の後ろに〔答え〕の無い物について、同じ番地が後の章に出ているかを添えて並べる（検証 425 章）
#  使い方：python3 romtools/scratch/verify/openitems.py [始めの章 [終わりの章]]
import re, sys
L = open('docs/handoff/verify-20261216.md').read().split('\n'); a, z = (int(x) for x in (sys.argv[1:3] + ['0', '9999'][len(sys.argv) - 1:])[:2])
ch = 0; C = []
for l in L:
    m = re.match(r'^##? (\d+)[. ．:：]', l); ch = int(m[1]) if m else ch; C.append(ch)
AD = re.compile(r'`(?:\$|[0-9A-F]{2}:)?\$?((?:[0-9A-F]{2}:)?[0-9A-F]{4,8})`'); where = {}
for i, l in enumerate(L):
    for x in set(AD.findall(l)): where.setdefault(x, []).append(i)
n = done = ref = 0   # ref：見出しや「〜の【未】」のように、ほかの章の【未】を指しているだけの所
REF = re.compile(r'(章|行|\.\d+|試作|上|回|注)[^。、（]{0,14}の?$')
for i, l in enumerate(L):
    for m in re.finditer('【未】', l):
        n += 1; rest = l[m.end():]; nx = rest.find('【未】'); seg = rest if nx < 0 else rest[:nx]
        if re.search(r'〔(答え|訂正|済み|追記|補足|注|検証 ?\d|\d+(\.\d+)? ?(章|で|：)|任務 2 の種類 18 は)', seg): done += 1; continue
        if l.startswith('#') or REF.search(l[:m.start()]) and not l[m.end():m.end() + 1] in ('。', '') or l[m.end():m.end() + 1] in ('」', 'の', '〕', 'は', 'を') or '残り【未】' in l: ref += 1; continue
        if not a <= C[i] <= z: continue
        s = l[max(0, m.start() - 95):m.end() + 75]; later = sorted({C[j] for x in AD.findall(s) for j in where[x] if C[j] > C[i]})
        print('%d:%d %s%s' % (C[i], i + 1, s.strip(), '  ⇒ 同じ番地 ' + ','.join(map(str, later[:8])) if later else ''))
print('【未】', n, 'うち答え・訂正つき', done, 'ほかの【未】を指すだけ', ref, '残り', n - done - ref)
