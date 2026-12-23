# レイノス2：任務の段階の表（src/l2scene.js の L2DEF）の座標・拍・時計を、段階の処理（$06036F00〜$06039100）の数の置き場と命令で確かめる（検証 514 章）
# 使い方：python3 romtools/scratch/verify/l2stagenums.py （/tmp/l2wram1..7.bin が要る。検証 511 章の l2wramdump）
import re, struct
L = open('src/l2scene.js').read(); a = L.index('const L2DEF'); b = L.index('// 任務ごとの欄', a); T = re.sub(r'//[^\n]*|/\*.*?\*/', '', L[a:b])
for m in range(1, 8):
    i = T.index('%d: {' % (20 + m)); j = T.index('%d: {' % (21 + m)) if m < 7 else len(T); t = T[i:j]; M = open('/tmp/l2wram%d.bin' % m, 'rb').read()[0x36F00:0x39100]
    W = {struct.unpack_from('>I', M, p)[0] for p in range(0, len(M) - 3, 4)}; H = {struct.unpack_from('>H', M, p)[0] for p in range(0, len(M) - 1, 2)}; B = set()
    for p in range(0, len(M) - 1, 2):
        h = struct.unpack_from('>H', M, p)[0]
        if h >> 12 == 0xE: B.add((h & 255) - (256 if h & 128 else 0))        # mov #即値
        if h >> 8 == 0x88: B.add((h & 255) - (256 if h & 128 else 0))        # cmp/eq #即値,r0
    px = [eval(x) for x in re.findall(r'(?:cx|cxLt|cy): ([0-9xA-F /-]+)', t)] + [int(x) for q in re.findall(r'to: (\[\[.*?\]\])', t) for x in re.findall(r'\[\d, (\d+)', q)] + ([int(x) for x in re.findall(r'\d{4,5}', t[t.index('...[['):t.index('.map')])] if '...[[' in t else [])
    no = [v for v in px if (v + 1024) * 16 not in W and (v + 1024) * 16 not in H and v * 16 not in W and v * 16 not in H and v not in H]
    n2 = sorted({int(x) for x in re.findall(r'(?:beats|quiet|clk|pts|talk|n): \[?(\d+)', t)}); no2 = [v for v in n2 if v not in B and v not in H and v not in W]
    print('任務', m, '座標', len(px), '無い', no, '／拍・時計・会話', n2, '無い', no2)
