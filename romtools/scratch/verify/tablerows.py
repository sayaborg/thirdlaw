"""検証 551：記録の「原作｜試作」の列を持つ表から、違いと書いていないのに数が違う行を拾う。python3 tablerows.py [始めの章] [終わりの章] [文書の道]"""
import re, sys
L = open(sys.argv[3] if len(sys.argv) > 3 else 'docs/handoff/verify-20261216.md').read().split('\n'); a, b = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (1, 999)
cells = lambda l: [c.strip() for c in re.split(r'(?<!\\)\|', l.strip().strip('|'))]
num = lambda s: re.findall(r'\d+(?:\.\d+)?', re.sub(r'`[^`]*`|検証 ?\d+|試作 ?\d+|〔[^〕]*〕|\$[0-9A-F]+', '', s))
body = {}; k = 0
for l in L:
    m = re.match(r'## (\d+)', l); k = int(m[1]) if m else k
    if not l.startswith('|'): body[k] = body.get(k, '') + l
# 行の頭の言葉（2 文字以上の漢字・かな・英数の並び）が、同じ章の表の外に出てくるか
def told(sec, r): w = [x for x in re.findall(r'[一-龥ァ-ヶー]{2,}|[A-Za-z][A-Za-z0-9.-]{2,}', re.sub(r'`[^`]*`', '', r))]; return any(x in body.get(sec, '') for x in w[:3])
sec = 0; i = 0; n = t = 0
while i < len(L):
    m = re.match(r'## (\d+)', L[i]); sec = int(m[1]) if m else sec
    if L[i].startswith('|') and i + 1 < len(L) and re.match(r'\|[\s:|-]+$', L[i + 1]):
        H = cells(L[i]); p = [k for k, c in enumerate(H) if '試作' in c]; o = [k for k, c in enumerate(H) if re.search('原作|実機|実（|プ（|ヴァルケン|レイノス', c) and '試作' not in c]; j = i + 2
        while j < len(L) and L[j].startswith('|'):
            c = cells(L[j])
            if p and o and len(c) == len(H) and a <= sec <= b:
                t += 1; P = ' '.join(c[k] for k in p); O = ' '.join(c[k] for k in o); r = L[j]
                if not re.search('合う|同じ|違う|違い|入っ|入れ|直し|決定|【案】|訂正|答え|わざと', r) and set(num(P)) != set(num(O)) and num(P) and num(O) and not told(sec, c[0]): n += 1; print(j + 1, sec, r[:230])
            j += 1
        i = j; continue
    i += 1
print('表の行', t, '拾った行', n)
