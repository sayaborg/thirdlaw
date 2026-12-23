# レイノス2：l2child.py の一覧（枠に入れる処理）を、試作（src・tools）と文書の番地と突き合わせ、試作に番地の無い物を出す（検証 450.2）。使い方：python3 l2child.py > 一覧; python3 l2childsrc.py 一覧
import sys, re, glob
S = ''.join(open(f).read() for f in glob.glob('src/*.js') + glob.glob('tools/*.py')).upper(); D = [(f, l) for f in sorted(glob.glob('docs/handoff/*.md')) for l in open(f)]
for l in open(sys.argv[1]):
    m = re.match(r'0(60[0-9A-F]{5}) (\d+)', l)
    if not m or m[1] in S: continue
    h = [(f, t) for f, t in D if m[1] in t.upper()]
    print(m[1], m[2], '文書', len(h), '｜', (h[-1][0][13:40] + ' ' + h[-1][1][max(0, h[-1][1].upper().find(m[1]) - 60):][:200].strip()) if h else '無し', '｜', l.split('｜')[1].strip()[:90])
