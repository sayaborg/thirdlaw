import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); st=open('/home/claude/rom/saturn_save/l2_run_m1_12000.st','rb').read()
def L(a): return e.peek16(a)<<16|e.peek16(a+2)
def objs():
    o={}
    for n in range(160):
        b=0x06018824+n*120; h=L(b+4)
        if h: o[n]=(h, e.peek16(b+0x20), e.peek16(b+0x22))
    return o
for keys in (['R'],[]):
    e.load(st); e.run(2); sh=e.peek16(0x060FB6C8); hp=e.peek16(0x060189A8); prev=objs(); res={}
    for f in range(1200):
        e.step(keys); cur=objs(); s2=e.peek16(0x060FB6C8); h2=e.peek16(0x060189A8)
        gone=[prev[n][0] for n in prev if n not in cur or cur[n][0]!=prev[n][0]]
        if s2<sh: k=('sh',sh-s2,tuple(sorted(set('%08X'%g for g in gone)))); res[k]=res.get(k,0)+1
        if h2<hp: k=('hp',hp-h2,tuple(sorted(set('%08X'%g for g in gone)))); res[k]=res.get(k,0)+1
        sh,hp,prev=s2,h2,cur
    print(keys); [print(' ',k,v) for k,v in sorted(res.items(),key=str)]
