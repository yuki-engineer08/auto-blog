type BarChartItem = {
  label: string;
  value: number;
  highlight?: boolean;
};

type BarChartProps = {
  title: string;
  /** 値の後ろに付ける単位（"%" や "円"） */
  unit?: string;
  /** 小数点以下の桁数 */
  digits?: number;
  /** 棒の起点。0以外にすると、グラフの下に注記が出る */
  min?: number;
  items: BarChartItem[];
};

/**
 * 本文用の横棒グラフ。棒の長さは、起点（min、既定は0）から最大値までに対する割合をCSSの幅で出す。
 * QiitaとZennへの転載ではタグごと取り除かれる（scripts/crosspost/convert-mdx.ts）ので、
 * 同じ数字の表を本文に残して使う。属性の文字列に ">" を入れると取り除けなくなる。
 */
export function BarChart({ title, unit = "", digits = 0, min = 0, items }: BarChartProps) {
  const max = Math.max(...items.map((item) => item.value), 0);
  const width = (value: number) =>
    max > min ? `${(Math.max(value - min, 0) / (max - min)) * 100}%` : 0;
  const format = (value: number) =>
    value.toLocaleString("ja-JP", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }) + unit;

  return (
    <figure className="not-prose my-7 rounded-lg border border-line bg-white p-4 sm:p-5">
      <figcaption className="mb-3 text-sm font-bold text-ink">{title}</figcaption>
      <ul className="space-y-3">
        {items.map((item) => (
          <li
            key={item.label}
            className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 text-sm sm:grid-cols-[11rem_1fr_5.5rem]"
          >
            <span className={item.highlight ? "font-bold text-ink" : "text-ink-dim"}>
              {item.label}
            </span>
            <span
              className={`text-right tabular-nums text-ink sm:order-3 ${item.highlight ? "font-bold" : ""}`}
            >
              {format(item.value)}
            </span>
            <span aria-hidden="true" className="col-span-2 sm:order-2 sm:col-span-1">
              <span
                className={`block h-3.5 rounded-r ${item.highlight ? "bg-flag" : "bg-signal/50"}`}
                style={{ width: width(item.value) }}
              />
            </span>
          </li>
        ))}
      </ul>
      {min !== 0 && (
        <p className="mt-3 text-xs text-ink-dim">※棒は{format(min)}から表示しています</p>
      )}
    </figure>
  );
}
