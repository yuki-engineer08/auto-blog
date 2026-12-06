import { test } from "node:test";
import assert from "node:assert/strict";
import { layoutTitle, wrapLines, textWidth } from "./layout";

const AREA = 1040;

test("短いタイトルは1行・最大サイズで省略なし", () => {
  const r = layoutTitle("介護職がAWSを学ぶ理由", AREA);
  assert.equal(r.lines.length, 1);
  assert.equal(r.fontSize, 68);
  assert.equal(r.truncated, false);
});

test("長いタイトルは折り返され、行頭に句読点・閉じ括弧が来ない", () => {
  const title =
    "介護職の私がTerraformでCI/CDを構築した話、そして「やってよかった」と心から思えた3つの理由と、これから始める人へのアドバイス（体験談）";
  const r = layoutTitle(title, AREA);
  assert.ok(r.lines.length >= 2);
  for (const line of r.lines) {
    assert.ok(!/^[、。，．）」』】）！？：・ー]/.test(line), `行頭禁則違反: ${line}`);
    assert.ok(!/[（「『【(]$/.test(line), `行末禁則違反: ${line}`);
    assert.ok(textWidth(line) * r.fontSize <= AREA, `はみ出し: ${line}`);
  }
  // 文字が欠けていない
  assert.equal(r.lines.join(""), title);
});

test("禁則: 句読点が行頭に来るはずの位置では直前の文字ごと次行へ送る", () => {
  // 幅5文字: 「あいうえお」で満杯、次が「、」
  const lines = wrapLines("あいうえお、かきくけこ", 5);
  assert.deepEqual(lines, ["あいうえ", "お、かきく", "けこ"]);
});

test("記号・英数字混在: 英数字の連続は途中で分割されない", () => {
  const title = "Next.js 16 × Velite で SSG ブログを作る：`output: export` の落とし穴と 403 対策【完全版】";
  const r = layoutTitle(title, AREA);
  const words = ["Next.js", "Velite", "SSG", "`output:", "export`", "403"];
  for (const w of words) {
    assert.ok(
      r.lines.some((l) => l.includes(w)),
      `"${w}" が行をまたいで分割された: ${JSON.stringify(r.lines)}`
    );
  }
  for (const line of r.lines) {
    assert.ok(textWidth(line) * r.fontSize <= AREA, `はみ出し: ${line}`);
    assert.ok(!/^[】）」、。：]/.test(line));
  }
  assert.equal(r.lines.join("").replace(/ /g, ""), title.replace(/ /g, ""));
});

test("行幅より長い英数字のみ強制分割される", () => {
  const lines = wrapLines("a".repeat(30), 10);
  assert.ok(lines.length >= 2);
  for (const l of lines) assert.ok(textWidth(l) <= 10);
});

test("極端に長いタイトルは最小サイズで末尾が省略記号になり、はみ出さない", () => {
  const r = layoutTitle("あ".repeat(300), AREA);
  assert.equal(r.truncated, true);
  assert.ok(r.lines[r.lines.length - 1].endsWith("…"));
  for (const line of r.lines) assert.ok(textWidth(line) * r.fontSize <= AREA);
});
