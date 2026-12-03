import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { withBasePath } from "../lib/basePath";
import { HOME_DESCRIPTION, HOME_TITLE } from "../lib/site";
import "./globals.css";

// canonical・OGP・twitter card はここに置かない(404 にも継承される)。
// 公開するページがそれぞれ lib/seo.ts の pageMetadata で指定する。
export const metadata: Metadata = {
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  applicationName: "フレグランス手帖",
  manifest: "manifest.webmanifest",
  // アイコンの相対パスは basePath が付かず、ページ URL 基準で解決される。
  // 404 は存在しない任意の URL(例: /<repo>/missing/)で配信されるため、相対のままだと
  // そこからアイコンを取りに行って落ちる。ベースパス込みの絶対パスで指す。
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

// 保存済みテーマを描画前に適用して初期フラッシュを避ける。全ページ共通。
// 「戻る」で復元されたページ(bfcache)と、開いたままの読みものページは、あとから
// 変わった選択を描き直さないと追随できないため、pageshow と storage でも適用する。
// 選択が無いときは data-theme を外し、OS の設定に委ねる(理由は
// components/HomeApp.tsx の applyTheme のコメント参照)。保存はしない。
const THEME_INIT = `(function(){function a(){try{var t=localStorage.getItem("fragrance-techo:theme"),r=document.documentElement;if(t==="light"||t==="dark"){r.setAttribute("data-theme",t);}else{r.removeAttribute("data-theme");}}catch(e){}}a();addEventListener("pageshow",function(e){if(e.persisted)a();});addEventListener("storage",function(e){if(e.key===null||e.key==="fragrance-techo:theme")a();});})();`;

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
