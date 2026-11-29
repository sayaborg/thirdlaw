# 撃って壊す：自機を的の左に置いて右へ撃ち続ける（耐久力は書き換えない）。時計を止めたいときは freeze に値を渡す
from sv import *
import s3path
def spots(tx,ty,dys=(35,24,12,0,-12)):
    out=[]
    for dy in dys:
        for dx in (56,-56,72,-72,88,-88,104,-104):
            x,y=tx+dx,ty+dy
            if s3path.free(x//8,y//8) and s3path.free((x+8)//8,y//8) and s3path.free(x//8,(y-8)//8): out.append((dx,dy))
    return out
def shoot_at(tx,ty,n=600,freeze=None,targets=None,log=True,key='Y',maxtry=5):
    st0=e.save()
    for dx,dy in spots(tx,ty)[:maxtry]:
        e.load(st0); r=_shoot(tx,ty,n,dx,dy,freeze,targets,log,key)
        if r!=-3: return r
    print('   立てる所がない',(tx,ty)); e.load(st0); return -2
def _shoot(tx,ty,n,dx,dy,freeze,targets,log,key):
    extra=('LEFT',) if dx>0 else ('RIGHT',)
    x,y=tx+dx,ty+dy; hp0={}
    for f in range(n):
        r=R(); cx,cy=rd16(r,0x1bc),s16(rd16(r,0x1be)); w16(0x14ec,(x-cx)&0xffff); w16(0x14f0,(y-cy)&0xffff); wv(0x14ca+0x18,0); wv(0x14ca+0x1c,0); w16(0x14d4,256)
        if freeze is not None: w16(0x19c2,freeze)
        e.step([key]+list(extra) if f%2==0 or key!='B' else list(extra)); r=R(); cx,cy=rd16(r,0x1bc),s16(rd16(r,0x1be))
        near=[(sl,rd16(r,sl),s16(rd16(r,sl+0xa)),cx+s16(rd16(r,sl+0x22)),cy+s16(rd16(r,sl+0x26))) for sl in slots(r)]
        near=[q for q in near if abs(q[3]-tx)<40 and abs(q[4]-ty)<60 and (targets is None or q[1] in targets)]
        if rd16(r,0x14ca)==0:
            if log: print('   自機が消えた f',f,'位置',(x,y)); 
            return -3
        if f==30 and log: print('   立った所',(x,y),'的',[('%04X'%q[1],q[2],q[3],q[4]) for q in near])
        for q in near: hp0.setdefault(q[0],q[2])
        if f>40 and not [q for q in near if q[2]>0]: 
            if log: print('   壊れた f',f,'始めの耐久力',list(hp0.values())); return f
    if log: print('   壊れない',[('%04X'%q[1],q[2]) for q in near],'始め',list(hp0.values()))
    return -1
