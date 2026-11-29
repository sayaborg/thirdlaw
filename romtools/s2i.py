from inject import *
import json,sys,math
k=json.load(open('scenes/kinds.json'))
base=open('st_stage2_fly.bin','rb').read()
def s32(r,lo,hi):
    v=rd16(r,hi)*65536+rd16(r,lo); return (v-2**32 if v>=2**31 else v)/65536
def s16(v): return v-65536 if v>=32768 else v
def trace(kind,ti,pos,ppos,n=420,label=''):
    t=k[str(kind)]['templates'][ti]['tpl']
    e.load(base); r=R()
    slot=[s for s in range(0x1578,0x17bc,0x3a) if rd16(r,s)==0][0]
    inject(slot,t,pos[0],pos[1],{})
    print('== kind %02X %s 置いた場所 %s 自機 %s'%(kind,label,pos,ppos))
    lasth=None; shots={}; ims=[]; seg=None; segs=[]
    for f in range(n):
        w16(0x14ec,ppos[0]); w16(0x14f0,ppos[1]); w16(0x14d4,256)
        e.step([]); r=R()
        h=rd16(r,slot)
        if h==0: print('  f%d 消えた'%f); break
        x,y=s16(rd16(r,slot+0x22)),s16(rd16(r,slot+0x26)); vx,vy=s32(r,slot+0x18,slot+0x1a),s32(r,slot+0x1c,slot+0x1e)
        if h!=lasth:
            print('  f%3d 処理 %04X  位置(%d,%d) 速度(%.2f,%.2f) +2A..+38: %s'%(f,h,x,y,vx,vy,' '.join('%04X'%rd16(r,slot+o) for o in range(0x28,0x3a,2)))); lasth=h
        elif f%30==0: print('  f%3d          位置(%d,%d) 速度(%.2f,%.2f)'%(f,x,y,vx,vy))
        for s in range(0x1286,0x14ca,0x3a):
            hs=rd16(r,s)
            if hs and shots.get(s)!=hs:
                sx,sy=s16(rd16(r,s+0x22)),s16(rd16(r,s+0x26))
                if abs(sx-x)<60 and abs(sy-y)<60:
                    svx,svy=s32(r,s+0x18,s+0x1a),s32(r,s+0x1c,s+0x1e)
                    print('     f%3d 弾 処理 %04X 位置(%d,%d) 速度(%.2f,%.2f) 速さ %.2f 自機への向き(%d,%d) +0A=%d +2A..: %s'%(f,hs,sx,sy,svx,svy,math.hypot(svx,svy),ppos[0]-x,ppos[1]-y,rd16(r,s+0xa),' '.join('%04X'%rd16(r,s+o) for o in range(0x28,0x32,2))))
            shots[s]=hs
        if f in (10,60,120,180,240,300): ims.append(e.img().convert('RGB'))
    return ims
allims=[]
K=int(sys.argv[1],16)
allims+=trace(K,0,(230,100),(60,112),label='自機は左中央')
allims+=trace(K,0,(230,60),(120,180),label='自機は左下')
S=Image.new('RGB',(256*6,224*2))
for i,sc in enumerate(allims[:12]): S.paste(sc,((i%6)*256,(i//6)*224))
S.save('/tmp/s2i_%02X.png'%K)
