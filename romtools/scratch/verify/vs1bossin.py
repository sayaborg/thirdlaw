# ヴァルケン ステージ1：最後の敵（配置表の種類 16、(5488, 256)）が、画面のまわりの帯に入った時に出るか。低い道から右へ行くと出ないか
# 使い方：python3 romtools/scratch/verify/vs1bossin.py 状態 フレーム数 キー（+ でつなぐ） [跳ぶ間隔 f]
import sys; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); e.load(open('assets/original/romdata/states/'+sys.argv[1]+'.bin','rb').read()); e.run(1)
def R():
    r=bytes(e.ram()[0x7E0000]); return lambda a:r[a]|r[a+1]<<8
w=R(); i=0
while w(0xDEA0+8*i)!=0x16: i+=1
was=w(0x4208+2*i); print('件',i,[w(0xDEA0+8*i+2*k) for k in range(4)],'始めの印',was,'カメラ',w(0x1BC),w(0x1BE))
keys=sys.argv[3].split('+') if len(sys.argv)>3 else []; every=int(sys.argv[4]) if len(sys.argv)>4 else 0
for f in range(int(sys.argv[2])):
    e.data.memory.assign(0x7E14D4,'|u1',200); e.step(keys+(['B'] if every and f%every<every//2 else [])); w=R(); m=w(0x4208+2*i)
    if m!=was: print(f,'印',was,'→',m,'カメラ',w(0x1BC),w(0x1BE),'物は画面の',5488-w(0x1BC),256-w(0x1BE)); was=m
    if f%120==0: print(f,'カメラ',w(0x1BC),w(0x1BE),'自機',w(0x1BC)+w(0x14EC),w(0x1BE)+w(0x14F0))
e.img().save('/tmp/w/s1bossin.png')
