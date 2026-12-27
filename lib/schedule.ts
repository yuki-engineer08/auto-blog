/**
 * 予約投稿の判定。frontmatterの `date` が日本時間の今日より先の記事は、まだ出さない。
 * ビルド（velite.config.ts）と、Qiita/Zennへの転載（scripts/crosspost）の両方が使う。
 */
export function todayInJapan(now: Date = new Date()): string {
  return new Date(now.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** date は "YYYY-MM-DD"（後ろに時刻が付いていてもよい）か Date */
export function isScheduled(date: string | Date, now: Date = new Date()): boolean {
  const day = (date instanceof Date ? date.toISOString() : String(date)).slice(0, 10);
  return day > todayInJapan(now);
}
