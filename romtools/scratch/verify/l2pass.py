# レイノス2：材質 5 の床と、形 3 の薄い床を、下から抜けられるか（検証 316 章）
# 使い方：python3 romtools/scratch/verify/l2pass.py 状態 横 床の縦 [床より下 px] [拍] [押すキー。既定 A。例 DOWN,A]
# 自機の世界の位置＝$060189FC（横 32 ビット）・$06018A00（縦 32 ビット）（1/16 px）。地図の px＝位置＋1024
# 横・縦は地図の座標（＋1024 の前）。限界を広げ、床の下（または上）に置き、A を押し続けて縦を出す。
import sys; sys.path[:0]=['romtools','romtools/scratch/verify']
import leynos2_weapon_fire as W
e=W.e; st,x,y=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); d=int(sys.argv[4]) if len(sys.argv)>4 else 60; n=int(sys.argv[5]) if len(sys.argv)>5 else 240
P=0x06018960
def w16(a,v): e.poke8(a,v>>8&255); e.poke8(a+1,v&255)
def w32(a,v): w16(a,v>>16); w16(a+2,v)
W.load(st)
# 地形は主記憶の窓 $060FB800（128×64 ます、送りに合わせて書き足す）から引かれる。運んだ先のますは窓に無いので、当たりの地図から同じ並びで書く
import json,zlib,base64
c=json.load(open('assets/original/romdata/leynos2/col.json'))[st.split('_m')[1][0]]; z=zlib.decompress(base64.b64decode(c['z']))
def window():
    cx,cy=(x+1024)//16,(y+1024)//16
    for ty in range(cy-26,cy+27):
        for tx in range(cx-3,cx+4):
            i=2*((ty%c['h'])*c['w']+tx%c['w']); a=0x060FB800+((ty&63)*128+(tx&127))*2; e.poke8(a,z[i]); e.poke8(a+1,z[i+1])
    w32(0x0602F998,max(0,x)); w32(0x0602F99C,max(0,y+1024-550))   # 窓の左上（地図の px＝位置＋1024。自機が窓の中ほどに来る、原作と同じずらし方）
KEY=(sys.argv[6] if len(sys.argv)>6 else 'A').split(',')
out=[]; O=0x06018968
r32=lambda a: (lambda v:v-(1<<32) if v>>31 else v)(e.peek16(a)<<16|e.peek16(a+2))
wy=lambda:(r32(P+0xA0)+W.s16(e.peek16(O+26)))/16
wx=lambda:(r32(P+0x9C)+W.s16(e.peek16(O+24)))/16
for f in range(n):
    for i,v in enumerate((-1000,12000,-1000,12000)): w32(0x060202E0+4*i,(v+1024)*16 if v>-1024 else 0)
    w32(P+0x9C,x*16-W.s16(e.peek16(O+24)))   # 横は毎拍そろえる
    if f<40: w16(O+10,0); w32(P+0xA0,(y+d)*16-W.s16(e.peek16(O+26)))
    if f%4==0: window()
    w16(0x060189A8,560); e.step(KEY if f>40 and f<n*2//3 else [])
    if f%8==0 and f>=40: out.append(round(wy()-y,1))
print(st,'横',round(wx()),'床',(x,y),'床から見た縦（下が＋）',out)
