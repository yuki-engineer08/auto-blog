/**
 * トップページの「人気」の並び順に使う、記事ごとの表示回数。
 * 今はサイトからアクセス数を取れないので、手で書いた数字で並べる。
 * 数字が大きい記事ほど上に出る（同じ数字・未記入の記事は、日付の新しい順）。
 *
 * 初期値は、Google Analytics 4 の直近90日の表示回数（2026-12-12時点）。
 * 並びを変えたいときは、ここの数字を書き換える。あとでGA4の数字を自動で入れる形に
 * 差し替えるときも、この `viewCounts`（slug → 表示回数）の中身だけを置き換えればよい。
 */
export const viewCounts: Record<string, number> = {
  "2026-10-22-vrchat-avatar-optimization": 15,
  "2026-08-11-unity-game-japanese-translation-mod-ai-agent": 10,
  "2026-12-06-caregiver-to-in-house-se-first-week": 10,
  "2026-07-27-spec-md-practical-guide": 8,
};

export function getViewCount(slug: string): number {
  return viewCounts[slug] ?? 0;
}
