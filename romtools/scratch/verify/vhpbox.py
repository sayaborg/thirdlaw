# ヴァルケン：物のひな形（$83:9000〜$FFFF で $84:82A4・$84:827B から写される物）の耐久・当たりの箱・得点を一覧にする（検証 339 章）
# 箱の表は（横の始め・幅・縦の始め・高さ）。使い方：python3 romtools/scratch/verify/vhpbox.py
import sys; sys.path[:0]=['romtools/scratch/verify']
import vchild as V; R,o,w=V.R,V.o,V.w
s16=lambda v:v-65536 if v>32767 else v
T={}
for bank in range(0x80,0x88):
    for a in range(0x8000,0xFFF0):
        p=o(bank,a)
        if not ((bank==0x84 and R[p]==0x20 and w(p+1) in(0x82A4,0x827B)) or (R[p]==0x22 and R[p+3]&0x7F==4 and w(p+1) in(0x82A4,0x827B,0x82A0,0x8277))): continue
        for q in range(p-3,p-24,-1):
            if R[q]==0xA0 and w(q+1)>=0x8000: T.setdefault(w(q+1),[]).append('%02X:%04X'%(bank,a)); break
for y in sorted(T):
    r=o(0x83,y); b=w(r+8); hp=w(r+10)
    if hp>9000 or b<0x8000 or b==0x8026: continue
    B=[s16(w(o(0x83,b)+i)) for i in(0,2,4,6)]
    print('%04X 処理 %04X 耐久 %5d 箱 %04X %s 点 %X %s'%(y,w(r),hp,b,B,w(r+12),T[y][:3]))
