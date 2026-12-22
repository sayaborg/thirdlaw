# レイノス2：地面の材質で自機の速さと止まり方が変わるか（検証 364 章）。倍率の表は $060253B2（64 語、256 で等倍。任務ごとの元は表 $06025274[任務−1]）。
# 使い方：python3 romtools/scratch/verify/l2ground.py 状態 [横,縦（自機の座標の px）か -] [任務]
#   右を 100 f 押して離す・右＋R2（ダッシュ）を 100 f 押して離す、を「表のまま」と「表を全部 256」で行い、足もとの材質・最高速・止まるまでの f と px を出す。
import sys; sys.path[:0]=['romtools','romtools/scratch/verify']
import leynos2_weapon_fire as W, json, zlib, base64, os
H=int(os.environ.get("HOLD","100"))   # 押す f の数
e=W.e; st=sys.argv[1]; P=0x06018960; O=0x06018968; T=0x060253B2
at=tuple(map(int,sys.argv[2].split(','))) if len(sys.argv)>2 and sys.argv[2]!='-' else None
c=json.load(open('assets/original/romdata/leynos2/col.json'))[sys.argv[3] if len(sys.argv)>3 else st.split('_m')[1][0]]; z=zlib.decompress(base64.b64decode(c['z']))
def w16(a,v): e.poke8(a,v>>8&255); e.poke8(a+1,v&255)
def w32(a,v): w16(a,v>>16); w16(a+2,v)
r32=lambda a:(lambda v:v-(1<<32) if v>>31 else v)(e.peek16(a)<<16|e.peek16(a+2))
wx=lambda:(r32(P+0x9C)+W.s16(e.peek16(O+24)))/16
wy=lambda:(r32(P+0xA0)+W.s16(e.peek16(O+26)))/16
vx=lambda:W.s16(e.peek16(0x0601899C))/256
def mat():   # 足もとの下の最初の地形の材質（窓 $060FB800 でなく当たりの地図から）
    X,Y=int(wx()+1024)//16,int(wy()+1024)//16
    for ty in range(Y,Y+6):
        i=2*((ty%c['h'])*c['w']+X%c['w'])
        if z[i]!=0x80: return z[i+1]
    return None
def window(x,y):   # 運んだ先の地形を、主記憶の窓 $060FB800（128×64 ます）に書く（l2pass.py と同じ）
    cx,cy=int(x+1024)//16,int(y+1024)//16
    for ty in range(cy-20,cy+21):
        for tx in range(cx-24,cx+25):
            i=2*((ty%c['h'])*c['w']+tx%c['w']); a=0x060FB800+((ty&63)*128+(tx&127))*2; e.poke8(a,z[i]); e.poke8(a+1,z[i+1])
    w32(0x0602F998,int(max(0,x))); w32(0x0602F99C,int(max(0,y+1024-550)))
WIN=os.environ.get('WIN')
def hold(): 
    for i,v in enumerate((-1000,12000,-1000,12000)): w32(0x060202E0+4*i,(v+1024)*16)
    w16(0x060189A8,560)
def run(keys,flat):
    W.load(st); e.run(2); out=[]
    if at:
        for f in range(60): w32(P+0x9C,at[0]*16-W.s16(e.peek16(O+24))); (w32(P+0xA0,at[1]*16-W.s16(e.peek16(O+26))) if f<30 else None); (hold(), window(*at)) if WIN and f%4==0 else None; e.step([])
    for f in range(260):
        if flat:
            for i in range(64): w16(T+2*i,256)
        if WIN: hold(); (window(wx(),wy()) if f%8==0 else None)
        e.step(keys if f<H else []); out.append((f,vx(),mat(),wx(),e.peek8(O+14)))
    a=out[:H]; b=out[H:]; top=max(abs(v[1]) for v in a); z0=next((v for v in b if abs(v[1])<0.02),None)
    ac=next((v[0] for v in a if abs(v[1])>=top*0.95),None)
    print(st,'+'.join(keys),'全部 256' if flat else '表のまま','材質',sorted({str(v[2]) for v in out}),'最高 %.2f px/f（95%% に %s f）'%(top,ac),'離して止まるまで',(z0[0]-H+1,'f','%.0f px'%(z0[3]-a[-1][3])) if z0 else '止まらない','位置 %d→%d'%(out[0][3],out[-1][3]),'状態',sorted({v[4] for v in out}))
    print('   押す間',' '.join('%.2f'%v[1] for v in a[:40:3]),'… 離す直前',' '.join('%.2f'%v[1] for v in a[-4:]),'離してから',' '.join('%.2f'%v[1] for v in b[:26]),'材質',a[-1][2])
print('倍率（256 でない所）',[(hex(2*i),e.peek16(T+2*i)) for i in range(64) if (W.load(st) if i==0 else None) or e.peek16(T+2*i)!=256])
for k in(['RIGHT'],['RIGHT','R2']):
    for fl in(0,1): run(k,fl)
