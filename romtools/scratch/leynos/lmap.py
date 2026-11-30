# レイノス（MD）：面の地図（地形の種類と、ますの番号）を ROM から取り出す。
# 形式：見出し（6 語＋長 3 つ）→ 列の表（語×列数）→ 列のデータ／ます（8 バイト＝タイル 4 枚）／地形の種類。
# 列のデータは下から上へ「ますの番号×8」の語が並び、$FF nn で終わり（nn＝残りの空きのます数）。
import struct, json, sys, os
ROM=open(os.environ.get('LEYNOS_ROM','/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md'),'rb').read()
def W(a): return struct.unpack('>H',ROM[a:a+2])[0]
def L(a): return struct.unpack('>I',ROM[a:a+4])[0]
def stage_map(hdr):
    f118,rows,cols,mode,sx,sy=struct.unpack('>6H',ROM[hdr:hdr+12])
    coltab=L(hdr+24); coldata=L(hdr+28); blocks=L(hdr+32); attrs=L(hdr+36)
    grid=[[0]*cols for _ in range(rows)]; blk=[[0]*cols for _ in range(rows)]
    for c in range(cols):
        a=coldata+W(coltab+2*c); r=rows-1
        while ROM[a]!=0xFF and r>=0:
            b=W(a)//8; a+=2
            blk[r][c]=b; grid[r][c]=ROM[attrs+b]; r-=1
    return dict(rows=rows,cols=cols,mode=mode,start=[sx,sy],attr=grid,block=blk,addr=dict(coltab=coltab,coldata=coldata,blocks=blocks,attrs=attrs))
if __name__=='__main__':
    hdr=int(sys.argv[1],16); out=sys.argv[2]
    m=stage_map(hdr); json.dump(m,open(out,'w'))
    for r in range(m['rows']):
        if any(m['attr'][r]): print('%2d'%r,''.join('%X'%(v&15) if v else '.' for v in m['attr'][r]))
