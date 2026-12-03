// 構造化データ(JSON-LD)の埋め込み。

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  // "<" を残すと、文字列中の "</script>" で要素が閉じてしまう。
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
