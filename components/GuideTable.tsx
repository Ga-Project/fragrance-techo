// 読みものの早見表。幅が文字の大きさに対して足りないときは、行ごとの組みに変わる
// (app/globals.css の .table-box)。表の display を変えると表としての意味が失われる
// ブラウザがあるため、role を明示する。

import type { ReactNode } from "react";

export function GuideTable({
  caption,
  rowTitle,
  columns,
  rows,
  longHeadings = false,
}: {
  caption: ReactNode;
  rowTitle: string;
  columns: readonly string[];
  rows: readonly { head: string; cells: readonly string[] }[];
  /** 列見出しが長い表。より広い幅で行ごとの組みに変える。 */
  longHeadings?: boolean;
}) {
  return (
    <div className={longHeadings ? "table-box table-box--long" : "table-box"}>
      <table className="guide-table" role="table">
        <caption>{caption}</caption>
        <thead role="rowgroup">
          <tr role="row">
            <th scope="col" role="columnheader">
              {rowTitle}
            </th>
            {columns.map((c) => (
              <th key={c} scope="col" role="columnheader">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {rows.map((row) => (
            <tr key={row.head} role="row">
              <th scope="row" role="rowheader">
                {row.head}
              </th>
              {row.cells.map((cell, i) => (
                <td key={columns[i]} role="cell" data-label={columns[i]}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
