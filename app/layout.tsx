import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import { Zen_Kaku_Gothic_New, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { ResponsiveImage } from "@/components/responsive-image";
import { siteProfile, socialLinks, siteUrl, ga4MeasurementId } from "@/lib/site";

const zenKaku = Zen_Kaku_Gothic_New({
  variable: "--font-zen-kaku",
  subsets: ["latin"],
  weight: ["400", "500", "700", "900"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "carexcode",
  description: "個人の技術ブログ",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ja"
      className={`${zenKaku.variable} ${plexMono.variable} h-full antialiased`}
    >
      {/* ローカル確認（localhost 等）のアクセスをGA4に混ぜないため、公開ドメインのときだけ読み込む */}
      <Script id="ga4-init" strategy="afterInteractive">
        {`(function(){var h=location.hostname;if(h==='localhost'||h==='127.0.0.1'||h==='[::1]'||h==='::1'||h.slice(-6)==='.local')return;var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=${ga4MeasurementId}';document.head.appendChild(s);window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${ga4MeasurementId}');})();`}
      </Script>
      <body className="flex min-h-full flex-col bg-paper text-ink">
        <header className="border-b border-line">
          <Link
            href="/"
            aria-label="carexcode 記事一覧トップへ戻る"
            className="block border-b border-line"
          >
            {/* 画面の最初に見えるバナーなので、遅延させず先に読む */}
            <ResponsiveImage
              priority
              sizes="100vw"
              src="/images/header.jpg"
              alt="carexcodeのバナー画像: CAREGIVER × ENGINEER — Blending Human Compassion with Technological Innovation"
              className="h-24 w-full object-cover sm:h-32 md:h-40 2xl:h-[11vw] 2xl:max-h-72"
            />
          </Link>
          <div className="mx-auto flex w-full max-w-6xl items-baseline justify-between px-4 py-5">
            <Link
              href="/"
              className="font-mono text-sm font-medium tracking-tight text-ink"
            >
              carexcode
            </Link>
            <Link
              href="/tags"
              className="font-mono text-xs tracking-widest text-ink-dim transition hover:text-signal"
            >
              タグ一覧
            </Link>
          </div>
        </header>
        {children}
        <footer className="mt-auto border-t border-line">
          <div className="mx-auto w-full max-w-6xl px-4 py-10">
            <div className="flex items-start gap-4">
              <ResponsiveImage
                src={siteProfile.avatar}
                sizes="56px"
                alt={`${siteProfile.name} のプロフィールアイコン`}
                className="h-14 w-14 shrink-0 rounded-full border border-line object-cover"
              />
              <div className="min-w-0">
                <p className="font-mono text-sm font-medium text-ink">
                  {siteProfile.name}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-dim">
                  {siteProfile.bio}
                </p>
                <ul className="mt-3 flex items-center gap-3">
                  {socialLinks.map((link) => (
                    <li key={link.name}>
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={link.name}
                        className="block opacity-80 transition hover:opacity-100"
                      >
                        <img
                          src={link.icon}
                          alt={link.name}
                          className="h-6 w-6 object-contain"
                        />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
