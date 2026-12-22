"""試作 417：遠くの景色（NBG0）の送りと拡大の値を、画面の中心（$0602F954・$0602F958）と並べて見る。引数：状態の名前"""
import sys;sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
from leynos2_vdp2 import regs
import numpy as np
e=Sat();e.run(2)
L32=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
sg=lambda v:v-(1<<32) if v>>31 else v
for st in sys.argv[1:]:
    e.load(open('/home/claude/rom/saturn_save/'+st+'.st','rb').read());out=[]
    for f in range(900):
        e.poke8(0x060189A8,2);e.poke8(0x060189A9,0xBC)
        k=(['START'] if e.peek16(0x06018A58)&0x200 and f%20<10 else [])+(['RIGHT'] if f<450 else ['LEFT'])+(['A','UP'] if f//60%2 else [])
        e.step(k)
        if f%10==0:
            r=regs(e.save());g=lambda a:int(r[a//2])
            out.append((sg(L32(0x0602F954))/16-1024,sg(L32(0x0602F958))/16-1024,(g(0x70)&0x7FF)+g(0x72)/65536,(g(0x74)&0x7FF)+g(0x76)/65536,(g(0x78)&7)+g(0x7A)/65536,(g(0x7C)&7)+g(0x7E)/65536))
    a=np.array(out);print(st);[print('  ',np.round(x,3).tolist()) for x in a[::9]]
    # 単位の戻り（2048 or 1024）を外して傾き
    def un(v,p=2048): 
        d=np.diff(v);d=(d+p/2)%p-p/2;return np.concatenate([[v[0]],v[0]+np.cumsum(d)])
    X=np.stack([a[:,0],1/1*(a[:,4]),np.ones(len(a))],1);
    for i,n in((0,'x'),(1,'y')):
        u=un(a[:,2+i]);A=np.stack([a[:,i],a[:,4+i],np.ones(len(a))],1);c,res,_,_=np.linalg.lstsq(A,u,rcond=None);print('  fit',n,np.round(c,4).tolist(),'max err',round(float(np.abs(A@c-u).max()),2),'range',a[:,i].min(),a[:,i].max(),'zoom',a[:,4+i].min(),a[:,4+i].max())
