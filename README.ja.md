# dataform-catalog

[Dataform](https://github.com/dataform-co/dataform) プロジェクト向けの、`dbt docs` 相当の静的カタログ・リネージビューアです。`dataform compile --json` の結果から `index.html` を1枚生成します。
BigQueryには接続しないので認証は不要です。

[English](README.md)

![リネージを絞り込み、アクションの詳細ページを開くデモ](https://raw.githubusercontent.com/genshun9/dataform-catalog/main/docs/demo.gif)

## 使い方

Dataformプロジェクトのルートで以下を実行します。

```sh
npx dataform-catalog generate
npx dataform-catalog serve
```

- `generate` はプロジェクトをコンパイルし `dataform-catalog/index.html` を書き出します。
- `serve` はそのフォルダをlocalhostで配信します。
- 出力先やポートなどのオプションは `npx dataform-catalog --help` で確認できます。

## 必要なもの

- Node.js 22以上。
- Dataform CLI（`@dataform/cli`）。

## カタログに出るもの

- アクション（table、view、incremental、operation、notebook、assertion、declaration）ごとのページ。description、記述済みのカラム、依存関係、assertion、compile済みのSQLコード、ソースファイルを表示します。
- プロジェクト全体のリネージグラフと、各ページの1ホップのグラフ。
- 名前・説明・カラム・タグ・SQLを対象にした検索。

### リネージグラフの絞り込み

リネージページは最初、プロジェクト全体を対象にします。画面上部の操作欄と、グラフ上のアクションをクリックすると開くカードから絞り込めます。

- **Start from**: 起点にするアクションを1つ以上選ぶと、その系統だけを表示します。上流（Dependencies）と下流（Dependents）は、それぞれ含めるかどうかを選べます。
- **Filter**: タグ、データセット、種別で絞ります。上流・下流はプロジェクト全体で辿るので、フィルタで外れたアクションの先にあるアクションも見つかります。
- **Hide**: カードから、アクション単体、または上流ごと・下流ごと非表示にできます。

assertionと、どこにもつながっていないアクションは、指定するまで表示しません。数百アクションを超えるグラフは、描画の前に確認を挟みます。

## ライセンス

MIT
