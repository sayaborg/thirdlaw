from s3fly import *
def observe(state,keep,n=700,pp=None,label='',every=30,quiet_shots=False,shotlimit=40,img=None,keys=lambda f:[]):
    e.load(state); print('==',label); lasth={}; shots={}; hp0=256; ns=0; ims=[]
    for f in range(n):
        r=R()
        for sl in range(0x1578,0x17bc,0x3a):
            if rd16(r,sl) and not keep(rd16(r,sl)): w16(sl,0)
        if rd16(r,0x14ca)==0x88e5: wv(0x14ca+0x18,0); wv(0x14ca+0x1c,0)
        w16(0x14d4,256); e.step(keys(f)); r=R(); cx,cy=rd16(r,0x1bc),rd16(r,0x1be); px,py=ppos(r)
        if rd16(r,0x14d4)!=256: print('     f%3d 自機の耐久力 %+d  自機の速度(%.2f,%.2f)'%(f,rd16(r,0x14d4)-256,s32(r,0x14ca+0x18,0x14ca+0x1a),s32(r,0x14ca+0x1c,0x14ca+0x1e)))
        for sl in range(0x1578,0x17bc,0x3a):
            h=rd16(r,sl)
            if not h: 
                if lasth.get(sl): print('  f%3d slot %04X 消えた'%(f,sl)); lasth[sl]=0
                continue
            x,y=cx+s16(rd16(r,sl+0x22)),cy+s16(rd16(r,sl+0x26)); vx,vy=s32(r,sl+0x18,sl+0x1a),s32(r,sl+0x1c,sl+0x1e)
            if h!=lasth.get(sl):
                print('  f%3d %04X 処理 %04X 世界(%d,%d) 自機から(%d,%d) 速度(%.2f,%.2f) hp %d +0E=%04X +12=%d +28..: %s'%(f,sl,h,x,y,x-px,y-py,vx,vy,s16(rd16(r,sl+0xa)),rd16(r,sl+0xe),s16(rd16(r,sl+0x12)),' '.join('%04X'%rd16(r,sl+o) for o in range(0x28,0x3a,2)))); lasth[sl]=h
            elif every and f%every==0: print('  f%3d %04X          世界(%d,%d) 自機から(%d,%d) 速度(%.2f,%.2f) +36,38=(%d,%d)'%(f,sl,x,y,x-px,y-py,vx,vy,s16(rd16(r,sl+0x36)),s16(rd16(r,sl+0x38))))
        for s in range(0x1286,0x14ca,0x3a):
            hs=rd16(r,s)
            if hs and shots.get(s)!=hs and ns<shotlimit and not quiet_shots:
                sx,sy=cx+s16(rd16(r,s+0x22)),cy+s16(rd16(r,s+0x26)); svx,svy=s32(r,s+0x18,s+0x1a),s32(r,s+0x1c,s+0x1e)
                print('     f%3d 弾 %04X 処理 %04X 世界(%d,%d) 自機から(%d,%d) 速度(%.2f,%.2f) 速さ %.2f +0A=%d +12=%d +2A..: %s'%(f,s,hs,sx,sy,sx-px,sy-py,svx,svy,math.hypot(svx,svy),s16(rd16(r,s+0xa)),s16(rd16(r,s+0x12)),' '.join('%04X'%rd16(r,s+o) for o in range(0x28,0x32,2)))); ns+=1
            shots[s]=hs
        if img and f%img==0: ims.append(e.img().convert('RGB'))
    return ims
if __name__=='__main__':
    ims=observe(open('st_sc02_15.bin','rb').read(),lambda h:h in (0xBDAC,0xBE2B),n=700,label='3E',img=100)
    sheet(ims,'/tmp/s3obs_3e.png')
