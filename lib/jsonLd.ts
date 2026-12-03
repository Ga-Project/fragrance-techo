/** 構造化データを <script> の中へ書ける文字列にする。 */
export function serializeJsonLd(data: unknown): string {
  // "<" を残すと、文字列中の "</script>" で要素が閉じてしまう。
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
