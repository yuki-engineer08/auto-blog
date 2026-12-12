---
name: blog-article
description: このプロジェクトのブログ記事（MDX）を新規作成・編集する際のルールをまとめたスキル。「記事を書いて」「下書きを公開して」のような依頼を受けたときに使う。
---

このプロジェクトのブログ記事（MDX）を書く・直すときは、以下のルールに従う。
コンテンツ構成の確定仕様は `SPEC.md` を、実際の記述例は `_TEMPLATE_1.mdx` を参照する。

## ファイルの置き場所

- 1記事 = 1フォルダ。`content/blog/{YYYY-MM-DD-slug}/index.mdx` に配置する。
- 画像・サムネイルなど記事に同梱する素材は、同じフォルダにそのまま置く（`./cover.jpg` のような相対パスで参照する）。
- `slug` は英数字とハイフンのみ（日本語・スペース・アンダースコアは使わない）。

## frontmatterの必須項目

`velite.config.ts` のZodスキーマでバリデーションされる。欠落や型違反は `npm run build` でエラーになる。

| フィールド | 型 | ルール |
|---|---|---|
| `title` | string（最大99文字） | 記事一覧・記事ページのタイトル |
| `description` | string（最大999文字） | 一覧のタイトル下に出る要約。検索（タイトル・本文）の対象にはならないが、SNSシェア時の `og:description` に使われる |
| `date` | `YYYY-MM-DD` | 一覧はこの日付の降順で並ぶ |
| `tags` | string配列 | 下記「タグ命名規則」に従う |
| `published` | boolean | `false` は下書き。一覧・ビルド出力・検索結果のいずれにも出ない。公開する記事だけ `true` にする |

### frontmatterの任意項目

| フィールド | 型 | ルール |
|---|---|---|
| `thumbnail` | 画像パス（任意） | 記事一覧の右側に表示されるサムネイル兼OGP画像。`./thumbnail.jpg` のように同梱画像を相対パスで指定する。未設定でもビルドは通り、一覧では `no img` のフォールバック表示になる |

`toc`（目次）は本文の見出しから自動生成されるフィールドで、frontmatterに書く項目ではない。

## タグ命名規則

- 英語の小文字、単語区切りはハイフン（例: `nextjs`, `claude-code`）。日本語タグは使わない。
- 新しいタグを作る前に、既存タグに当てはまらないか確認する。意味が重複するタグ（例: `next` と `nextjs`）を増やさない。
- 既存タグの実績（タグ一覧ページが整理された状態を保つため、まずここから選ぶ）:
  `nextjs`, `react`, `typescript`, `css`, `tailwind`, `velite`, `mdx`, `deploy`, `ux`, `blog`, `draft`
- 1記事に付けるタグは1〜3個程度を目安にする（多すぎるとタグ一覧が分散する）。

## カテゴリと人気の並び順（トップページ）

- トップページの「技術」「AI活用」「キャリア」の絞り込みは、記事のfrontmatterではなく `lib/categories.ts` で決まる。新しい記事は、タグから自動で振り分けられる（`career` があればキャリア、`claude-code` / `ai` があればAI活用、それ以外は技術）。自動の結果と違うカテゴリにしたいときだけ、`categoryBySlug` にslugを追記する。
- トップの「人気」の並び順は `lib/popular.ts` の `viewCounts`（記事slugごとの表示回数）で決まる。数字が大きい記事ほど上に出る。並びを変えるときは、そこの数字を書き換える。

## 画像の扱い

- **執筆を始める前に、サムネイル・本文に使いたい画像があるか、運営者に確認する。** 「すでに `photo/blog/` 等に用意済みの画像はあるか」「無ければこの記事にサムネイル・本文画像は不要か」を聞く。聞かずに画像なしで進めない（後から「実は用意していた画像がある」と分かると手戻りになるため）。
  - 運営者が「画像は無い」と答えた場合は、サムネなしで進める。自動生成は現在 OFF（後述の「サムネイル自動生成」参照）。ON にしている場合のみ `npm run thumbnail -- {slug}` を実行する（`GEMINI_API_KEY` が未設定ならその旨を伝え、設定後に再実行してもらう）。
- 記事フォルダに画像ファイルを置き、本文では `![altテキスト](./ファイル名.jpg)` で参照する。Veliteがビルド時に最適化・ハッシュ付きファイル名で `public/static/` に出力する（手動でのコピー・配置は不要）。
- alt テキストは必ず書く（空にしない）。
- サムネイル用画像は `thumbnail` フィールドで指定する（本文中の画像とは別物。本文に表示したい画像とサムネイルを兼用したい場合は、同じファイルを両方から参照してよい）。
- 画像素材は `photo/blog/` 配下に記事ごとのフォルダを用意して下書きを置いてよいが、**実際に記事で使う際は `content/blog/{記事フォルダ}/` にコピーしてから参照する**（`photo/` 配下を直接参照しない）。
- ファイル名は記事タイトルと同じにしない。英数字・ハイフンのみの短い名前にする（例: `cover.jpg`, `thumbnail.jpg`, `diagram-01.png`）。
  - 日本語名やスペース入りのファイル名は、パス参照やビルド処理で問題が起きやすいため避ける。
  - `#` `?` `&` のような記号は、URL/アンカー（目次の `#見出し名` 等）と衝突しうるため使わない。
  - 1記事1フォルダの構成上、ファイル名は「その記事フォルダ内で分かれば十分」であり、タイトルを反映する必要はない。
