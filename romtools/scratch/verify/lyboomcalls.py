# レイノス：爆発を出す処理を呼ぶ所を全部並べ、持ち主（手前で物の処理に入れられる番地）と、試作・文書に番地があるかを付ける（検証 519 章。プ）
import struct,sys,re,glob; sys.path[:0]=['romtools']
import emu
r=open(emu.ROM['l'],'rb').read(); W=lambda a:struct.unpack_from('>H',r,a)[0]; S=lambda v,n=16:v-(1<<n) if v>>n-1 else v
T={0x76EC:'小(13)',0x774A:'774A',0x776A:'776A',0x77C4:'77C4',0x77F4:'大(1D)',0x7834:'3つ(1D)',0x784A:'784A',0x7892:'跳ねる1つ',0x78A8:'跳ねる短1つ'}
H=set()   # 物の処理として書かれる番地：move.w #x,(An) / move.w #x,d(An) と、語の表
for a in range(0x200,0x20000,2):
    if W(a)&0xF1FF in(0x30BC,0x30FC) or W(a)&0xF1FF==0x317C and W(a+4)==0: H.add(W(a+2))
C={}
for a in range(0x200,0x20000,2):
    w=W(a); t=None; j=''
    if w in(0x6100,0x6000): t=a+2+S(W(a+2)); j='' if w==0x6100 else '*'
    elif w>>8 in(0x61,0x60) and w&255: t=a+2+S(w&255,8); j='' if w>>8==0x61 else '*'
    elif w>>12==6 and w&255==0: t=a+2+S(W(a+2)); j='*'
    elif w in(0x4EB8,0x4EF8): t=W(a+2); j='' if w==0x4EB8 else '*'
    elif w in(0x4EB9,0x4EF9): t=W(a+2)<<16|W(a+4); j='' if w==0x4EB9 else '*'
    if t in T: C.setdefault(t,[]).append((a,j))
src=''.join(open(f).read() for f in glob.glob('src/*.js')); doc=''.join(open(f).read() for f in glob.glob('docs/handoff/leynos*.md'))
has=lambda a:('試' if re.search(r'\$%X\b'%a,src) else '')+('文' if re.search(r'\$%X\b'%a,doc) else '')
HS=sorted(h for h in H if 0x1000<h<0xF000)
for t in T:
    for a,j in C.get(t,[]):
        o=[h for h in HS if a-0x200<=h<=a][-2:]
        print(T[t],'%X%s'%(a,j),'持ち主',' '.join('$%X%s'%(h,has(h)) for h in o))
