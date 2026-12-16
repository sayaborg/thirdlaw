# レイノス（MD）：機体の値の組（36 バイト）と、砲の表（18 バイト）を全部探して表にする。
# 探し方：共通の処理を呼ぶ直前の「a5 に番地を入れる命令」を ROM の $2000〜$8000 から拾う。
import struct, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import leynos_spawners as SP
R = SP.R; W = lambda a: struct.unpack('>H', R[a:a + 2])[0]; L = lambda a: struct.unpack('>I', R[a:a + 4])[0]
S16 = lambda v: v - 65536 if v >= 32768 else v; S32 = lambda v: v - (1 << 32) if v >= 1 << 31 else v; S8 = lambda v: v - 256 if v >= 128 else v
def calls(targets):
    """targets を呼ぶ命令の番地と、呼び先"""
    out = []
    for a in range(0x2000, 0x8000, 2):
        op = W(a)
        if op in (0x6100, 0x6000) and (a + 2 + S16(W(a + 2))) in targets: out.append((a, a + 2 + S16(W(a + 2))))
        elif op in (0x4EB9, 0x4EF9) and L(a + 2) in targets: out.append((a, L(a + 2)))
    return out
def a5_before(a):
    for back in (4, 6, 8, 10, 12):
        b = a - back
        if W(b) == 0x3A7C and back == 4: return W(b + 2)                    # movea.w #imm,a5
        if W(b) == 0x4BF9 and back == 6: return L(b + 2)                    # lea abs.l,a5
        if W(b) == 0x4BFA and back == 4: return b + 2 + S16(W(b + 2))       # lea d16(pc),a5
    return None
if __name__ == '__main__':
    MOV = {0xCEFC: '空中/無重力', 0xCF04: '空中', 0xCF5E: '地上', 0xCFE4: '無重力'}
    sets = {}
    for a, t in calls(MOV):
        v = a5_before(a)
        if v: sets.setdefault(v, []).append('%04X' % a)
    print('## 機体の値の組（%d 個）' % len(sets))
    print('| 値の組 | 撃つ処理 | 弾の出る位置（横） | 歩きの加速 | 歩きの最高速 | 跳ぶ速さ | 絵 | 状態の処理（+18〜） | 無重力の加速（+20） | 呼ぶ所 |'); print('|---|---|---|---|---|---|---|---|---|---|')
    for v in sorted(sets):
        st = ' '.join('%04X' % W(v + 0x18 + 2 * i) for i in range(3)); long = W(v + 0x1C) != 0 and 0x2000 <= W(v + 0x1C) < 0x8000   # 3 つ目の状態（無重力）があるものだけ 36 バイト。無ければ 28 バイトで、+20 は次の組の頭
        print('| $%04X | $%04X | %d | %.4f | %.4f | %.3f | $%04X | %s | %s | %s |' % (v, L(v) & 0xFFFFFF, S16(W(v + 4)), S32(L(v + 6)) / 65536, S32(L(v + 0xA)) / 65536, S32(L(v + 0x14)) / 65536, W(v + 0xE), st if long else st[:9] + ' —', ('%.4f' % (S32(L(v + 0x20)) / 65536)) if long else '—', ' '.join(sets[v][:4])))
    GUN = {0x5DB2: 'いつも', 0x5E4C: '向きで左右を返す・角度の範囲つき', 0x5EBE: '絵のある向きだけ'}
    guns = {}
    for a, t in calls(GUN):
        v = a5_before(a)
        if v: guns.setdefault(v, set()).add(GUN[t])
    print('\n## 砲の表（%d 個）' % len(guns))
    print('| 砲 | ずれ（横, 縦） | 撃つ条件（フレーム AND 値 ＝ 値） | 弾の速さの表 | 的の枠 | 絵の表 | 弾を出す処理 | 読み方 |'); print('|---|---|---|---|---|---|---|---|')
    SPD = {0x27D6: '10', 0x2696: '6', 0x2556: '2.5'}
    for v in sorted(guns):
        m, p = W(v + 2), W(v + 4); sp = L(v + 6)
        hit = [f for f in range(256) if f & m == p]
        print('| $%04X | %d, %d | AND $%X ＝ %d（256 フレームに %d 回：%s…） | %s | $%04X | $%04X | $%04X | %s |' % (v, S8(R[v]), S8(R[v + 1]), m, p, len(hit), ','.join(map(str, hit[:5])), SPD.get(sp, '$%X' % sp) + ' px/フレーム' if sp in SPD else '$%X' % sp, W(v + 0xA), W(v + 0xC), L(v + 0xE) & 0xFFFFFF, '／'.join(sorted(guns[v]))))
