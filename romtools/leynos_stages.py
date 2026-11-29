# レイノス（MD）：面を直接始める道具。プレイ中の状態で、仕事の番地（$8000）を面の準備の処理に書きかえる。状態ファイルは assets/original/romdata/states/leynos/ に置く（台本は同じフォルダから読む書き方なので、使うときに場所を合わせる）。
# 面を選んで始める：起動の途中の状態から、面の番号（$FFE6）を毎フレーム書きこみながら進める。面の設定（$805A）がその番号になったら成功。
import sys
from emu import *
import numpy as np
def mem(e):
    a=np.frombuffer(e.ram()[16711680],np.uint8); b=np.empty_like(a); b[0::2]=a[1::2]; b[1::2]=a[0::2]; return b
w16=lambda m,a:int(m[a])<<8|int(m[a+1])
def poke16(e,addr,v): e.data.memory.assign(0xFF0000+addr,'|u1',(v>>8)&255); e.data.memory.assign(0xFF0000+addr+1,'|u1',v&255)
E_=None
def start(n, base='st_boot_5.bin', maxf=4000):
    global E_
    if E_ is None: E_=Emu('l')
    e=E_; e.load(open(base,'rb').read()); e.run(1)
    for f in range(maxf):
        m=mem(e)
        if w16(m,0x805A)==n and w16(m,0x8000+2)!=0 and (w16(m,0x8000)<<16|w16(m,0x8002)) in MAIN: return e,f
        poke16(e,0xFFE6,n)
        e.step(['START'] if f%100<4 else ['C'] if f%100 in (50,51,52,53) else [])
    return e,-1
MAIN={0xEA42,0xEA4A,0xEA56,0xEA92,0xEAB2,0xEAC2,0xEACE,0xEADA,0xEAEA,0xEAF6,0xEAFE,0xEB0E,0xEB1A,0xEB2A,0xEB3A,0xED68}
SETUP=[0xEB88,0xEC2C,0xECCE,0xED78,0xEF4A,0xEFEA,0xF140,0xF21C]
def jump(n, base='st_boot_22.bin', maxf=3000):
    global E_
    if E_ is None: E_=Emu('l')
    e=E_; e.load(open(base,'rb').read()); e.run(2)
    poke16(e,0xFFE6,n); poke16(e,0x8000,0); poke16(e,0x8002,SETUP[n])
    for f in range(maxf):
        m=mem(e)
        if w16(m,0x805A)==n and (w16(m,0x8000)<<16|w16(m,0x8002)) in MAIN and f>30: return e,f
        e.step(['C'] if f%40<3 else [])
    return e,-1
if __name__=='__main__':
    ims=[]
    for n in range(1,8):
        e,f=jump(n); m=mem(e)
        print('面',n+1,'始まるまで',f,'仕事 %X'%(w16(m,0x8000)<<16|w16(m,0x8002)),'画面の位置',w16(m,0xF096),w16(m,0xF098),'重力 %X'%(w16(m,0xB71E)<<16|w16(m,0xB720)),'くじ %X'%w16(m,0xF0BA),'自機',w16(m,0xB03C),w16(m,0xB038))
        if f>=0:
            open('st_stage%d.bin'%(n+1),'wb').write(e.save()); e.run(200); ims.append(e.img())
        else: ims.append(e.img())
    sheet(ims,4,'/tmp/view/stages.png',1)
