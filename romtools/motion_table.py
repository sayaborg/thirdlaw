"""機体の動きの値の突き合わせ：ROM から直に読んだ値と、試作の表（src/sim.js の PDEF・VK_WALK・VK_JUMP・LY_WALK・LY_JUMP・L2BODY・L2HEAT）を並べる（設計の見直し 128）。
  python3 romtools/motion_table.py        違う行には「違う」と出し、1 つでもあれば終わりの値 1
  ROM の場所は環境変数 VALKEN・LEYNOS・LEYNOS2（ディスクの 1 トラック目。無ければその行は出さない）。省けば /home/claude/rom
値は px／フレーム。レイノスの「じかに書く」は、値の組でなくプログラムが数を書く機体（解析 35・36、検証 334・453）で、歩きと跳びはここでは読まない"""
import json, os, struct, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = '/home/claude/rom/'
V = open(os.environ.get('VALKEN', D + 'valken/Juusou Kihei Valken (Japan).sfc'), 'rb').read(); L = open(os.environ.get('LEYNOS', D + 'leynos/Juusou Kihei Leynos (Japan).md'), 'rb').read()
T = json.loads(subprocess.run(['node', '-e', "const S=require('./src/sim.js');S.setWorld(S.G0);const {VK_WALK,VK_JUMP,LY_WALK,LY_JUMP,L2BODY,L2HEAT,VCAR}=S;console.log(JSON.stringify({ACC:Object.fromEntries(Object.entries(S.PDEF).filter(([,d])=>d.acc).map(([k,d])=>[k,d.acc.slice(0,2)])),VS:S.PDEF.valken.walk[0],VK_WALK,VK_JUMP,LY_WALK,LY_JUMP,L2BODY,L2HEAT,VCAR}))"], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
bad = 0
def row(name, at, what, rom, now, tol=0.006):
    global bad
    ok = len(rom) == len(now) and all(abs(a - b) <= tol for a, b in zip(rom, now)); bad += not ok
    print('| %s | %s | %s | %s | %s | %s |' % (name, at, what, '・'.join('%g' % round(v, 4) for v in rom), '・'.join('%g' % v for v in now), '合う' if ok else '**違う**'))
v83 = lambda a, n: [x / 256 for x in struct.unpack('<%dh' % n, V[3 * 0x8000 + (a & 0x7FFF):][:2 * n])]
l32 = lambda a: struct.unpack('>i', L[a:a + 4])[0] / 65536
print('| 機体 | 元 | 値 | ROM | 試作 | |\n|---|---|---|---|---|---|')
# ヴァルケン：自機は表 $83:83C4、敵は型の組の ＋0E〜＋14（平ら・ゆるい坂・45 度・急な坂）と ＋16（跳ぶ速さ）
row('自機（V）', '$83:83C4', '歩き', v83(0x83C4, 4), T['VS'])
for k, a in {0x10: 0x93D1, 0x1A: 0x94F2, 0x52: 0xAC9A, 0x12: 0xA0C5, 0x30: 0xA510, 0x32: 0xA2AD, 0x36: 0xA093, 0x58: 0xBBEB, 0x66: 0xC342, 0x68: 0xC3B2, 0x6E: 0xC736}.items():
    n = {0x10: 'suit', 0x1A: 'walker', 0x52: 's3walk'}.get(k, 'v%d' % k); row('種類 %02X' % k, '$83:%04X' % a, '歩き', v83(a + 14, 4), T['VK_WALK'][str(k)])
    row('種類 %02X' % k, '$83:%04X' % a, '跳び', [-v83(a + 22, 1)[0]], [T['VK_JUMP'].get(n, T['VK_JUMP']['suit'])[0]])
for n, k, a in (('tank', 0x38, 0xA21B), ('jeep', 0x6C, 0xC1E9)): row('種類 %02X' % k, '$83:%04X' % a, '歩き', v83(a + 14, 4), T['VCAR'][n]['walk'])   # 脚の無い車。跳ばない（検証 115.1）
# レイノス：値の組の ＋0A（歩き）・＋14（跳び）
for n, a in {'lysuit': 0xD02A, 'lyaim': 0xD04E, 'lysuit2': 0xD072, 'lydrop': 0xD08E, 'lylob2': 0xD0C6, 'lyace5': 0xD13C, 'lyace5b': 0xD158, 'lyzgace': 0xD174, 'lyally': 0xB01E, 'lyallyd': 0xB05E, 'lyally3': 0xB082}.items():
    row(n, '$%04X' % a, '歩き', [l32(a + 10)], [T['LY_WALK'][n]])
    if n != 'lyzgace': row(n, '$%04X' % a, '跳び', [-l32(a + 20)], [T['LY_JUMP'][n][0]])   # lyzgace の跳びは $5126 がじかに書く
# 噴射の加速［px／f²］：プログラムがじかに書く数。物理の噴射は［横, 上］の 2 つなので、原作の数のうち、それぞれの向きでいちばん大きい物と比べる
u16 = lambda b, a: struct.unpack('<H', V[b * 0x8000 + (a & 0x7FFF):][:2])[0] / 65536
row('種類 1E', '$82:ACB1', '噴射 横', [u16(2, 0xACB2)], T['ACC']['v30'][:1])
row('種類 22', '$82:AD17・$83:9B40', '噴射', [u16(2, 0xAD18), u16(3, 0x9B40)], T['ACC']['v34'])
row('種類 28', '$82:AEEE・$83:9CCA', '噴射', [u16(2, 0xAEEF), u16(3, 0x9CCA)], T['ACC']['v40'])
for n, at, i in [('lyfloat', 0x2EFE, 0), ('lyhop', 0x308E, 0), ('lymech', 0x3C82, 1), ('lyflyally', 0x2B52, 0), ('lyflyally', 0x2BFA, 1)]:   # 命令 move.l・addi.l の数は番地の 2 つ先
    row(n, '$%04X' % at, '噴射 ' + '横上'[i], [abs(l32(at + 2))], [T['ACC'][n][i]])
row('lyzgace', '$D17A', '噴射 横', [l32(0xD17A)], T['ACC']['lyzgace'][:1])
# レイノス2：機体の表（80 バイト × 8 機。主記憶の $0605DE60）はディスクの MAIN.BIN にそのまま入っているので、1 行目の頭の並びで探す
R2 = os.environ.get('LEYNOS2', D + 'leynos2/Assault Suit Leynos 2 (Japan) (Track 01).bin')
if os.path.exists(R2):
    d = open(R2, 'rb').read(); u = b''.join(d[i + 16:i + 2064] for i in range(0, len(d), 2352)); at = u.find(struct.pack('>6H', 1536, 56, 32, 32, 32, 64))
    for i in range(8):
        w = struct.unpack('>40H', u[at + 80 * i:][:80]); a = '$%08X' % (0x0605DE60 + 80 * i)
        row('機体 %d（L2）' % i, a, '歩き', [w[6] / 256], [T['L2BODY'][str(i)][1]]); row('機体 %d（L2）' % i, a, 'ダッシュ', [w[12] / 256], T['L2BODY'][str(i)][6][:1]); row('機体 %d（L2）' % i, a, '熱', [w[22], w[21], w[20], w[24]], T['L2HEAT'][str(i)])
print('\n違う行：%d' % bad); sys.exit(bad > 0)
