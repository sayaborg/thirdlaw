"""ガンハザード：効果音を番号ごとに録る。
  python3 romtools/gunhazard_se.py 出力フォルダ [番号（16 進）…]   番号を書かなければ、表 USE の全部。切り出しは se_cut.py
音の係（ROM の $EA:0004）への頼みは主記憶 $1F00：命令（$10 曲、$18・$19 効果音 2 つの口、$8C・$8D 左右の位置）、$1F01 番号、$1F02 左右の位置（$80 がまん中）。
頼みは、口ごとの枠（$1EB4 の旗 $E0 と、次のバイトの番号。$1EBC の強さと、次のバイトの左右の位置）に書くと、次のフレームに送られる。
曲は、命令 $10 の処理（$EA:01A1）を何もせずに戻る形に替えて止める。替えた ROM は一時ファイルにだけ置く（gunhazard.py）。
録った音は原作のもの。assets/original/ の下にだけ置く。"""
import os
import sys
import wave

import numpy as np

import gunhazard as G

# 番号 → 何の音か（操作を 1 つずつして、その時に頼まれた番号を見た。実）
USE = {'07': '結果の画面で行が出る', '06': '結果の画面で終わりの行が出る', '77': '運び屋がポッドを背に載せる', '98': '扉の▽の印（32 f ごと）', '6a': 'スレイプニルの頭が外れる', '16': '会話を先へ送る', '18': '耐久が 1/4 以下の間の警報（32 f ごと）', '4b': '回る弾を撃つ', '3f': 'ヘリの回る翼（鳴り続ける）', '4f': '面 7-7 の列車（鳴り続ける）', '39': '砲艦の筒が開く', '3c': '面 7-7 の爆弾を置く', '0a': '修理キットと弾を取る', '0b': '品・武器・お金を取る', '0f': '跳ぶ', '10': '着地', '11': '噴射（鳴り続ける）', '12': 'ダッシュ（鳴り続ける）', '19': 'バルカン（敵の銃も）', '1a': 'アッパーバルカン', '1b': '薬莢が床に落ちる', '1d': 'ショットガン', '1f': 'レーザー（鳴り続ける）', '25': 'レーザーの終わり',
       '22': 'スパークショット（鳴り続ける）', '8c': 'パラライザー', '26': '盾を構える・下ろす、殴る', '27': '拳が当たる', '2a': 'ホーミング・ポッド', '2b': '投げる物（グレネード・地雷など）', '2c': 'ナパーム・グレネードが跳ねる', '2f': '面 6-7 の将軍の拳から出る弾', '2d': 'ファイアーバーナー', '34': 'ガンポッドの銃', '37': 'バウンスショット', '38': 'バズーカ', '4c': '砲台と戦車の球', '4d': '砲弾が割れる', '4e': '重い機体の銃', '5b': '人の銃', '67': '弾の爆発・当たり', '68': '箱が壊れる', '69': '機体に当たる', '6d': '弾が壁に当たる', '8b': 'レロスの爆発 1', '8f': '自機が壊れる（1 回だけ）', '8d': 'レロスの爆発 2', '97': 'ナパームガン'}
SONG = 0x2A01A1


def main(out, *ids):
    G.data[SONG:SONG + 2] = b'\x80\xf1'
    g = G.Game(); g.start(0, '5-1'); e, m = g.e, g.e.data.memory; rate = int(e.em.get_audio_rate()); os.makedirs(out, exist_ok=True)
    for no in [None] + list(ids or USE):
        e.load(g.at); buf = []
        for f in range(200):
            if f == 10 and no:
                for a, v in ((0x1EB5, int(no, 16)), (0x1EBC, 0x7F), (0x1EBD, 0x80), (0x1EB4, 0xE0)):
                    m.assign(0x7E0000 + a, '|u1', v)
            e.step([]); buf.append(e.em.get_audio().copy())
        a = np.concatenate(buf).astype(np.int16); on = np.nonzero(np.abs(a).max(1) > 60)[0]
        print(no or '頼まない時', USE.get(no, ''), '大きさの最大', int(np.abs(a).max()), '鳴る所 %.2f〜%.2f 秒' % (on[0] / rate, on[-1] / rate) if len(on) else '無音')
        if not no or not len(on): continue
        with wave.open(os.path.join(out, f'g_se{no}.wav'), 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(rate); w.writeframes(a[on[0]:].tobytes())


if __name__ == '__main__':
    main(*sys.argv[1:])
