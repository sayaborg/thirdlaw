# 画面の箱で消える・当たりを飛ばす処理（$82:A8DD 箱 9670 で消す、$82:A8E2 箱 9678 で消す、$82:A903 箱 9670 の横だけ・消さない）の呼び手を全部拾い、
# 呼ぶ所の手前でいちばん近い処理の入口（ひな形の ＋0 か、STA $00 で入れる番地）を並べる（検証 125）
import struct, collections, bisect
R=open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc','rb').read()
o=lambda b,a:(b-0x80)*0x8000+(a-0x8000)
s82=R[o(0x82,0x8000):o(0x82,0x8000)+0x8000]; s83=R[o(0x83,0x8000):o(0x83,0x8000)+0x8000]
ent={}
for i in range(0,len(s83)-4):
    if s83[i+2]==0x83 and s83[i+3]==0x82: ent.setdefault(s83[i]|s83[i+1]<<8,'ひな形 $83:%04X'%(0x8000+i))
for i in range(len(s82)-5):
    if s82[i]==0xA9 and s82[i+3]==0x85 and s82[i+4]==0x00: ent.setdefault(s82[i+1]|s82[i+2]<<8,'STA $00 at $82:%04X'%(0x8000+i))
    if s82[i]==0xA2 and s82[i+3]==0x86 and s82[i+4]==0x00: ent.setdefault(s82[i+1]|s82[i+2]<<8,'STX $00 at $82:%04X'%(0x8000+i))
keys=sorted(k for k in ent if k>=0x8000)
for tgt,name in ((0xA8DD,'箱 9670 で消す'),(0xA8E2,'箱 9678 で消す'),(0xA903,'箱 9670 の横の外で当たりを飛ばす（消さない）')):
    print('==','$82:%04X'%tgt,name)
    for i in range(len(s82)-3):
        if s82[i] in (0x20,0x4C) and (s82[i+1]|s82[i+2]<<8)==tgt:
            a=0x8000+i; k=keys[bisect.bisect_right(keys,a)-1]
            print('  呼ぶ所 $82:%04X'%a, '入口 $82:%04X'%k, ent[k])
