"""レイノス2：傷の計算の表を原作の主記憶から取り出し、武器ごと・敵の弾ごとの傷を出す（解析 43）。
  python3 romtools/leynos2_damage.py dump <状態ファイル>   # 表を assets/original/romdata/leynos2/damage_tables.json へ（原作のデータ）
  python3 romtools/leynos2_damage.py table                  # 武器の表（weapon_rows.json）と合わせて、傷の一覧を出す
傷の式（プ：$06033088。実：MG-120 と任務 1 の敵の弾で確かめた）
  的が敵（装甲の番号 k ≥ 0）：傷 ＝ 四捨五入((威力 × 係数[k][種類] − 引く値[k][種類]) ÷ 10000)。0 以下なら 0。
  的が自機（装甲の番号 −1）：同じ式を自機の表で出し、24/16 倍（切り捨て）。
  威力は近・中・遠の 3 つ。自機の武器は弾が出てからのフレーム数 a で、a < 行[44] なら近、a < 行[45] なら中、それ以外は遠。
  敵の弾は a ≤ 記録[0] なら近、a ≤ 記録[1] なら中、それ以外は遠。種類は武器の行の 4 バイト目の下 2 ビット、敵の弾は記録の 2 バイト目。"""
import sys, json, struct, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'original', 'romdata', 'leynos2', 'damage_tables.json')
def dump(st):
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from saturn_emu import Sat
    e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/' + st, 'rb').read()); e.run(1)
    L = lambda a: struct.unpack('>i', bytes(e.peek8(a + k) for k in range(4)))[0]; H = lambda a: e.peek16(a)
    enemy = [[[L(0x06039470 + k * 32 + t * 8), L(0x06039470 + k * 32 + t * 8 + 4)] for t in range(3)] for k in range(58)]   # 58 行（$06039470〜$06039BAF。検証 34.1）
    player = [[L(0x0602527C + k * 24 + t * 8), L(0x0602527C + k * 24 + t * 8 + 4)] for t in range(3) for k in (1,)]
    shots = {}
    for k in range(45):   # 45 記録（$060390EC〜$0603945C。検証 34.1）
        a = 0x060390EC + k * 20; b = [e.peek8(a + i) for i in range(4)]
        if b[2] > 2: continue
        shots['%08X' % a] = {'near': b[0], 'mid': b[1], 'type': b[2], 'pw': [H(a + 4), H(a + 6), H(a + 8)]}
    json.dump({'src': st, 'enemy_armor': enemy, 'player_armor': player, 'player_mult': [24, 16], 'enemy_shots': shots}, open(OUT, 'w'), indent=1)
    print('書いた', OUT)
def hurt(p, row):
    v = p * row[0] - row[1]; return int(v / 10000 + 0.5) if v > 0 else 0
def table():
    T = json.load(open(OUT)); R = json.load(open(os.path.join(ROOT, 'assets/original/romdata/leynos2/weapon_rows.json'))); N = json.load(open(os.path.join(ROOT, 'assets/original/romdata/leynos2/weapon_names.json')))
    print('| 番号 | 名前 | 種類 | 弾の命（f） | 近／中の境（f） | 威力 近・中・遠 | 敵（装甲 0）への傷 近・中・遠 |'); print('|---|---|---|---|---|---|---|')
    for k in sorted(R, key=int):
        if int(k) < 11 or k not in N: continue
        bb = b''.join(struct.pack('>H', v) for v in R[k]); ty = bb[4] & 3; pw = struct.unpack('>3H', bb[38:44])
        d = [hurt(p, T['enemy_armor'][0][ty]) if p < 60000 else '—' for p in pw]
        print('| %s | %s | %d | %d | %d／%d | %s | %s |' % (k, N[k], ty, bb[32], bb[44], bb[45], '・'.join(str(p) if p < 60000 else '—' for p in pw), '・'.join(map(str, d))))
    print(); print('| 敵の弾の記録 | 種類 | 近／中の境（f） | 威力 近・中・遠 | 自機への傷 近・中・遠 |'); print('|---|---|---|---|---|')
    for a, q in T['enemy_shots'].items():
        print('| $%s | %d | %d／%d | %s | %s |' % (a, q['type'], q['near'], q['mid'], '・'.join(map(str, q['pw'])), '・'.join(str(hurt(p, T['player_armor'][q['type']]) * 24 // 16) for p in q['pw'])))
if __name__ == '__main__':
    dump(sys.argv[2]) if sys.argv[1] == 'dump' else table()
