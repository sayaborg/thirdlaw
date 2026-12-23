# ヴァルケン：時刻の表（$82:9D45。［時刻, 欄, 値］6 バイトの行）を、ROM のバンク $83 から形で探して全部の行を並べる（検証 518 章）
import sys,struct; sys.path[:0]=['romtools']
import emu
r=open(emu.ROM['v'],'rb').read(); r=r[512:] if len(r)%0x8000 else r
B=lambda a:3*0x8000+a-0x8000
W=lambda a:struct.unpack_from('<H',r,B(a))[0]
def run(a):
    o=[]; t=0; s=a
    while a<0xFFFA:
        k,f,v=W(a),W(a+2),W(a+4)
        if k==0: f,v=v,f   # くり返しの行は［0, 飛ぶ先, 時計］
        if k==0:
            if 0x8000<=v and v<=a and (v-s)%6==0 and v>=s-600 and f<0x4000: o.append((a,'くり返し 時計=%d →%04X'%(f,v)))
            else: return None
            return o
        if k<t or k>0x4000 or f<0 or f>0x3E: return None if len(o)<2 else o
        o.append((a,'%d +%02X=%04X'%(k,f,v))); t=k; a+=6
    return o
seen=set(); a=0x8000
while a<0xFFF0:
    o=run(a)
    if o and len(o)>=(2 if "くり返し" in o[-1][1] else 3) and not all(x[1].endswith('=0000') for x in o): print('%04X'%a,len(o),' / '.join(x[1] for x in o)); a=o[-1][0]+6
    else: a+=1
