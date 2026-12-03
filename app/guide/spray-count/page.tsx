// 読みもの: 香水1本は何回使えるか。
//
// 本文の数値は lib/sprayGuide.ts(= アプリ本体の予測と同じ定義)から作る。
// 計算結果を本文へ直接書かないこと。1プッシュの量や丸め方を変えても追随させる。

import { Fragment } from "react";
import { GuideTable } from "../../../components/GuideTable";
import { JsonLd } from "../../../components/JsonLd";
import { Phrases } from "../../../components/Phrases";
import { APP_ROOT } from "../../../lib/basePath";
import {
  DAYS_PER_MONTH,
  DAY_LABEL_LIMIT,
  MONTHS_PER_YEAR,
  MONTH_LABEL_LIMIT,
  humanizeDays,
} from "../../../lib/format";
import { pageMetadata } from "../../../lib/seo";
import {
  OG_IMAGE,
  SITE_NAME,
  SPRAY_GUIDE_PATH,
  siteUrl,
} from "../../../lib/site";
import {
  GUIDE_SPRAYS_PER_USE,
  GUIDE_USES_PER_WEEK,
  GUIDE_VOLUMES_ML,
  daysPerBottle,
  exampleBottle,
  guidePeriod,
  periodLabel,
  totalSprays,
  usesPerBottle,
} from "../../../lib/sprayGuide";
import { ML_PER_SPRAY } from "../../../lib/suggest";

/** 見出し(文節の区切り)。 */
const HEADLINE_PARTS = [
  "香水1本は",
  "何回使える？ ",
  "容量と",
  "プッシュ数からの",
  "使い切り目安",
];
const HEADLINE = HEADLINE_PARTS.join("");
const DESCRIPTION = `香水の容量と1回のプッシュ数から、使える回数と使い切りまでの期間を早見表で確認できます。1プッシュ${ML_PER_SPRAY}mlを目安にした計算です。`;
const PAGE_URL = siteUrl(SPRAY_GUIDE_PATH);

export const metadata = pageMetadata({
  path: SPRAY_GUIDE_PATH,
  title: `${HEADLINE} | フレグランス手帖`,
  shareTitle: HEADLINE,
  description: DESCRIPTION,
  type: "article",
});

const ARTICLE = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: HEADLINE,
  description: DESCRIPTION,
  url: PAGE_URL,
  mainEntityOfPage: PAGE_URL,
  image: OG_IMAGE.url,
  inLanguage: "ja",
  isPartOf: { "@type": "WebSite", name: SITE_NAME, url: siteUrl() },
};

const BREADCRUMBS = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: SITE_NAME, item: siteUrl() },
    { "@type": "ListItem", position: 2, name: HEADLINE, item: PAGE_URL },
  ],
};

