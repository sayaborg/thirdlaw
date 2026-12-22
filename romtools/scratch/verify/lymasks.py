# レイノス：拍子の見方を ROM から全部拾う（検証 380 章。プ）：「全体のフレームの数え（.w の番地）か、物の時計（＋$1A など）を読む → andi #マスク → bne/beq」の並び。
# 使い方：python3 romtools/scratch/verify/lymasks.py
import struct,collections
r=open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md','rb').read(); W=lambda a:struct.unpack_from('>H',r,a)[0]
C=collections.defaultdict(list)
for a in range(0x200,0x40000,2):
    w=W(a); d=(w>>9)&7
    if w&0xF1FF in(0x3038,0x1038): src='$%04X.w'%W(a+2); n=4        # move.w/b (xxx).w,dn
    elif w&0xF1F8 in(0x3028,0x1028): src='＋$%X(a%d)'%(W(a+2),w&7); n=4   # move.w/b d16(an),dn
    else: continue
    b=a+n; v=W(b)
    if v in(0x0240+d,0x0200+d): m=W(b+2); c=W(b+4)
    else: continue
    if c>>8 in(0x66,0x67): C[src].append((a,m,'bne' if c>>8==0x66 else 'beq'))
for s in sorted(C,key=lambda s:-len(C[s])):
    if len(C[s])>1: print(s,len(C[s]),' '.join('%X:&%X%s'%(a,m,'' if b=='bne' else '='+'') for a,m,b in C[s]))
