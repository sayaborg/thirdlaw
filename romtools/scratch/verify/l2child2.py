# レイノス2：道具を使わずに物の処理（r10＋40＝物＋4）を書く所を、主記憶の写しから拾う（検証 334 章）
#  1) 処理の番地の定数を読んで @(40,rN)（N≠10）へ書く所  2) 次の枠（＋120）へ書く所。 番地の定数は「物の始め・毎 f の処理」らしい物（0602〜0603・060A 台）だけ
import struct,collections
T=collections.defaultdict(lambda:collections.defaultdict(set))
for m in range(1,8):
    d=open(f'/tmp/l2m{m}.bin','rb').read(); U=lambda a:struct.unpack('>H',d[a:a+2])[0]; Q=lambda a:struct.unpack('>I',d[a:a+4])[0]
    for a in range(0x20000,0xF0000,2):
        x=U(a)
        if x&0xF00F!=0x100A: continue
        n,s=x>>8&15,x>>4&15
        if n==10: continue
        # さかのぼって定数を探す
        src=s; val=None; slot=''
        for b in range(a-2,max(a-80,0x20000),-2):
            y=U(b)
            if val is None:
                if y>>12==0xD and (y>>8&15)==src: val=Q((b&~3)+4+(y&255)*4)
                elif y&0xF00F==0x6003 and (y>>8&15)==src: src=y>>4&15
            if y>>12==0xE and y&255==120: slot='＋120'
            if y>>12==0x7 and y&255==120: slot='＋120'
        if val and (0x06020000<=val<0x06040000 or 0x060A0000<=val<0x060B0000): T['%08X'%val][('%08X'%(0x06000000+a),slot)].add(m)
for k in sorted(T):
    s=sorted(T[k].items())
    if len(s)<=40: print(k,len(s),' '.join('%s%sm%s'%(p[0][2:],p[1],''.join(map(str,sorted(v)))) for p,v in s[:16]))
