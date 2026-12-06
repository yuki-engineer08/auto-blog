import { test } from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "./config";
import { resolvePreset } from "./style";
import { buildPrompt, NO_TEXT_INSTRUCTION } from "./prompt";
import { DEFAULT_IMAGE_MODEL, redactSecrets, resolveModelId } from "./gemini";

const config = loadConfig();

test("画風: ルール非該当は既定値", () => {
  assert.equal(resolvePreset(config, ["unknown-tag"]), config.defaultPreset);
  assert.equal(resolvePreset(config, []), config.defaultPreset);
});

test("画風: タグの条件ルールに応じて選ばれる", () => {
  assert.equal(resolvePreset(config, ["terraform"]), "clean-diagram");
  assert.equal(resolvePreset(config, ["career"]), "warm-illustration");
  assert.equal(resolvePreset(config, ["AWS"]), "clean-diagram");
});

test("画風: CLI 指定が最優先、未定義名はエラー", () => {
  assert.equal(resolvePreset(config, ["terraform"], "warm-illustration"), "warm-illustration");
  assert.throws(() => resolvePreset(config, [], "nope"));
});

test("プロンプトに文字を入れない指示・画風・タイトル要約が含まれる", () => {
  const p = buildPrompt({
    title: "テストタイトル",
    description: "テスト要約",
    preset: config.presets["clean-diagram"],
  });
  assert.ok(p.includes(NO_TEXT_INSTRUCTION));
  assert.ok(p.includes("文字・ロゴ"));
  assert.ok(/NO text/.test(p));
  assert.ok(p.includes(config.presets["clean-diagram"].prompt));
  assert.ok(p.includes("テストタイトル") && p.includes("テスト要約"));
});

test("モデル ID: 未設定は既定、GEMINI_IMAGE_MODEL で上書き", () => {
  assert.equal(DEFAULT_IMAGE_MODEL, "gemini-nano-banana-2.1");
  assert.equal(resolveModelId({}), "gemini-nano-banana-2.1");
  assert.equal(resolveModelId({ GEMINI_IMAGE_MODEL: "gemini-3.1-flash-image" }), "gemini-3.1-flash-image");
});

test("キー文字列は伏せ字になる", () => {
  assert.equal(redactSecrets("bad key secret-123 here", "secret-123"), "bad key *** here");
  assert.ok(!redactSecrets("key=" + "AIza" + "x".repeat(30), undefined).includes("AIza"));
});
