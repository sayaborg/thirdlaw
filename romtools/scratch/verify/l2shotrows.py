# レイノス2：弾の記録 45 行（$060390EC から 20 バイトずつ）を主記憶の写しと試作の L2B とで照らす（検証 340 章）。全部の任務の写し /tmp/l2m1.bin〜7.bin で同じかも見る
import re,json,struct
s=open('src/l2scene.js').read(); i=s.index('const L2B = '); B={a:json.loads(b) for a,b in re.findall(r"'(0603[0-9A-F]{4})': (\[[^\[]*\[[^\]]*\][^\]]*\])",s[i:s.index('\n',i)])}
D=[open('/tmp/l2m%d.bin'%m,'rb').read() for m in range(1,8)]; bad=0
for a,b in B.items():
    o=int(a,16)-0x06000000
    for m,d in enumerate(D,1):
        n0,n1,ty,rep=d[o:o+4]; pw=list(struct.unpack('>3h',d[o+4:o+10])); v,v2,life=struct.unpack('>3h',d[o+10:o+16]); r=[n0,n1,pw,v/16,life,rep,ty]
        if r!=b: bad+=1; print('任務',m,a,'原作',r,'試作',b)
print(len(B),'行 × 7 任務、違い',bad)
