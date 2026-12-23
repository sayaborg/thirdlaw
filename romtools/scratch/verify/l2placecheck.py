# レイノス2：任務の始めの状態の主記憶から、置き場の表・当たりの層・副種類・傷の表を取り直し、写し（assets/original/romdata/leynos2）と比べる（検証 513 章）。使い方：python3 …/l2placecheck.py 任務 …
import sys, gzip, json, struct, base64, zlib
sys.path[:0] = ['romtools']
import saturn_emu as S, leynos2_place as P, leynos2_col as C
D = 'assets/original/romdata/leynos2/'; J = lambda f: json.load(open(D + f))
place, col, dmg = J('place.json'), J('col.json'), J('damage_tables.json')
def ram(m):
    q = S.Sat(); q.run(2); q.load(gzip.open('assets/original/romdata/states/leynos2/l2_begin_m%d.st.gz' % m).read()); q.run(1)
    b = bytearray(q.ram(2)); b[0::2], b[1::2] = b[1::2], b[0::2]; return bytes(b)
for m in map(int, sys.argv[1:]):
    r = ram(m); out = []
    z = P.read(r, 0x2DC004 + struct.unpack('>I', r[0xDC000:0xDC004])[0]); a = place[str(m)]
    G, A = json.loads(json.dumps(z['groups'])), a['groups']; n = used = bad = 0
    for g, o in zip(G, A):
        if {k: v for k, v in g.items() if k != 'recs'} != {k: v for k, v in o.items() if k != 'recs'} or len(g['recs']) != len(o['recs']): bad += 1; continue
        for x, y in zip(g['recs'], o['recs']):
            n += 1
            if x == y: continue
            d = [k for k in (x if isinstance(x, dict) else range(len(x))) if x[k] != y[k]]
            if any(v in (-4, 0xFFFC, 252) for v in (x.values() if isinstance(x, dict) else x)): used += 1   # 始めの状態でもう出した行（種類の欄が −4 に書きかわる。検証 71 章）
            else: bad += 1; print('  ', x, y, d)
    out.append('置き場 組 %d/%d 行 %d（出しずみ %d）ちがう %d' % (len(G), len(A), n, used, bad))
    w, h, b = C.layer(r); c = col[str(m)]; q = zlib.decompress(base64.b64decode(c['z']))
    out.append('当たり %d×%d ' % (w, h) + ('同じ' if (w, h) == (c['w'], c['h']) and q == b else 'ちがう %d×%d・違うます %d' % (c['w'], c['h'], sum(x != y for x, y in zip(q, b)))))
    print('任務', m, '／'.join(out))
