// ページごとのメタデータ(canonical・OGP・twitter card)。
//
// ルートの layout には置かない。layout のメタデータは 404 にも継承されるため、
// 存在しない URL に配信されるページが「正規の URL はトップ」と名乗ることになる。
// 公開するページがそれぞれこの関数を呼ぶ。

import type { Metadata } from "next";
import { OG_IMAGE, SITE_NAME, siteUrl } from "./site";

export function pageMetadata({
  path,
  title,
  shareTitle,
  description,
  type,
}: {
  path: string;
  title: string;
  shareTitle: string;
  description: string;
  type: "website" | "article";
}): Metadata {
  const url = siteUrl(path);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: shareTitle,
      description,
      url,
      siteName: SITE_NAME,
      type,
      locale: "ja_JP",
      images: [{ ...OG_IMAGE }],
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description,
      images: [{ url: OG_IMAGE.url, alt: OG_IMAGE.alt }],
    },
  };
}
