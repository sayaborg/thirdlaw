from s3fly import *
import sys
def tele(x,y,W=2048,H=3040):
    cx=min(max(0,x-88),W-256); cy=min(max(0,y-112),H-224)
    for a in (0x1bc,0x1c0,0x19cc): w16(a,cx)
    for a in (0x1be,0x1c2,0x19ce): w16(a,cy)
    w16(0x14ec,x-cx); w16(0x1952,x-cx); w16(0x14f0,y-cy); w16(0x1954,y-cy)
def hold(x,y,n,log=None,keys=lambda f:[],shots=None,fix=True):
    for f in range(n):
        if fix: tele(x,y); wv(0x14ca+0x18,0); wv(0x14ca+0x1c,0)
        w16(0x14d4,256); e.step(keys(f)); r=R()
        if log: log.tick(r)
        if shots is not None and f%shots[0]==0: shots[1].append(e.img().convert('RGB'))
if __name__=='__main__':
    e.load(open('st_s3_in.bin','rb').read())
    x,y=int(sys.argv[1]),int(sys.argv[2]); L=Log(); ims=[]
    hold(x,y,int(sys.argv[3]) if len(sys.argv)>3 else 240,log=L,shots=(40,ims))
    r=R(); print('cam',rd16(r,0x1bc),rd16(r,0x1be),'自機',ppos(r),'%04X'%rd16(r,0x14ca),'場面',r[0x19d0],'次の配置',[rd16(r,0xdea0+i) for i in range(0,8,2)])
    sheet(ims,'/tmp/s3n.png',cols=6,scale=1)
