/**
 * タイトルの折り返し（純関数）。
 * - 禁則: 句読点・閉じ括弧等を行頭に置かない / 開き括弧を行末に置かない
 * - 英数字の連続（スペースで区切られない ASCII の塊）は分割しない（行幅を超える場合のみ強制分割）
 * - 所定の行数に収まらなければ文字サイズを縮小し、最小サイズでも収まらなければ末尾を省略記号で切る
 *
 * 文字幅は「全角 = 1、ASCII = 0.65、空白 = 0.3」の保守的な近似（はみ出さないよう余裕を持たせる）。
 */

/** 行頭に置いてはいけない文字 */
const NO_LINE_START = new Set(
  "、。，．,.)]}）］｝〕〉》」』】〙〗！？!?：；:;・ーゝゞぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮ…‥ヽヾ”’%".split("")
);
/** 行末に置いてはいけない文字（開き括弧類） */
const NO_LINE_END = new Set("([{（［｛〔〈《「『【〘〖“‘".split(""));

/** 折り返しの最小単位 */
interface Token {
  text: string;
  /** 空白トークンか（行頭・行末では捨てる） */
  space: boolean;
}

/** 1文字の幅（em 単位の近似） */
function charWidth(ch: string): number {
  if (ch === " " || ch === "\t") return 0.3;
  return ch.charCodeAt(0) < 0x80 ? 0.65 : 1;
}

export function textWidth(text: string): number {
  let w = 0;
  for (const ch of text) w += charWidth(ch);
  return w;
}

/** ASCII の非空白文字の連続を1トークン、空白を1トークン、それ以外は1文字1トークンに分割 */
export function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  let ascii = "";
  const flush = () => {
    if (ascii) tokens.push({ text: ascii, space: false });
    ascii = "";
  };
  for (const ch of text) {
    if (ch === " " || ch === "\t") {
      flush();
      tokens.push({ text: " ", space: true });
    } else if (ch.charCodeAt(0) < 0x80) {
      ascii += ch;
    } else {
      flush();
      tokens.push({ text: ch, space: false });
    }
  }
  flush();
  return tokens;
}

/** 幅を超える長い英数字トークンを、収まる長さに強制分割する */
function splitLongTokens(tokens: Token[], maxWidth: number): Token[] {
  const out: Token[] = [];
  for (const t of tokens) {
    if (t.space || textWidth(t.text) <= maxWidth) {
      out.push(t);
      continue;
    }
    let chunk = "";
    for (const ch of t.text) {
      if (textWidth(chunk + ch) > maxWidth) {
        out.push({ text: chunk, space: false });
        chunk = "";
      }
      chunk += ch;
    }
    if (chunk) out.push({ text: chunk, space: false });
  }
  return out;
}

const firstChar = (s: string) => [...s][0];
const lastChar = (s: string) => [...s][[...s].length - 1];

/** 指定した行幅（em 単位）で折り返した行の配列を返す（禁則処理込み） */
export function wrapLines(text: string, maxWidth: number): string[] {
  const tokens = splitLongTokens(tokenize(text.trim()), maxWidth);
  const lines: string[] = [];
  let start = 0;
  while (start < tokens.length) {
    // 行頭の空白は捨てる
    if (tokens[start].space) {
      start++;
      continue;
    }
    // 収まる限りトークンを詰める
    let end = start;
    let width = 0;
    while (end < tokens.length && width + textWidth(tokens[end].text) <= maxWidth) {
      width += textWidth(tokens[end].text);
      end++;
    }
    if (end === start) end = start + 1; // 保険: 最低1トークンは進める
    // 禁則処理: 次行の行頭が行頭禁則文字 / この行末が開き括弧なら、前のトークンを次行へ送る
    while (
      end < tokens.length &&
      end - start > 1 &&
      !tokens[end].space &&
      (NO_LINE_START.has(firstChar(tokens[end].text)) ||
        NO_LINE_END.has(lastChar(tokens[end - 1].text)))
    ) {
      end--;
    }
    const line = tokens
      .slice(start, end)
      .map((t) => t.text)
      .join("")
      .trimEnd();
    lines.push(line);
    start = end;
  }
  return lines;
}

/** 文字サイズごとの設定（大きい順）。サイズが小さいほど許容行数が増える */
export const SIZE_STEPS: { fontSize: number; maxLines: number }[] = [
  { fontSize: 68, maxLines: 2 },
  { fontSize: 58, maxLines: 3 },
  { fontSize: 50, maxLines: 3 },
  { fontSize: 42, maxLines: 4 },
  { fontSize: 36, maxLines: 4 },
];

export interface TitleLayout {
  lines: string[];
  fontSize: number;
  /** 省略記号で切ったか */
  truncated: boolean;
}

/** 行末を省略記号付きで maxWidth に収める */
function withEllipsis(line: string, maxWidth: number): string {
  const chars = [...line.trimEnd()];
  while (chars.length > 0 && textWidth(chars.join("") + "…") > maxWidth) chars.pop();
  // 省略記号の直前に行末禁則文字（開き括弧）や空白を残さない
  while (chars.length > 0 && (NO_LINE_END.has(chars[chars.length - 1]) || chars[chars.length - 1] === " ")) {
    chars.pop();
  }
  return chars.join("") + "…";
}

/**
 * タイトルを、描画領域の幅 (px) に収まるよう折り返し・縮小・省略する。
 */
export function layoutTitle(title: string, areaWidthPx: number): TitleLayout {
  for (const step of SIZE_STEPS) {
    const lines = wrapLines(title, areaWidthPx / step.fontSize);
    if (lines.length <= step.maxLines) {
      return { lines, fontSize: step.fontSize, truncated: false };
    }
  }
  // 最小サイズでも収まらない: 最大行数で切り、最終行を省略記号で締める
  const last = SIZE_STEPS[SIZE_STEPS.length - 1];
  const maxWidth = areaWidthPx / last.fontSize;
  const lines = wrapLines(title, maxWidth).slice(0, last.maxLines);
  lines[lines.length - 1] = withEllipsis(lines[lines.length - 1], maxWidth);
  return { lines, fontSize: last.fontSize, truncated: true };
}
