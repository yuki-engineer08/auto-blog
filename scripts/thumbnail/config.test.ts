import { test } from "node:test";
import assert from "node:assert/strict";
import { isThumbnailEnabled, loadConfig } from "./config";

test("リポジトリの設定ではサムネ自動生成は既定でOFF", () => {
  assert.equal(loadConfig().enabled, false);
  assert.equal(isThumbnailEnabled(loadConfig()), false);
});

test("enabled が true または未指定なら有効、false のときだけ無効", () => {
  assert.equal(isThumbnailEnabled({ enabled: true }), true);
  assert.equal(isThumbnailEnabled({}), true);
  assert.equal(isThumbnailEnabled({ enabled: false }), false);
});
