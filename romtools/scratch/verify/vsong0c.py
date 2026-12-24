"""検証 583：説明や会話を START で送って 300 秒動かし、曲の頼みが出た時（秒と番号）と音の並びを残す（/tmp/s0c_状態.npy）。場面が失敗して替わったかも出る。 python3 vsong0c.py 状態"""
import sys; sys.path[:0]=['romtools/scratch/verify','romtools']; st=sys.argv[1]; sys.argv=['x']
import numpy as np
from vsongref import chroma,HZ
from emu import Emu
e=Emu('v'); e.load(open('assets/original/romdata/states/%s.bin'%st,'rb').read()); rate=int(e.em.get_audio_rate()); b=[];n=0;ck=-1;f=0;ev=[]
def q(m): p=m[0x12B]|m[0x12C]<<8; return p,m[0x12F:0x13F].hex()
Q=None
while n<300*rate:
    m=bytes(e.ram()[0x7E0000]); c=m[0x19C2]|m[0x19C3]<<8; halt=m[0x1B7A] or c==ck; ck=c
    z=q(m)
    if z!=Q:
        if '8' in z[1][::2] and (m[z[0]]>=0x80): ev.append('%.0f秒 %02X'%(n/rate,m[z[0]]))
        Q=z
    if f%1800==0: ev.append('[場面%d 時計%d]'%(m[0x19D0],c))
    for s in list(range(0x1286,0x14CA,0x3A))+list(range(0x1578,0x17BC,0x3A)): e.data.memory.assign(0x7E0000+s,'<u2',0)
    e.data.memory.assign(0x7E14D4,'|u1',255); e.step(['START'] if halt and f%60<4 else []); a=e.em.get_audio(); b.append(a); n+=len(a); f+=1
x=np.concatenate(b).astype(float).mean(1); x=np.interp(np.arange(0,len(x)/rate,1/HZ),np.arange(len(x))/rate,x); np.save('/tmp/s0c_%s.npy'%st,chroma(x)); print(st,' '.join(ev)[:700])