export default function SprayCountGuide() {
  const ex = exampleBottle();
  const exUses = usesPerBottle(ex.volumeMl, ex.spraysPerUse);
  const exDays = daysPerBottle(ex.volumeMl, ex.spraysPerUse, ex.usesPerWeek);

  return (
    <>
      <JsonLd data={ARTICLE} />
      <JsonLd data={BREADCRUMBS} />
      <a href="#main" className="skip-link">
        本文へスキップ
      </a>
      <div className="app guide">
        <header className="guide-head">
          <a className="brand brand-link" href={APP_ROOT}>
            <span className="brand-mark" aria-hidden="true">
              <span className="brand-drop" />
            </span>
            <span className="brand-text">
              <span className="brand-name">Sillage</span>
              <span className="brand-sub">フレグランス手帖</span>
            </span>
          </a>
          <nav aria-label="パンくず">
            <ol className="crumbs">
              <li>
                <a className="textlink" href={APP_ROOT}>
                  トップ
                </a>
              </li>
              <li aria-current="page">使い切りの目安</li>
            </ol>
          </nav>
        </header>

        <main id="main" tabIndex={-1}>
          <article className="article">
            <h1 className="article-title">
              <Phrases parts={HEADLINE_PARTS} />
            </h1>
            <p className="article-lead">
              <Phrases
                parts={[
                  "たとえば",
                  `${ex.volumeMl}mlの`,
                  "ボトルを",
                  `1回${ex.spraysPerUse}プッシュで`,
                  "使うと、",
                  <Fragment key="uses">
                    <strong>約{exUses}回</strong>。
                  </Fragment>,
                  `週${ex.usesPerWeek}回の`,
                  "ペースなら、",
                  "使い切りまでは",
                  <strong key="days">約{exDays}日</strong>,
                  // 期間はアプリの表記を先に出し、下の表の表記を併記する。
                  `（${humanizeDays(exDays).replace(/^あと/, "")}、`,
                  "表では",
                  `${guidePeriod(exDays)}）です。`,
                ]}
              />
            </p>

            <section aria-labelledby="premise">
              <h2 id="premise">
                <Phrases parts={["計算の", "前提"]} />
              </h2>
              <p className="formula">
                <Phrases
                  parts={[
                    "使える回数 = ",
                    "容量(ml) ÷ ",
                    `(${ML_PER_SPRAY}ml × `,
                    "1回の",
                    "プッシュ数)",
                  ]}
                />
              </p>
              <p>
                1プッシュで出る量は、製品やスプレー部分によって違います。
                {`このページの${ML_PER_SPRAY}mlは、フレグランス手帖が使い切り予測の目安として使っている値で、すべての香水に当てはまる数値ではありません。`}
                実際の回数や期間は、この表と差が出ます。
              </p>
            </section>

            <section aria-labelledby="uses">
              <h2 id="uses">
                <Phrases parts={["早見表：", "1本で", "使える回数"]} />
              </h2>
              <GuideTable
                longHeadings
                caption={
                  <Phrases
                    parts={[
                      "1本で",
                      "使える回数",
                      "（満量から。",
                      "列は",
                      "1回の",
                      "プッシュ数）",
                    ]}
                  />
                }
                rowTitle="容量"
                columns={GUIDE_SPRAYS_PER_USE.map((s) => `${s}プッシュ`)}
                rows={GUIDE_VOLUMES_ML.map((v) => ({
                  head: `${v}ml`,
                  cells: GUIDE_SPRAYS_PER_USE.map(
                    (s) => `${usesPerBottle(v, s)}回`,
                  ),
                }))}
              />
              <p className="table-note">
                <Phrases
                  parts={[
                    "総プッシュ数の",
                    "目安：",
                    ...GUIDE_VOLUMES_ML.flatMap((v, i) => [
                      `${v}mlは`,
                      `約${totalSprays(v)}プッシュ${i === GUIDE_VOLUMES_ML.length - 1 ? "。" : "、"}`,
                    ]),
                  ]}
                />
              </p>
            </section>

            <section aria-labelledby="period">
              <h2 id="period">
                <Phrases
                  parts={["週の使用回数で", "見る、", "使い切り", "までの期間"]}
                />
              </h2>
              <p>
                1回のプッシュ数ごとに、週の使用回数と容量から期間を並べています。表の年数は、満量から同じペースで使い続けた場合の、使う量からの計算です。その間ずっと香りが変わらないという意味ではありません。
              </p>
              {GUIDE_SPRAYS_PER_USE.map((s) => (
                <GuideTable
                  key={s}
                  caption={
                    <Phrases
                      parts={[`1回${s}プッシュの場合`, "（期間は", "およそ）"]}
                    />
                  }
                  rowTitle="容量"
                  columns={GUIDE_USES_PER_WEEK.map((w) => `週${w}回`)}
                  rows={GUIDE_VOLUMES_ML.map((v) => ({
                    head: `${v}ml`,
                    cells: GUIDE_USES_PER_WEEK.map((w) => periodLabel(v, s, w)),
                  }))}
                />
              ))}
            </section>

            <section aria-labelledby="rounding">
              <h2 id="rounding">
                <Phrases parts={["端数の", "丸め方"]} />
              </h2>
              <ul>
                <li>
                  総プッシュ数と使える回数は、小数点以下を切り捨てます（1回分に満たない残りは数えません）。
                </li>
                <li>
                  日数は「容量 ÷
                  1日あたりの平均使用量（週の使用回数 × プッシュ数 ×{" "}
                  {ML_PER_SPRAY}ml ÷ 7日）」を四捨五入します。回数の切り捨て前の全量で計算するため、回数から数え直した日数とは少しずれることがあります。
                </li>
                <li>
                  {`表の期間は、${DAY_LABEL_LIMIT}日未満は日数で表します。${DAY_LABEL_LIMIT}日以上は${DAYS_PER_MONTH}日を1か月として四捨五入し、${MONTHS_PER_YEAR}か月以上は月数を${MONTHS_PER_YEAR}で割って年にし、小数第1位まで四捨五入します。アプリの画面は${MONTH_LABEL_LIMIT}か月未満を月で表すため、書き方が違うことがあります。`}
                </li>
              </ul>
            </section>

            <section aria-labelledby="own" className="guide-cta">
              <h2 id="own">
                <Phrases parts={["自分の", "ボトルで", "確かめる"]} />
              </h2>
              <p>
                フレグランス手帖では、ボトルごとに容量・残量・1回のプッシュ数・週の使用回数を入れると、使い切りの予測日が表示されます。使った記録が付くと、記録をもとに計算し直します。記録が少ないうちは、入力した週の使用回数から出した日数と大きく変わることがあります。無料・広告なしで、香水の記録は端末の中に保存されます。
              </p>
              <a className="btn btn--primary btn--lg" href={APP_ROOT}>
                手帖をひらく
              </a>
            </section>
          </article>
        </main>

        <footer className="foot">
          <p>
            香水の記録はすべてこの端末の中だけに保存されます。アカウント不要・広告なし。
            {"（サイト改善のため、Cookieを使わない匿名のページ閲覧数のみ計測しています。）"}
          </p>
          <a className="textlink" href={APP_ROOT}>
            トップへ戻る
          </a>
        </footer>
      </div>
    </>
  );
}
