import { test } from "node:test";
import assert from "node:assert/strict";
import { readArticleMeta, setThumbnail } from "./frontmatter";

const mk = (eol: string, extra = "") =>
  [
    "---",
    "title: タイトル",
    "description: >-",
    "  要約です。",
    "date: '2026-01-01'",
    "tags:",
    "  - aws",
    "qiita_id: abc123",
    extra,
    "published: true",
    "---",
    "",
    "本文です。",
    "thumbnail: ./not-frontmatter.png",
    "",
  ]
    .filter((l, i) => !(l === "" && i === 8))
    .join(eol);

for (const [name, eol] of [["LF", "\n"], ["CRLF", "\r\n"]] as const) {
  test(`${name}: thumbnail 行を挿入し、他のバイトは不変`, () => {
    const raw = mk(eol);
    const out = setThumbnail(raw, "./thumbnail.png");
    // 挿入した1行を取り除くと元に戻る
    assert.equal(out.replace(`thumbnail: ./thumbnail.png${eol}`, ""), raw);
    assert.ok(out.includes(`qiita_id: abc123${eol}published: true`));
    // 本文中の thumbnail: 行は触られない
    assert.ok(out.endsWith(`thumbnail: ./not-frontmatter.png${eol}`));
    assert.equal(readArticleMeta(out).hasThumbnail, true);
  });

  test(`${name}: 既存の thumbnail 行は置換され、他は不変`, () => {
    const raw = mk(eol, "thumbnail: ./old.jpg");
    const out = setThumbnail(raw, "./thumbnail.png");
    assert.equal(out, raw.replace("thumbnail: ./old.jpg", "thumbnail: ./thumbnail.png"));
  });
}

test("readArticleMeta: title/description/tags/thumbnail を読む", () => {
  const meta = readArticleMeta(mk("\n"));
  assert.equal(meta.title, "タイトル");
  assert.equal(meta.description, "要約です。");
  assert.deepEqual(meta.tags, ["aws"]);
  assert.equal(meta.hasThumbnail, false);
});

test("frontmatter が無ければエラー", () => {
  assert.throws(() => setThumbnail("本文のみ", "./thumbnail.png"));
});
