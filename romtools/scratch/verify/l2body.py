# レイノス2 の機体 8 機：自機の記録 $06018960 の位置（横 +9C の 32 ビット、縦 +A2。1/16 px）の差で、歩きの最高速と、跳ぶ（B を 3 f）の初めの上がりと高さを測る。
# 前の解析は速さの欄（+3C・+3E）を読んだ。こちらは位置の差（別の量）。耐久は +48？ではなく、状態を読んだ直後の $060189A8 を読む。
import sys,struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
P=0x06018960
e=Sat(); e.run(2)
def pos():
    x=(e.peek16(P+0x9C)<<16|e.peek16(P+0x9E)); x=x-(1<<32) if x>=1<<31 else x
    y=e.peek16(P+0xA2); y=y-65536 if y>=32768 else y
    return x/16,y/16
for n in range(8):
    st='l2_body%d_b.st'%n
    try: e.load(open('/home/claude/rom/saturn_save/'+st,'rb').read())
    except Exception as ex: print(st,'無い'); continue
    e.run(1); hp=e.peek16(0x060189A8); base=e.save()
    xs=[]; 
    for f in range(150): e.step(['RIGHT']); xs.append(pos()[0])
    walk=max(round(b-a,4) for a,b in zip(xs[60:],xs[61:]))
    e.load(base); e.run(30); ys=[pos()[1]]
    for f in range(120): e.step(['A'] if f<3 else []); ys.append(pos()[1])
    d=[round(b-a,4) for a,b in zip(ys,ys[1:])]
    print(n,st,'耐久',hp,'歩き',walk,'跳ぶ縦の差（始め 4 f）',d[:4],'高さ',round(ys[0]-min(ys),2))
