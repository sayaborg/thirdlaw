"""ヴァルケン：効果音を一つずつ録る（解析 61）。$7E:0124 に 1 を入れて音楽を止め（音の口へ命令 $15 が送られる）、敵と弾の枠を空にしたまま、効果音の待ち行列（書く位置 $0100、中身 $0104〜$0113）に番号を一つ入れて 3 秒録る。
  python3 romtools/valken_se.py 状態ファイル 出力フォルダ [番号（16 進）…]
録った音は原作のもの。assets/original/ の下にだけ置く。"""
import sys, wave
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from emu import Emu
import numpy as np
S=open(sys.argv[1],'rb').read(); OUT=sys.argv[2]
e=Emu('v'); m=e.data.memory
def clear():
    for s in list(range(0x1286,0x14CA,0x3A))+list(range(0x1578,0x17BC,0x3A)):
        m.assign(0x7E0000+s,'|u1',0); m.assign(0x7E0000+s+1,'|u1',0)
    m.assign(0x7E14D4,'|u1',255)
e.load(S)
for i in range(10): clear(); e.step(); e.em.get_audio()
m.assign(0x7E0124,'|u1',1)
for i in range(400): clear(); e.step(); e.em.get_audio()
base=e.save()
rate=int(e.em.get_audio_rate())
# 番号の頭に q を付けると、2 つ目の行列（書く位置 $012B、中身 $012F〜$013E。$85:F94D が入れる）に書く
for v in sys.argv[3:] or ['%02x'%i for i in range(0x80)]:
    Q=v[0]=='q'; v,_,N=v.partition(':'); n=int(v.lstrip('q'),16); N=int(N or 180)   # 番号:f で録る長さ（ふつうは 180 f）
    W,A,Z=(0x12B,0x12F,0x13F) if Q else (0x100,0x104,0x114)
    e.load(base)
    for i in range(30): clear(); e.step(); e.em.get_audio()
    r=e.ram()[0x7e0000]; x=r[W]|r[W+1]<<8; x+=1
    if x==Z: x=A
    m.assign(0x7E0000+x,'|u1',n); m.assign(0x7E0000+W,'|u1',x&255); m.assign(0x7E0001+W,'|u1',x>>8)
    buf=[]
    for i in range(N): clear(); e.step(); buf.append(e.em.get_audio())
    a=np.concatenate(buf).astype(np.int16)
    rms=int(np.sqrt((a.astype(float)**2).mean()))
    print(v,rms,end='; ',flush=True)
    with wave.open(f'{OUT}/se{v}.wav','wb') as w: w.setnchannels(2);w.setsampwidth(2);w.setframerate(rate);w.writeframes(a.tobytes())
