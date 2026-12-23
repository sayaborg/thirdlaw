# ヴァルケン：場面の始めの処理（$80:9D60〜$A0FF、RTL で区切る）が呼ぶ先を並べ、番地が文書と src に有るかを付ける（検証 476 章）。使い方：python3 vsceneinit.py
import re, glob, subprocess
T = '\n'.join(open(f, encoding='utf8').read() for f in glob.glob('docs/handoff/*.md') + glob.glob('docs/*.md')).upper(); C = '\n'.join(open(f, encoding='utf8').read() for f in glob.glob('src/*.js')).upper()
o = subprocess.run(['python3', 'romtools/dis65816.py', '80', '9D60', '420', 'go'], capture_output=True, text=True).stdout.splitlines(); cur = []; top = None
for l in o:
    a = l.split()[0]; top = top or a; m = re.search(r'JSL \$(\w\w)(\w{4})|JSR \$(\w{4})|LDA #\$(9\w{3})|COP #\$(\w\w)', l)
    if m:
        if m[1]: k = m[2]; cur.append('%s:%s%s%s' % (m[1], k, '' if k in T else '【文書に無い】', '' if k in C else '－'))
        elif m[3]: cur.append('80:%s' % m[3] + ('' if m[3] in T else '【文書に無い】'))
        elif m[4]: cur.append('表%s' % m[4])
        else: cur.append('音%s' % m[5])
    if 'RTL' in l or 'RTS' in l: print(top, ' '.join(cur)); cur = []; top = None
