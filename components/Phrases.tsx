// 日本語を文節の切れ目でだけ折り返す。parts の境目に <wbr> を置き、語の途中では割らない
// (.phrases の word-break: keep-all)。1つの文節が行に収まらないほど文字が大きいときは、
// はみ出さないようにどこでも折り返す。

import { Fragment } from "react";
import type { ReactNode } from "react";

export function Phrases({ parts }: { parts: readonly ReactNode[] }) {
  return (
    <span className="phrases">
      {parts.map((part, i) => (
        <Fragment key={i}>
          {i > 0 && <wbr />}
          {part}
        </Fragment>
      ))}
    </span>
  );
}
