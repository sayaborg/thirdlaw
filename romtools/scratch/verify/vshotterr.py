# ヴァルケン：ある処理の弾が地形をすり抜けるかを実機で見る（検証 384 章）。弾の点の区画が「当たる」区画（$82:A80D が爆発させる条件＝$80:A66D の返す印のビット 7）の中に、何 f 続けて居たかを数える。
#  頭に wall を付けると、弾の居る区画を毎 f 当たる区画に書きかえる（自然には地形を通らない弾のため）。地形を見る弾なら 1〜2 f で消える
#  python3 vshotterr.py 処理,処理（16 進） 状態 [状態…]。自機は無敵（$14D4 を毎 f 0x100）。比べる相手に、地形で消える弾の処理も並べて渡せる
import sys, struct, os; R=os.path.dirname(os.path.abspath(__file__))+'/../../..'; sys.path.insert(0,R+'/romtools')
from emu import Emu
W=lambda r,a: struct.unpack_from('<H',r,a)[0]
sg=lambda v: v-0x10000 if v&0x8000 else v
def solid(b,x,y):
    r=b[0x7E0000]; cx=(x+W(r,0x1C0))&0xFFFF; cy=(y+W(r,0x1C2))&0xFFFF; cx>>=4; cy>>=4
    if cx>=W(r,0x1A5C) or cy>=W(r,0x1A5E): return None
    i=r[0x1A40]*cy+cx; t=r[0x10000+0x2B92+i]; return bool(r[0x10000+0x1112+t]&0x80)
WALL=sys.argv[1]=='wall'; sys.argv[1:2]=[] if WALL else sys.argv[1:2]
want={int(h,16) for h in sys.argv[1].split(',')}; e=Emu('v')
for st in sys.argv[2:]:
    e.load(open(R+'/assets/original/romdata/states/'+st+'.bin','rb').read()); run={}; res={h:[0,0,0,0,0] for h in want}   # 弾の数・点の f・中の f・いちばん長く中・抜けて出た数
    for f in range(2400):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1); e.step(['RIGHT'] if f%200<120 else [])
        b=e.ram(); r=b[0x7E0000]; now={}
        for o in range(0x600,0x1A00,2):
            if W(r,o+2) in(0x8283,0x8483) and W(r,o) in want:
                h=W(r,o); q=run.get(o); n=q[0] if q else 0
                if not q: res[h][0]+=1
                k=solid(b,sg(W(r,o+0x22)),sg(W(r,o+0x26))); res[h][1]+=1
                if k: n+=1; res[h][2]+=1; res[h][3]=max(res[h][3],n)
                else: res[h][4]+=n>0; n=0
                now[o]=(n,)
                if WALL:
                    cx=(sg(W(r,o+0x22))+W(r,0x1C0)>>4); cy=(sg(W(r,o+0x26))+W(r,0x1C2)>>4); hard=next((t for t in range(256) if r[0x11112+t]&0x80),255); r[0x11112+hard]&0x80 or e.data.memory.assign(0x7F1112+hard,'|u1',0x80)
                    for dx in(-1,0,1):
                        for dy in(-1,0,1):
                            if 0<=cx+dx<W(r,0x1A5C) and 0<=cy+dy<W(r,0x1A5E): e.data.memory.assign(0x7F2B92+r[0x1A40]*(cy+dy)+cx+dx,'|u1',hard)
        run=now
    print(st,'場面に当たる区画',sum(1 for y in range(W(r,0x1A5E)) for x in range(W(r,0x1A5C)) if r[0x11112+r[0x12B92+r[0x1A40]*y+x]]&0x80),'／',W(r,0x1A5E)*W(r,0x1A5C),{'%X'%h:dict(zip(('弾','弾の f','中の f','続けて中','抜けて出た'),v)) for h,v in res.items() if v[0]})
