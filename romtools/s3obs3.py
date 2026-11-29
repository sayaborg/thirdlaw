from s3walk import *
def obs(n=400,every=40,img=None,keys=lambda f:[],holdpos=True,shotlimit=30,zoom=None,label='',god=True,only=None):
    print('==',label); lasth={}; shots={}; ns=0; ims=[]
    r=R(); X,Y=ppos(r)
    for f in range(n):
        r=R(); cx,cy=rd16(r,0x1bc),rd16(r,0x1be)
        if r[0x3ce]!=64: e.step(['START'] if f%30<4 else []); continue
        if holdpos:
            w16(0x14ec,X-cx); w16(0x14f0,Y-cy); wv(0x14ca+0x18,0); wv(0x14ca+0x1c,0)
        if god: w16(0x14d4,256)
        e.step(keys(f)); r=R(); cx,cy=rd16(r,0x1bc),rd16(r,0x1be); px,py=ppos(r)
        if rd16(r,0x14d4)!=256 and god: print('     f%3d 自機の耐久力 %+d'%(f,rd16(r,0x14d4)-256))
        for sl in range(0x1578,0x17bc,0x3a):
            h=rd16(r,sl)
            if not h:
                if lasth.get(sl): print('  f%3d %04X 消えた'%(f,sl)); lasth[sl]=0
                continue
            if only and h not in only and lasth.get(sl) is None: continue
            x,y=cx+s16(rd16(r,sl+0x22)),cy+s16(rd16(r,sl+0x26)); vx,vy=s32(r,sl+0x18,sl+0x1a),s32(r,sl+0x1c,sl+0x1e)
            if h!=lasth.get(sl):
                print('  f%3d %04X 処理 %04X 世界(%d,%d) 自機から(%d,%d) 速度(%.2f,%.2f) hp %d +0E=%04X +12=%d'%(f,sl,h,x,y,x-px,y-py,vx,vy,s16(rd16(r,sl+0xa)),rd16(r,sl+0xe),s16(rd16(r,sl+0x12)))); lasth[sl]=h
            elif every and f%every==0: print('  f%3d %04X          世界(%d,%d) 自機から(%d,%d) 速度(%.2f,%.2f) hp %d'%(f,sl,x,y,x-px,y-py,vx,vy,s16(rd16(r,sl+0xa))))
        for s in range(0x1286,0x14ca,0x3a):
            hs=rd16(r,s)
            if hs and shots.get(s)!=hs and ns<shotlimit:
                sx,sy=cx+s16(rd16(r,s+0x22)),cy+s16(rd16(r,s+0x26)); svx,svy=s32(r,s+0x18,s+0x1a),s32(r,s+0x1c,s+0x1e)
                print('     f%3d 弾 %04X 処理 %04X 世界(%d,%d) 自機から(%d,%d) 速度(%.2f,%.2f) 速さ %.2f 威力? %d'%(f,s,hs,sx,sy,sx-px,sy-py,svx,svy,math.hypot(svx,svy),s16(rd16(r,s+0xa)))); ns+=1
            shots[s]=hs
        if img and f%img==0:
            im=e.img().convert('RGB'); ims.append(im)
    return ims
if __name__=='__main__':
    e.load(open('st_s3_in.bin','rb').read())
    ims=obs(n=420,img=60,label='始点（種類 52）')
    sheet(ims,'/tmp/s3_52.png',cols=4,scale=1)
