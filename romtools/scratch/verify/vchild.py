# ヴァルケン：物を出す道具（LDX #ひな形 の後の JSL $84:xxxx）を ROM 全部から拾い、ひな形 → 処理の一覧と、文書・試作に番地が出てくるかを並べる（検証 334 章）
# 使い方：python3 romtools/scratch/verify/vchild.py [all]   all を付けると文書にある物も出す
import sys,glob,collections,struct
R=open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc','rb').read()
o=lambda b,a:(b-0x80)*0x8000+(a-0x8000)
w=lambda p:struct.unpack_from('<H',R,p)[0]
cnt=collections.Counter(); use=collections.defaultdict(list)
for bank in range(0x80,0x88):
    for a in range(0x8000,0xFFF0):
        p=o(bank,a)
        if R[p]==0xA2 and R[p+3]==0x22 and R[p+6]&0x7F<8:       # LDX #imm / JSL
            t=(R[p+6]|0x80,w(p+4)); x=w(p+1)
            if x>=0x8000: cnt[t]+=1; use[t].append((bank,a,x))
if __name__=='__main__':
    for t,n in cnt.most_common(24): print('JSL $%02X:%04X'%t,n,['%02X:%04X X=%04X'%u for u in use[t][:4]])
