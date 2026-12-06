/**
 * Gemini（Nano Banana 系画像生成モデル）の呼び出し、モデル ID 解決、リトライ、
 * エラーメッセージからの API キー伏せ字処理。
 *
 * 呼び出し側は「プロンプト -> 画像 Buffer」の ImageGenerator だけに依存するので、
 * テストでは差し替え（モック）できる。
 */
import { GoogleGenAI } from "@google/genai";

/** プロンプトから背景画像（バイナリ）を生成する関数のインターフェース */
export type ImageGenerator = (prompt: string) => Promise<Buffer>;

/** 既定のモデル ID（変更はこの1か所のみ）。GEMINI_IMAGE_MODEL で上書きできる */
export const DEFAULT_IMAGE_MODEL = "gemini-nano-banana-2.1";

/** 使用するモデル ID を決める（環境変数が空でなければ優先） */
export function resolveModelId(env: Record<string, string | undefined> = process.env): string {
  const override = env.GEMINI_IMAGE_MODEL?.trim();
  return override ? override : DEFAULT_IMAGE_MODEL;
}

/** Gemini 起因の失敗（キー未設定・API エラー等）。CLI は警告にして続行する */
export class GeminiError extends Error {}

/**
 * ログに出す文字列から API キーを伏せ字にする。
 * 渡されたキーそのもの、および Google API キーの典型形式 (AIza...) を対象にする。
 */
export function redactSecrets(message: string, apiKey?: string): string {
  let out = message;
  if (apiKey) out = out.split(apiKey).join("***");
  return out.replace(/AIza[0-9A-Za-z_-]{20,}/g, "***");
}

/** 実際の Gemini API を呼ぶ ImageGenerator を作る */
export function createGeminiGenerator(opts: { apiKey: string; model: string }): ImageGenerator {
  const ai = new GoogleGenAI({ apiKey: opts.apiKey });
  return async (prompt) => {
    const response = await ai.models.generateContent({
      model: opts.model,
      contents: prompt,
      config: {
        responseModalities: ["IMAGE"],
        imageConfig: { aspectRatio: "16:9" },
      },
    });
    // 返却パーツの中から最初のインライン画像（base64）を取り出す
    const parts = response.candidates?.[0]?.content?.parts ?? [];
    for (const part of parts) {
      if (part.inlineData?.data) {
        return Buffer.from(part.inlineData.data, "base64");
      }
    }
    throw new Error("Gemini response did not contain an image");
  };
}

/** リトライ間隔（ミリ秒）。回数ごとに延ばす。長さ = 最大リトライ回数（3回） */
export const RETRY_DELAYS_MS = [3000, 9000, 27000];

export type Sleep = (ms: number) => Promise<void>;
export const realSleep: Sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * 画像生成を呼び、失敗したら間隔を空けてリトライする（初回 + 最大3回リトライ）。
 * 全て失敗したら最後のエラーを GeminiError（キー伏せ字済み）として投げる。
 */
export async function generateWithRetry(
  generate: ImageGenerator,
  prompt: string,
  opts: {
    sleep?: Sleep;
    delaysMs?: number[];
    apiKey?: string;
    onRetry?: (attempt: number, waitMs: number, message: string) => void;
  } = {}
): Promise<Buffer> {
  const sleep = opts.sleep ?? realSleep;
  const delays = opts.delaysMs ?? RETRY_DELAYS_MS;
  let lastMessage = "unknown error";
  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      return await generate(prompt);
    } catch (err) {
      lastMessage = redactSecrets(err instanceof Error ? err.message : String(err), opts.apiKey);
      if (attempt < delays.length) {
        opts.onRetry?.(attempt + 1, delays[attempt], lastMessage);
        await sleep(delays[attempt]);
      }
    }
  }
  throw new GeminiError(lastMessage);
}
