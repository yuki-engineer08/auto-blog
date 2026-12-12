export type RelativeDate = {
  /** 「今日」「昨日」「5日前」「2週間前」「3か月前」のような表示 */
  label: string;
  /** 新しい記事（7日以内）か */
  isNew: boolean;
};

/** 新着の印（NEW）を付ける日数 */
export const NEW_WITHIN_DAYS = 7;

/** 日本時間の今日の日付を `YYYY-MM-DD` で返す */
function todayInJapan(now: Date): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tokyo" }).format(now);
}

function toUtcDays(isoDate: string): number {
  const [y, m, d] = isoDate.slice(0, 10).split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

/**
 * 記事の日付（`YYYY-MM-DD`）が、日本時間の今日から見てどれくらい前かを返す。
 * 記事の日付には時刻が無いので、「10時間前」のような表示はできず、日単位になる。
 */
export function getRelativeDate(isoDate: string, now: Date = new Date()): RelativeDate {
  const days = toUtcDays(todayInJapan(now)) - toUtcDays(isoDate);

  let label: string;
  if (days <= 0) label = "今日";
  else if (days === 1) label = "昨日";
  else if (days < 7) label = `${days}日前`;
  else if (days < 28) label = `${Math.floor(days / 7)}週間前`;
  else if (days < 365) label = `${Math.max(1, Math.floor(days / 30))}か月前`;
  else label = `${Math.floor(days / 365)}年前`;

  return { label, isNew: days >= 0 && days <= NEW_WITHIN_DAYS };
}
