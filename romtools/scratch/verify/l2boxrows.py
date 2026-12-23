# レイノス2：任務ごとの主記憶の写しで、始めの処理が入れる撃たれる箱の表のうち、2 行以上の物を［左, 幅, 上, 高さ］px で全部出す（検証 536 章）
import struct
U=lambda r,a:struct.unpack('>H',r[a:a+2])[0]; I=lambda r,a:struct.unpack('>I',r[a:a+4])[0]
seen=set()
for M in range(1,8):
    r=open('/tmp/l2wram%d.bin'%M,'rb').read()
    for b in range(0x20000,0xB0000,2):
        if U(r,b)==0x1908 and U(r,b-2)>>8==0xD0:
            p=I(r,((b-2+4)&~3)+4*(U(r,b-2)&255))-0x6000000
            if 0x20000<=p<0xB0000:
                n=0
                while n<20 and U(r,p+8*n)!=0xFFFF: n+=1
                if 2<=n<20 and (M,p) not in seen: seen.add((M,p)); print(M,'%X'%(0x6000000+b),'%X'%(0x6000000+p),n,'行',[[ (struct.unpack('>4h',r[p+8*i:p+8*i+8])[0]-struct.unpack('>4h',r[p+8*i:p+8*i+8])[1])//16,struct.unpack('>4h',r[p+8*i:p+8*i+8])[1]//8,(struct.unpack('>4h',r[p+8*i:p+8*i+8])[2]-struct.unpack('>4h',r[p+8*i:p+8*i+8])[3])//16,struct.unpack('>4h',r[p+8*i:p+8*i+8])[3]//8] for i in range(n)])
