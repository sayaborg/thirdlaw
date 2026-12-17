# 敵の弾の枠（$84:81AE）・$088E の枠（$84:8169）を取る所を全部探し、出す物（ひな形・処理・耐久）を並べる（検証 117）
import struct, collections
R=open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc','rb').read()
o=lambda b,a:(b-0x80)*0x8000+(a-0x8000)
w=lambda b,a: struct.unpack_from('<H',R,o(b,a))[0]
def scan(bank,i,s):
    t=h=hp=None
    for j in range(i+3,min(i+60,len(s)-6)):
        if s[j]==0xA0 and s[j+3]==0x20 and s[j+5]==0x82 and s[j+4] in (0xA4,0x7B) and t is None: t=s[j+1]|s[j+2]<<8
        if s[j]==0xA9 and s[j+3]==0x9D and s[j+4]==0 and s[j+5]==0 and h is None: h=s[j+1]|s[j+2]<<8
        if s[j]==0xA9 and s[j+3]==0x9D and s[j+4]==0x0A and s[j+5]==0 and hp is None: hp=s[j+1]|s[j+2]<<8
        if s[j] in (0x60,0x6B): break
    if t: h=h or w(0x83,t); hp=hp if hp is not None else w(0x83,t+10)
    return t,h,hp
for name,pat in (('敵の弾の枠 $84:81AE',(0x81AE,)),('$088E の枠 $84:8169',(0x8169,))):
    print('==',name)
    rows=collections.defaultdict(list)
    for bank in (0x82,0x84,0x85):
        s=R[o(bank,0x8000):o(bank,0x8000)+0x8000]
        for i in range(len(s)-3):
            hit = (bank==0x84 and s[i]==0x20 and s[i+1]|s[i+2]<<8 in pat) or (s[i]==0x22 and (s[i+1]|s[i+2]<<8) in pat and s[i+3]==0x84)
            if hit:
                t,h,hp=scan(bank,i,s); rows[(t,h,hp)].append('%02X:%04X'%(bank,0x8000+i))
    for (t,h,hp),at in sorted(rows.items(),key=lambda x:(x[0][1] or 0)):
        print('ひな形', '$83:%04X'%t if t else '—', '処理', '$82:%04X'%h if h else '?', '耐久', hp, '呼ぶ所', ' '.join(at[:6]), '…%d'%len(at) if len(at)>6 else '')
