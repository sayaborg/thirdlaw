"""検証 508：任務 7 の QZ の誘導弾を実機の画面から切り出して並べる（絵の前後と、後ろの光）。近くに出る絵の番地の数も出す。使い方：python3 l2qzmslpic.py 出力.png"""
import sys,gzip,collections,math; sys.path[:0]=['romtools','tools']
from saturn_emu import Sat
from leynos2_vdp1 import parse,cmds
from PIL import Image
e=Sat(); e.run(2); e.load(gzip.open('assets/original/romdata/states/leynos2/l2_begin_m7.st.gz').read()); e.run(2)
MS={0x73380,0x733C0,0x73420}; mid=lambda q:tuple(sum(p[i] for p in q['xy'])/4 for i in(0,1)); C=collections.Counter(); c=Image.new('RGB',(6*194,5*194)); k=0; first=None; TX=999
for f in range(1500):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); S=lambda v:v-65536 if v>32767 else v; px=S(e.peek16(0x060189A8-0x1C+0x20+0)); e.step(['RIGHT','B'] if TX>200 else ['LEFT','B'] if TX<120 else []); q=[a for a in cmds(parse(e.save())[0]) if a['cmd']<=2 and len(a['xy'])==4]; M=[a for a in q if a['src'] in MS]
    B=[a for a in q if a['src']==0x30340]; TX=mid(B[0])[0] if B else TX
    if f%100==0: print(f,TX,[tuple(map(int,mid(b))) for b in M][:3],flush=True)
    M=[b for b in M if 20<mid(b)[0]<300 and 20<mid(b)[1]<210]
    if M and first is None: first=f
    for a in q:
        if a['src'] in MS or not M: continue
        d=min(math.dist(mid(a),mid(b)) for b in M)
        if d<40: C['%X %dx%d %X'%(a['src'],a['w'],a['h'],a['colr'])]+=1
    if M and k<30:
        b=M[0]; x,y=mid(b); im=e.img().convert('RGB'); 
        if k==0: print(im.size,mid(b),'%X'%b['src'])
        X,Y=x,y
        c.paste(im.crop((int(X-32),int(Y-32),int(X+32),int(Y+32))).resize((192,192),0),(k%6*194,k//6*194)); k+=1
print('始め',first,C.most_common(24)); c.save(sys.argv[1])
