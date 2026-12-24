"""検証 588：レイノス2 の種類の名前で引く表（src/l2scene.js の { r1: …, r3: … } の形）と、同じ処理を使う種類の組（r3 と r4、r1 と r1b など）の片方だけが載っている所を並べる。 python3 kindkeys.py"""
import re
s = open('src/l2scene.js', encoding='utf8').read(); s = re.sub(r'/\*.*?\*/', lambda m: re.sub(r'[^\n]', '', m[0]), s, flags=re.S); s = re.sub(r'(?<!:)//[^\n]*', '', s)
K = set('r1 r1b r1u r2 r3 r4 r5 gate r6 r7 r9 r11 d4 d5 r14 r15 r16 r18 r19 r21 r22 r25 r26 r28 r31 r32 r33 r3b r4b r16b msl'.split()); PAIR = [('r3', 'r4'), ('r1', 'r1b'), ('r1', 'r1u'), ('r3b', 'r4b'), ('r25', 'r26')]
for m in re.finditer(r'\{', s):
    d = 0; i = m.start(); keys = []; j = i
    while j < len(s):
        c = s[j]
        if c in '{[(': d += 1
        elif c in '}])':
            d -= 1
            if d == 0: break
        elif d == 1:
            q = re.match(r"\s*'?(\w+)'?\s*:", s[j:]) if s[j - 1] in '{,' or s[j - 1].isspace() and s[:j].rstrip()[-1:] in '{,' else None
            if q: keys.append(q[1]); j += q.end() - 1
        j += 1
    ks = [k for k in keys if k in K]
    if len(ks) >= 2 or ks and any(p in ks for a in PAIR for p in a):
        miss = ['%s あり %s なし' % (a, b) for a, b in PAIR if a in ks and b not in ks] + ['%s あり %s なし' % (b, a) for a, b in PAIR if b in ks and a not in ks]
        n = s.count('\n', 0, i) + 1; nm = re.findall(r'(\w+)\s*[=:]\s*$', s[max(0, i - 40):i]); print(n, nm[-1] if nm else '?', ' '.join(ks), '｜', '、'.join(miss))
print('== 名前を直に比べる所'); 
for k in ('r3', 'r1', 'r9', 'r16'):
    for m in re.finditer(r"[=!]==? '%s'" % k, s): print(k, s.count('\n', 0, m.start()) + 1, s[max(0, m.start() - 50):m.end() + 40].replace('\n', ' '))
