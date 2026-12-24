# レイノス 解析 25：面ごとの音楽を録って、試作で鳴らす（試作 123）

2026-12-02。実機（エミュレータ）で録った（実）。

- 道具はヴァルケンと同じ `romtools/valken_bgm.py`（4 つ目の引数に `l`）。メガドライブの音の出力は 44100 Hz、2 チャンネル。
- 効果音を減らすため、毎フレーム、物の枠（`$FFB3A0`〜`$FFB710`、$2C おき）の処理の番地を 0 にし、自機の耐久力（`$FFB044`）を 16 に保った。何も押さない。
- 面と状態ファイル（`assets/original/romdata/states/leynos/`）：1＝st_stage1、2＝st_stage2_play、3＝st_stage3_play、4a＝st_stage4_play、4b＝st_scene4b、4c＝st_scene4c、5＝st_stage5_play、6a＝st_stage6_play、6b＝st_scene6b、6c＝st_scene6c、7a＝st_stage7_play、7b＝st_scene7b、8a＝st_stage8_play、8b＝st_auto8_EB2A、8c＝st_scene8c。それぞれ 180 秒。
  〔訂正 検証 583.4〕`st_stage1`・`st_stage8_play` は武器を選ぶ画面の状態で、`l_1` と `l_8a` は面の曲でない。面の曲は 1 面目が 0（3 面目と同じ）、8a が 7（8b と同じ）。
- 試作に入れるのは MP3（48 kbps）の `assets/original/sound/leynos/l_<面>.mp3`（15 曲）。生の録音はリポジトリの外（`/home/claude/work/bgm_raw/ly`）。
- 15 秒ごとの音の大きさを見ると、2・4a・6a はほぼ同じ並び（同じ曲と思われる。推定）。4c は 45 秒あたりから小さくなった（場面の出来事か、曲の切りかわりか未確認）。
- 試作 123：レイノス 1 面目は `l_1`、ほかの面は面の名前の曲を、繰り返して鳴らす。180 秒をそのまま繰り返すので、つなぎ目で途切れる。効果音はまだ。
