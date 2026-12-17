# 自機の盾の状態（自機の処理 $82:89CD。R を押している間。$82:947F で入る）を見て傷を止める所（CMP #$89CD）を全部拾い、
# 呼ぶ所の手前でいちばん近い処理の入口と、ほかの「自機に傷を入れる所」（LDA $14D4 / SBC / STA $14D4）を並べる（検証 132）
import struct, bisect, re
R=open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc','rb').read()
o=lambda b,a:(b-0x80)*0x8000+(a-0x8000)
s82=R[o(0x82,0x8000):o(0x82,0x8000)+0x8000]; s83=R[o(0x83,0x8000):o(0x83,0x8000)+0x8000]
ent={}
for i in range(len(s83)-4):
    if s83[i+2]==0x83 and s83[i+3]==0x82: ent.setdefault(s83[i]|s83[i+1]<<8,'ひな形 $83:%04X 耐久 %d'%(0x8000+i,struct.unpack_from('<h',s83,i+10)[0]))
for i in range(len(s82)-5):
    if s82[i]==0xA9 and s82[i+3]==0x85 and s82[i+4]==0x00: ent.setdefault(s82[i+1]|s82[i+2]<<8,'STA $00 at $82:%04X'%(0x8000+i))
keys=sorted(k for k in ent if k>=0x8000)
def owner(a): k=keys[bisect.bisect_right(keys,a)-1]; return '$82:%04X %s'%(k,ent[k])
print('== 盾を見る所（CMP #$89CD）')
for m in re.finditer(re.escape(b'\xc9\xcd\x89'),s82): a=0x8000+m.start(); print('  $82:%04X'%a, owner(a))
print('== 盾を見ずに自機の耐久を直に減らす所（LDA $14D4 … STA $14D4）')
for m in re.finditer(rb'\xad\xd4\x14\x38[\xe9\xe5\xed]',s82): a=0x8000+m.start(); print('  $82:%04X'%a, owner(a))
