import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { withBasePath } from "../lib/basePath";
import { HOME_DESCRIPTION, HOME_TITLE } from "../lib/site";
import { THEME_INIT } from "../lib/theme";
import "./globals.css";

// canonical・OGP・twitter card はここに置かない(404 にも継承される)。
// 公開するページがそれぞれ lib/seo.ts の pageMetadata で指定する。
export const metadata: Metadata = {
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  applicationName: "フレグランス手帖",
  // manifest・アイコンの相対パスは basePath が付かず、ページ URL 基準で解決される。
  // 下層ページ(例: /<repo>/guide/spray-count/)や、存在しない任意の URL で配信される
  // 404 では、相対のままだとそこから取りに行って落ちる。ベースパス込みの絶対パスで指す。
  manifest: withBasePath("manifest.webmanifest"),
  icons: {
    icon: withBasePath("icon.svg"),
    apple: withBasePath("icon.svg"),
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3efe6" },
    { media: "(prefers-color-scheme: dark)", color: "#15121c" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ja">
      <body>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
        {/* アクセス解析(cookieless・匿名のページ閲覧数のみ)。 */}
        <script
          data-goatcounter="https://ga-project.goatcounter.com/count"
          async
          src="//gc.zgo.at/count.js"
        />
        {children}
      </body>
    </html>
  );
}
