# 重装機兵 THIRD LAW

[開発版を遊ぶ](https://sayaborg.github.io/thirdlaw/?dev=1) · [設計](docs/DESIGN.md) · [残作業](docs/PLAN.md) · [開発手順](AGENTS.md)

ヴァルケン、レイノス、レイノス2 の 40 面を、共通の物理で遊ぶ非公式ファンゲームです。権利者とは関係ありません。22 のミッションから出撃先を選び、別作品の機体でも遊べます。

## 遊び方

ミッションと機体を選び、Enter で出撃します。M で選択画面に戻ります。

| 操作 | キー |
|---|---|
| 歩く・しゃがむ・ダッシュ | A / D・S・Shift |
| ジャンプ・噴射 | Space・空中で長押し |
| 照準・射撃・主砲または副武器 | マウス・左クリック・右クリックまたは E |
| 武器切り替え・盾・一時停止 | Q・C・P |

無重力では W / A / S / D で移動します。レイノス2 の機体は方向＋Space で加速します。タッチでは左スティックを最大まで倒します。過熱すると冷えるまで噴射できません。

## 手元で動かす

開発ブランチは [stage2-zero-g](https://github.com/sayaborg/thirdlaw/tree/stage2-zero-g) です。リポジトリのルートで次のコマンドを実行します。ビルドには Python 3 があれば十分です。ROM は不要です。

```sh
python3 tools/build.py
python3 -m http.server 8124 --bind 127.0.0.1 --directory dist
```

[ローカル開発版](http://127.0.0.1:8124/?dev=1) を開きます。`?dev=1` を外すと公開準備中の案内が出ます。
