# レイノス：面の時刻表（$F3FE が読む。行は［時刻 語, 処理 長］、$FFFF で終わり）と、画面の高さ・横で呼ぶ表の行を、終わりの印まで数えて並べる（検証 606 章）
# 使い方：python3 romtools/scratch/verify/lytimerows.py
import struct
r=open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md','rb').read()
W=lambda a:struct.unpack_from('>H',r,a)[0]; L=lambda a:struct.unpack_from('>I',r,a)[0]
a=0xF420
while a<0xFB02:
    b=a; o=[]
    while W(b)!=0xFFFF and L(b+2)<0x40000 and L(b+2)>0x100: o.append((W(b),'%X'%L(b+2))); b+=6
    if len(o)>=1 and W(b)==0xFFFF and all(o[i][0]<=o[i+1][0] for i in range(len(o)-1)): print('%X'%a,len(o),' '.join('%d:%s'%q for q in o)); a=b+2
    elif len(o)>=2 and W(b)==0xFFFF: print('%X 後戻り'%a,len(o),o); a=b+2
    else: a+=2
