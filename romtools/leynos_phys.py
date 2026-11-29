# レイノス（MD）：自機の歩き・停止・ジャンプを実測する。値はプログラム（$1BEE〜$2078）と比べる
from leynos_lu import *
import sys
st=open(sys.argv[1] if len(sys.argv)>1 else 'st_boot_22.bin','rb').read()
P=0xb030
def snap():
    m=mem(); return dict(h=w16(m,P),x=l32(m,P+0xc)/65536,y=l32(m,P+8)/65536,vx=s32(l32(m,P+0x1e))/65536,vy=s32(l32(m,P+0x22))/65536,sc=w16(m,0x8058),fuel=s16(w16(m,0xb722)))
e.load(st); e.run(30)
m=mem(); print('重力 %X  噴射の残り %d  武器の枠 %s'%(l32(m,0xb71e),w16(m,0xb722),[w16(m,0xd056+2*i) for i in range(6)]))
r=[]
for i in range(40): e.step(['RIGHT']); r.append(snap()['vx'])
print('歩き vx', [round(v,3) for v in r[:10]], '…', r[-1])
r=[]
for i in range(18): e.step(); r.append(snap()['vx'])
print('停止 vx', [round(v,3) for v in r])
for hold in (1,90):
    e.load(st); e.run(30); out=[]
    for i in range(60):
        e.step(['B'] if i<hold else []); s=snap(); out.append((i,'%04X'%s['h'],round(s['vy'],4)))
    print('ジャンプ（B を %d フレーム）'%hold, out[:10], out[30])
