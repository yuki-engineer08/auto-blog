// Xの投稿文の文字数を確認する。使い方: node count.mjs <ファイル>
import { readFileSync } from "node:fs";

const file = process.argv[2];
if (!file) {
  console.error("使い方: node count.mjs <ファイル>");
  process.exit(2);
}

const text = readFileSync(file, "utf8").replace(/^﻿/, "").replace(/\r\n/g, "\n").trim();
const segmenter = new Intl.Segmenter("ja", { granularity: "grapheme" });
const graphemes = (s) => [...segmenter.segment(s)].map((g) => g.segment);

// 見たままの文字数（URL・改行込み）
const length = graphemes(text).length;

// Xの数え方: URLは23、半角英数などは1、日本語や絵文字は2（上限280）
const urls = text.match(/https?:\/\/[!-~]+/g) ?? [];
const rest = urls.reduce((s, url) => s.replace(url, ""), text);
const narrow = /^[\u0000-ჿ -‍‐-‟′-‷]+$/;
const weighted = graphemes(rest).reduce((n, g) => n + (narrow.test(g) ? 1 : 2), urls.length * 23);

const problems = [];
if (length > 210) problems.push("200文字を超えすぎ");
if (length < 170) problems.push("200文字より短い");
if (weighted > 280) problems.push("Xの上限超え");

console.log(`文字数: ${length}（目安 180〜200） / Xの換算: ${weighted}（上限 280）`);
console.log(problems.length ? `NG: ${problems.join("、")}` : "OK");
process.exit(problems.length ? 1 : 0);
