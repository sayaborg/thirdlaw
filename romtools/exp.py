import sys; from emu import *
def setup(w):
    e=Emu(w); st=open('st_v.bin' if w=='v' else 'st_l2.bin','rb').read(); e.load(st); return e,st
def pos_v(e):
    r=e.ram()[0x7e0000]; s=lambda a:int.from_bytes(r[a:a+2],'little',signed=True); return s(0x1bc),s(0x1be)
def series(e,pos,script):
    out=[]
    for keys,n in script:
        for _ in range(n): e.step(keys); out.append(pos(e))
    return np.array(out)
def show(name,a,col=0,per=30):
    d=np.diff(a[:,col]); print(name,'d%s:'%'xy'[col]); 
    for i in range(0,len(d),per): print('  f%3d '%i+''.join(('%2d'%v if v<=-1 else ' %d'%v) for v in d[i:i+per])+'  | sum %d'%d[i:i+per].sum())
if __name__=='__main__':
    e,st=setup('v')
    a=series(e,pos_v,[((),90)]); show('idle',a)
    e.load(st); e.run(300); st2=e.save(); a=series(e,pos_v,[((),60)]); show('idle after 300f',a)
    a=series(e,pos_v,[(('RIGHT',),90),((),60)]); show('walk R 90 then release 60',a)
    a=series(e,pos_v,[(('LEFT',),90),((),60)]); show('walk L 90 then release 60',a)
    open('st_v2.bin','wb').write(st2)