- サムネイルはSNSシェア時の `og:image` としても使われるため、内容が記事の趣旨を表す画像を選ぶ。

## サムネイル自動生成（運営者が画像を用意していない場合）

**現在この機能は OFF**（`scripts/thumbnail/thumbnail.config.json` の `"enabled": false`。Gemini の画像モデルが無料枠では使えず課金が必要なため）。OFF の間は `npm run thumbnail` もワークフローも何もせず正常終了するので、サムネは運営者が用意した画像（`thumbnail` フィールド）か「サムネなし」で進める。使いたくなったら `enabled` を `true` にする。

以下は ON にした場合の手順。

frontmatter を確定した後、運営者がサムネイル画像を用意していない記事では、Gemini でサムネイルを自動生成する（背景画像を Gemini で生成し、記事タイトルは自前のコードで合成する。1200x630）。

```bash
npm run thumbnail -- {YYYY-MM-DD-slug}              # 1記事（複数 slug はスペース区切り）
npm run thumbnail -- {slug} --force                 # 明示的に再生成する
npm run thumbnail -- {slug} --style clean-diagram   # 画風プリセットを個別指定（warm-illustration / clean-diagram）
```

- 事前に環境変数 `GEMINI_API_KEY` が必要（有料 API。コード・ログ・コミットに書かない）。モデルは既定 `gemini-nano-banana-2.1`、`GEMINI_IMAGE_MODEL` で上書き可。
- 成功すると記事フォルダに `thumbnail.png` が保存され、frontmatter に `thumbnail: ./thumbnail.png` が追記される（他の行・本文は変更されない）。
- キャッシュ: `thumbnail` が既に設定されている記事（手動で用意した画像を含む）は Gemini を呼ばずスキップされる。`thumbnail.png` だけ存在して frontmatter 未設定の場合は frontmatter への書き込みのみ行う。再生成は `--force` を付けたときだけ。
- 1回の実行で生成する枚数には上限がある（`scripts/thumbnail/thumbnail.config.json` の `maxGenerationsPerRun`）。超過分は生成されず警告とサマリに出る。画風の条件ルール・クロスポスト先の画像設定も同ファイルで変更する。
- API エラー時は間隔を空けて最大3回リトライし、それでも失敗した場合やキー未設定の場合（キー未設定時はリトライしない）は、サムネなしで警告を出して終了コード0で終わる。**サムネなしのまま記事の公開作業を進めてよい**（後から再実行すれば生成できる）。
- 目視確認用に Gemini を呼ばないサンプル出力もある: `npm run thumbnail:samples`（`.thumbnail-samples/` に出力。git 管理外）。
- GitHub Actions の「Generate Thumbnail」ワークフロー（手動実行のみ）からも同じ処理を実行でき、生成物があればコミット・デプロイまで行う。
- 生成したサムネがクロスポスト先（Qiita / Zenn）の本文に載るかは `thumbnail.config.json` の `crosspost` 設定（`none` 既定 / `embed-top`）で決まる。

## 執筆スタイル

- 見出しは `##`（h2）・`###`（h3）を使う。h2/h3は目次（TOC）に自動で拾われるため、見出し構成がそのまま記事の章立てになる。h1（`#`）は使わない（タイトルはfrontmatterの`title`が担う）。
- コードブロックは通常のMarkdownフェンス（` ```言語名 `）を使う。`rehype-pretty-code` が自動でシンタックスハイライトする。
- 見出し構成は内容に応じて自由に組み替えてよい（`_TEMPLATE_1.mdx` の「背景・本題・まとめ」は一例に過ぎない）。技術手順・日記・トラブルシューティング記録など、記事の性質に合わせる。
- `description` は検索結果や一覧でそのまま読まれるため、本文の冒頭を要約するつもりで1〜2文にまとめる。

## Mermaidによる図解

通常のコードフェンスで言語名を `mermaid` にすると、シンタックスハイライトではなく図として描画される（Velite側のremarkプラグインが自動変換するので、本文では普通のMarkdownとして書くだけでよい）。

````
```mermaid
graph TD
  A[開始] --> B{条件}
  B -->|Yes| C[終了]
  B -->|No| A
