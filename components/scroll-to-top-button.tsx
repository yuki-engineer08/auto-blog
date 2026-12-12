"use client";

/**
 * 記事本文末尾に置く「ページ先頭に戻る」ボタン。
 * クリックでページ先頭までスムーズスクロールする。
 * クライアント側のクリックハンドラが必要なため Client Component とする。
 */
export function ScrollToTopButton() {
  function handleClick() {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-line px-6 py-2 text-sm font-bold text-ink transition hover:border-signal hover:text-signal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal"
    >
      <span aria-hidden="true">↑</span>
      ページ先頭に戻る
    </button>
  );
}
