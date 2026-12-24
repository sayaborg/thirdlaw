"""検証 586：src で「書く所はあるが、読む所が無い」欄と、どこからも呼ばれない関数、使われない絵・音の名前を拾う。
欄の名前だけで見る（別の物が同じ名前の欄を読んでいれば拾えない）。 python3 deadfields.py"""
import re, glob, json, collections, os
F = sorted(glob.glob('src/*.js')) + ['src/page.html']; T = {}
def strip(s):   # 注を消す（文字列は残す）
    return re.sub(r"('(?:\\.|[^'\\\n])*'|\"(?:\\.|[^\"\\\n])*\"|`(?:\\.|[^`\\])*`)|/\*.*?\*/|(?<![:\\])//[^\n]*", lambda m: m.group(1) or '', s, flags=re.S)
for p in F: T[p] = strip(open(p, encoding='utf8').read())
A = '\n'.join(T.values()); W = collections.Counter(); at = collections.defaultdict(set); R = collections.Counter(); I = r'[A-Za-z_$][\w$]*'
for p, s in T.items():
    n = [0]; [n.append(m.end()) for m in re.finditer('\n', s)]
    import bisect
    ln = lambda i: bisect.bisect(n, i)
    for m in re.finditer(r'(?<=[{,])\s*(' + I + r')\s*:(?!:)', s): W[m[1]] += 1; at[m[1]].add(p[4:])
    for m in re.finditer(r'\.(' + I + r')\s*=(?![=>])', s): W[m[1]] += 1; at[m[1]].add(p[4:])
    for m in re.finditer(r'\.(' + I + r')(?!\s*=(?![=>]))(?![\w$])', s): R[m[1]] += 1
    for m in re.finditer(r'\{([^{}();]*)\}\s*(?:=(?!=)|\)\s*=>|of\b|,)', s):   # 分けて受けるもの
        for q in re.findall(I, m[1]): R[q] += 1
    for m in re.finditer(r"\[\s*'(" + I + r")'\s*\]|'(" + I + r")' in |'(" + I + r")'", s): R[m[1] or m[2] or m[3]] += 1
print('== 書くだけの欄'); 
for k in sorted(W):
    if not R[k]: print(k, W[k], ','.join(sorted(at[k])))
print('== 名前が 1 度しか出ない関数・表')
for m in re.finditer(r'\b(?:const|let|function)\s+(' + I + r')', A):
    if len(re.findall(r'(?<![\w$])' + re.escape(m[1]) + r'(?![\w$])', A)) == 1: print(m[1], end=' ')
print()
