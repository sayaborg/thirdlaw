# ヴァルケン：総当たり（round471・475 の vhandlers の出力）に出た処理のうち、番地が src・tools・docs のどこにも無い物を、多く出た順に並べる（検証 477 章）。使い方：python3 romtools/scratch/verify/vundoc.py
import re,glob
S='\n'.join(open(f,encoding='utf8').read() for f in glob.glob('src/*.js')+['src/page.html']+glob.glob('tools/*.py')+glob.glob('docs/handoff/*.md')).upper()
R={}
for f in glob.glob('docs/handoff/measure/verify-20261216/round47[15]/vhandlers*'):
    for l in open(f,encoding='utf8'):
        m=re.match(r'(8[24]):([0-9A-F]{4}) (\d+) (\[.*?\]) (\S+)',l)
        if m and m[2] not in S: R[m[2]]=(int(m[3]),m[4],m[5],m[1])
print(len(R))
for h,(n,sc,st,b) in sorted(R.items(),key=lambda x:-x[1][0]):
    print(h, n, '場面', sc, st)
