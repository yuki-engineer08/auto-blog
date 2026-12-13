"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type ShareMenuProps = {
  /** 投稿文に入れる記事タイトル */
  title: string;
  /** 共有する記事の絶対URL */
  url: string;
};

type ShareTarget = {
  name: string;
  icon: ReactNode;
  /** そのSNSの共有画面のURLを作る */
  href: (title: string, url: string) => string;
};

/**
 * 共有先のSNS。LINE・Facebook・Threadsなどを足すときは、ここに1件追加する。
 * 外部スクリプトやAPIは使わず、各SNSの共有用URLを開くだけにする。
 */
const shareTargets: ShareTarget[] = [
  {
    name: "X",
    icon: (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="size-4">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24h-6.657l-5.214-6.817-5.966 6.817H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
    href: (title, url) =>
      `https://x.com/intent/tweet?${new URLSearchParams({ text: title, url })}`,
  },
];

const itemClass =
  "flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-ink transition hover:bg-paper focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-signal";

/**
 * 記事の共有アイコンボタン。押すと下に小さなメニュー（リンクのコピーとSNSの一覧）を開く。
 * メニューの外を押すか、Escで閉じる。
 */
export function ShareMenu({ title, url }: ShareMenuProps) {
  const [open, setOpen] = useState(false);
  const [copyState, setCopyState] = useState<"idle" | "done" | "failed">("idle");
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function toggle() {
    setCopyState("idle");
    setOpen((value) => !value);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopyState("done");
    } catch {
      setCopyState("failed");
    }
  }

  const copyLabel = {
    idle: "リンクをコピー",
    done: "コピーしました",
    failed: "コピーできませんでした",
  }[copyState];

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-label="シェア"
        aria-expanded={open}
        className="group relative inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-line text-ink transition hover:border-signal hover:text-signal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-5"
        >
          <path d="M12 15V3M7.5 7.5 12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
        </svg>
        {!open && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded bg-ink px-2 py-1 text-xs text-paper opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
          >
            シェア
          </span>
        )}
      </button>

      {open && (
        <div className="absolute left-0 top-full z-20 mt-2 w-56 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-lg">
          <button type="button" onClick={copyLink} className={`${itemClass} cursor-pointer`}>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-4"
            >
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
            </svg>
            <span>{copyLabel}</span>
          </button>
          <span role="status" className="sr-only">
            {copyState === "idle" ? "" : copyLabel}
          </span>
          <ul className="mt-1 border-t border-line pt-1">
            {shareTargets.map((target) => (
              <li key={target.name}>
                <a
                  href={target.href(title, url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setOpen(false)}
                  className={itemClass}
                >
                  {target.icon}
                  {target.name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
