// 構造化データ(JSON-LD)の埋め込み。

import { serializeJsonLd } from "../lib/jsonLd";

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
