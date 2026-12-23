# 試作の入力の欄の点検（検証 443 章）：src/ が inp・o・pad から読む欄の名前と、測る道具・試験が GM.tick・step・play に渡す入力の欄の名前を比べ、読まれない欄を並べる
import re, glob
src = ''.join(open(f, encoding='utf8').read() for f in ['src/sim.js', 'src/game.js'])
read = set(re.findall(r'\b(?:inp|input|pad)\.([a-zA-Z]\w*)', src)) | set(k for g in re.findall(r'const \{([^}]*)\} = (?:inp|input)\b', src) for k in re.findall(r'\w+', g))
print('読む欄', sorted(read))
def args(t, i):   # ( の位置から、いちばん外の {…} を取り出す
    d = 0; out = []; s = None
    for j in range(i, min(i + 1500, len(t))):
        c = t[j]
        if c in '([{':
            d += 1
            if c == '{' and d == 2 and s is None: s = j
        elif c in ')]}':
            d -= 1
            if c == '}' and d == 1 and s is not None: out.append(t[s + 1:j]); s = None
            if d == 0: return out
    return out
for f in sorted(glob.glob('romtools/scratch/verify/*.js') + glob.glob('tests/*.js') + glob.glob('tools/*.js')):
    t = open(f, encoding='utf8').read(); bad = {}
    for m in re.finditer(r'\b(?:GM\.tick|A\.step|S\.step|\bstep|\btick)\(', t):
        for a in args(t, m.end() - 1):
            for k in re.findall(r'(?:^|[,{])\s*(\w+)\s*(?=:|,|$)', re.sub(r'\([^()]*\)', '', a)):
                if k not in read and not k.isdigit(): bad[k] = bad.get(k, 0) + 1
    if bad: print(f, bad)