```
````

### よく使う図の種類

**フローチャート（処理の分岐・手順）**

```
```mermaid
graph TD
  A[リクエスト受信] --> B{認証OK?}
  B -->|Yes| C[処理を実行]
  B -->|No| D[401を返す]
  C --> E[レスポンス返却]
```
```

**シーケンス図（複数の主体間のやり取り・時系列）**

```
```mermaid
sequenceDiagram
  participant U as ユーザー
  participant F as フロントエンド
  participant API as API

  U->>F: ログインボタンを押す
  F->>API: POST /login
  API-->>F: トークンを返す
  F-->>U: ダッシュボードへ遷移
```
```

**アーキテクチャ図（システム構成）**

```
```mermaid
graph LR
  User[利用者] --> CF[CloudFront]
  CF --> S3[S3バケット]
  CF --> APIGW[API Gateway]
  APIGW --> Lambda[Lambda]
  Lambda --> DDB[DynamoDB]
```
```

**状態遷移図（ステータスの変化）**

```
```mermaid
stateDiagram-v2
  [*] --> 下書き
  下書き --> 公開済み: published: true
  公開済み --> 下書き: published: false
  公開済み --> [*]
```
```

### どんな場面で使うと効果的か

- システム構成・インフラ構成を説明するとき（文章だけでは要素間の関係が伝わりにくい）
- 処理フロー・条件分岐がある手順を説明するとき（「Aの場合はB、それ以外はC」のような分岐が複数あると文章が読みづらくなる）
- 複数のコンポーネント・サービス間でのリクエスト/レスポンスの順序を示したいとき
- ステータスやライフサイクルの遷移を示したいとき（記事のpublishedフロー、デプロイの状態など）
- 逆に、要素が1〜2個しかない単純な関係や、一文で説明できる内容には使わない（図にする手間に見合わない）。

## クロスポスト再送のテクニック（Zennレート制限対策）

Zennは新規アカウントへの投稿速度に明示的なレート制限があり（[FAQ](https://zenn.dev/faq#rate-limit)）、1回のpushで反映される記事数にも上限がある。ブロックされた記事を後日リトライする場合の注意点:

- **末尾に空行を1つ追加するだけの無害コミットは、同じ記事に対して1回しか効かない。** `scripts/crosspost/convert-mdx.ts` の `parseFrontmatter` が本文を `body.trim()` するため、mdx側の末尾空白は変換後Markdownに一切残らない。一度そのファイルでこのトリガーを使うと、2回目以降は生成後Markdownが前回と完全一致し、`push-zenn.ts` がdiffなしと判定してpush自体が発生しない（ワークフローログに `No changes detected after staging.` と出る）。
- **2回目以降の再送には、変換後も残る実質的な差分が必要。** 本文の最後（記事の実コンテンツの直後）に、Markdown標準の参照リンク定義を1行追加するとよい。

  ```
  [crosspost-retry-YYYYMMDD]: <https://zenn.dev/faq#rate-limit> "re-send trigger"
  ```

  これはCommonMark標準の構文で、remark/velite・Qiita・Zennいずれのレンダラーでも可視テキストとして表示されず、`removeMdxComponents`（PascalCaseのJSXタグのみ除去）にも引っかからないため安全。
- **生のHTMLコメント（`<!-- -->`）は使わない。** `velite.config.ts` に `rehype-raw` が設定されておらず、MDXコンパイルでの安全性が未検証のため避ける。
- 再送前に、対象記事のURLを直接 `https://zenn.dev/{ユーザー名}/articles/{slug}` で開いて404かどうか確認する。ワークフローの成否（success）はzenn-articlesリポジトリへのgit push成功を意味するだけで、Zenn上で実際に公開されたかどうかは別。
- レート制限による失敗が続く場合、短時間で連続リトライしない（アカウント制限悪化のリスク）。日を改めてから試す。

## 完了条件（公開前チェック）

- [ ] 執筆前に、サムネイル・本文用の画像の有無を運営者に確認した
- [ ] frontmatterの必須項目（`title`, `description`, `date`, `tags`, `published`）がすべて設定されている
- [ ] `npm run dev` で記事が正しく表示される（見出し・画像・コードブロック・目次を含む）
- [ ] 本文中の画像にすべて alt テキストがある
- [ ] 運営者がサムネイルを用意していない場合、`npm run thumbnail -- {slug}` を実行した（失敗してサムネなしになった場合は、その旨を把握した上で進める）
- [ ] Mermaid図を使った場合、`npm run dev` で図が正しく描画されている（構文エラー時はエラー表示になる）
- [ ] タグが既存タグの命名規則に沿っている（不要な重複タグを作っていない）
- [ ] 公開する場合は `published: true` になっている（下書きのまま残す場合は `false` を維持）
- [ ] `npm run build` がエラーなく完了する
- [ ] 公開時は `git add` → `commit` → `push`（push後、GitHub Actionsが自動でビルド・S3/CloudFrontへデプロイする）
