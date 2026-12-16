"""ステージ3 の種類 48 副番号 8（処理 $82:C10F、吹き飛ぶ物）：物を画面の x 150 に置き、$7A（大型機の x）を 151 にして吹き飛ばし、出る物（処理 $82:9E44）の位置・縦の速さ・命と自機の傷を見る。
python3 s3_blow.py（ヴァルケン解析 85。状態は assets/original/romdata/states/st_s3_boss.bin）"""
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/st_s3_boss.bin','rb').read())
R=lambda: e.ram()[0x7e0000]; rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v: v-65536 if v>=32768 else v
def W(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0000+a+1,'|u1',(v>>8)&255)
e.run(1)
prev={a:rd(R(),a) for a in range(0x088E,0x1008,0x3A)}
W(0x88E+0x22,150)
for f in range(120):
    W(0x7A, 151 if f>=3 else 0); W(0x14D4,256)
    e.step([]); r=R()
    for a in range(0x088E,0x1008,0x3A):
        h=rd(r,a)
        if h!=prev[a]: print(f,hex(a),'%04X -> %04X'%(prev[a],h),s16(rd(r,a+0x22)),s16(rd(r,a+0x26)),'vy',s16(rd(r,a+0x1E)),rd(r,a+0x1C))
        elif h==0x9E44 and f%6==0: print('  ',f,hex(a),s16(rd(r,a+0x22)),s16(rd(r,a+0x26)),'vy',s16(rd(r,a+0x1E)),rd(r,a+0x1C),'こま',rd(r,a+0x12))
        prev[a]=h
    if rd(r,0x14D4)!=256: print(f,'自機の傷',256-rd(r,0x14D4))
e.load(open('/home/user/thirdlaw/assets/original/romdata/states/st_s3_boss.bin','rb').read()); e.run(3); r=R()
print('空き',[hex(a) for a in range(0x088E,0x1008,0x3A) if rd(r,a)==0])
