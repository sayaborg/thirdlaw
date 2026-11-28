from exp import *
e,_=setup('v'); st=open('st_v2.bin','rb').read()
def run(name,script,xy='xy',per=40):
    e.load(st); a=series(e,pos_v,[((),2)]+script)
    for c in xy:
        ci='xy'.index(c); v=a[:,ci]-a[0,ci]
        print(name,c+':',' '.join(str(int(t)) for t in v[::1]) if len(v)<=130 else ' '.join(str(int(t)) for t in v[::2]))
    return a
run('walkL120+rel40',[(('LEFT',),120),((),40)],'x')
run('tapL 1f',[(('LEFT',),1),((),40)],'x')
run('tapL 10f',[(('LEFT',),10),((),40)],'x')
run('jump tap2',[(('B',),2),((),70)],'y')
run('jump hold12',[(('B',),12),((),80)],'y')
run('jump hold90',[(('B',),90),((),30)],'y')
run('jump hold200',[(('B',),200),((),10)],'y')
run('dash A+L 60 rel 40',[(('A','LEFT'),60),((),40)],'x')
run('dash A only 60',[(('A',),60),((),40)],'x')
run('fire Y 60',[(('Y',),60)],'x')
run('jump+L',[(('B','LEFT'),30),(('LEFT',),60)],'xy')
