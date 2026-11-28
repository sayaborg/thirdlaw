from emu import *; from mdgfx import *
e=Emu('l'); st0=open('st_l3.bin','rb').read()
def s10(v): v&=0x3ff; return v-1024 if v>=512 else v
def pos(st=None):
    st=st or e.save(); P=parse(st); sp=[s for s in sprites(P,True) if s['w']==3 and s['h']==4]
    ht=(P['reg'][13]&0x3f)<<10; hs=s10(w16(P,ht,True)); vs=st[V0+0x10080]|(st[V0+0x10081]<<8); vs=s10(vs)
    if not sp: return None
    return (sp[0]['x']-hs, sp[0]['y']+vs)
def run(name,script,what='x',step=1):
    e.load(st0); e.run(2); out=[]
    for keys,n in script:
        for _ in range(n): e.step(keys); out.append(pos())
    out=[o for o in out if o]; x0,y0=out[0]
    for c in what: print(name,c+':',' '.join(str(o['xy'.index(c)]-(x0,y0)['xy'.index(c)]) for o in out[::step]))
if __name__=='__main__':
    run('R90 rel40',[(('RIGHT',),90),((),40)])
    run('tapR1',[(('RIGHT',),1),((),30)])
    run('L60 rel 30',[(('LEFT',),60),((),30)])
    run('B tap2',[(('B',),2),((),60)],'y')
    run('B hold20',[(('B',),20),((),70)],'y')
    run('B hold120',[(('B',),120),((),80)],'y',2)
    run('B+R 60',[(('B','RIGHT'),60),(('RIGHT',),60)],'xy',2)
    run('C hold 40',[(('C',),40),((),20)],'xy',2)
    run('A hold 40',[(('A',),40),((),20)],'xy',2)
