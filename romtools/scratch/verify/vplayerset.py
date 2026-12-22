# ヴァルケン：自機の処理（$14CA、自機の処理の中では $00）に番地を入れる所を ROM から全部拾う（検証 335 章）
# 使い方：python3 romtools/scratch/verify/vplayerset.py
import glob,collections,struct
R=open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc','rb').read()
w=lambda p:struct.unpack_from('<H',R,p)[0]
src=''.join(open(f,errors='ignore').read() for f in glob.glob('docs/handoff/*.md')).upper()
H=collections.defaultdict(list)
for p in range(0,0x40000-8):
    a='%02X:%04X'%((p>>15)|0x80,(p&0x7FFF)|0x8000)
    if R[p]==0xA9 and w(p+1)>=0x8000:
        v=w(p+1)
        if R[p+3]==0x8D and w(p+4)==0x14CA: H[v].append(a+' 外')
        elif R[p+3]==0x85 and R[p+4]==0 and 0x10000<=p<0x11800 and 0x8800<=v<0x9800: H[v].append(a+' 中')
for v in sorted(H): print('%04X'%v,'文書' if '%04X'%v in src else '文書に無い',H[v][:12])
print('$14CA を読む・書く所',sum(1 for p in range(0x40000) if R[p] in(0x8D,0x9C) and w(p+1)==0x14CA))
