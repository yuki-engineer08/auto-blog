import { ResponsiveImage } from "@/components/responsive-image";
import { siteProfile, socialLinks } from "@/lib/site";

/**
 * トップページの左側に置くプロフィール欄（アイコン・名前・紹介文・SNSリンク）。
 * 表示する値は `lib/site.ts` の `siteProfile` / `socialLinks`。
 */
export function ProfileCard() {
  return (
    <section aria-label="プロフィール" className="border border-line p-5">
      <ResponsiveImage
        src={siteProfile.avatar}
        sizes="80px"
        alt={`${siteProfile.name} のプロフィールアイコン`}
        className="h-20 w-20 rounded-full border border-line object-cover"
      />
      <p className="mt-4 font-bold leading-snug text-ink">{siteProfile.name}</p>
      <p className="mt-2 text-sm leading-relaxed text-ink-dim">{siteProfile.bio}</p>
      <ul className="mt-4 flex items-center gap-3">
        {socialLinks.map((link) => (
          <li key={link.name}>
            <a
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={link.name}
              className="block opacity-80 transition hover:opacity-100"
            >
              <img src={link.icon} alt={link.name} className="h-6 w-6 object-contain" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
