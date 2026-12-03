// 読みもの: 香水1本は何回使えるか。
//
// 本文の数値は lib/sprayGuide.ts(= アプリ本体の予測と同じ定義)から作る。
// 計算結果を本文へ直接書かないこと。1プッシュの量や丸め方を変えても追随させる。

import { JsonLd } from "../../../components/JsonLd";
import { APP_ROOT } from "../../../lib/basePath";
import {
  DAYS_PER_MONTH,
  DAY_LABEL_LIMIT,
  MONTHS_PER_YEAR,
  MONTH_LABEL_LIMIT,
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
  periodLabel,
  totalSprays,
  usesPerBottle,
} from "../../../lib/sprayGuide";
import { ML_PER_SPRAY } from "../../../lib/suggest";

const HEADLINE = "香水1本は何回使える？ 容量とプッシュ数からの使い切り目安";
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
            <h1 className="article-title">{HEADLINE}</h1>
            <p className="article-lead">
              たとえば{ex.volumeMl}mlのボトルを1回{ex.spraysPerUse}
              プッシュで使うと、約<strong>{exUses}回</strong>
              。週{ex.usesPerWeek}回のペースなら、使い切りまでは約
              <strong>{exDays}日</strong>（
              {periodLabel(ex.volumeMl, ex.spraysPerUse, ex.usesPerWeek)}
              ）の計算です。
            </p>

            <section aria-labelledby="premise">
              <h2 id="premise">計算の前提</h2>
              <p className="formula">
                使える回数 = 容量(ml) ÷ ({ML_PER_SPRAY}ml × 1回のプッシュ数)
              </p>
              <p>
                1プッシュで出る量は、製品や噴霧器（アトマイザー）によって違います。
                {`このページの${ML_PER_SPRAY}mlは、フレグランス手帖が使い切り予測の目安として使っている値で、すべての香水に当てはまる数値ではありません。`}
                実際の回数や期間は、この表と差が出ます。
              </p>
            </section>

            <section aria-labelledby="uses">
              <h2 id="uses">早見表：1本で使える回数</h2>
              <table className="guide-table">
                <caption>
                  容量と1回のプッシュ数ごとの回数（満量から）
                </caption>
                <thead>
                  <tr>
                    <th scope="col">容量</th>
                    {GUIDE_SPRAYS_PER_USE.map((s) => (
                      <th key={s} scope="col">
                        1回{s}
                        <wbr />
                        プッシュ
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {GUIDE_VOLUMES_ML.map((v) => (
                    <tr key={v}>
                      <th scope="row">{v}ml</th>
                      {GUIDE_SPRAYS_PER_USE.map((s) => (
                        <td key={s}>{usesPerBottle(v, s)}回</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="table-note">
                総プッシュ数の目安：
                {GUIDE_VOLUMES_ML.map(
                  (v) => `${v}mlは約${totalSprays(v)}プッシュ`,
                ).join("、")}
                。
              </p>
            </section>

            <section aria-labelledby="period">
              <h2 id="period">使う頻度で見る、使い切りまでの期間</h2>
              <p>
                1回のプッシュ数ごとに、週に使う回数と容量から期間を並べています。満量から同じペースで使い続けた場合の計算で、その期間の品質を示すものではありません。
              </p>
              {GUIDE_SPRAYS_PER_USE.map((s) => (
                <table key={s} className="guide-table">
                  <caption>1回{s}プッシュの場合</caption>
                  <thead>
                    <tr>
                      <th scope="col">容量</th>
                      {GUIDE_USES_PER_WEEK.map((w) => (
                        <th key={w} scope="col">
                          週{w}回
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {GUIDE_VOLUMES_ML.map((v) => (
                      <tr key={v}>
                        <th scope="row">{v}ml</th>
                        {GUIDE_USES_PER_WEEK.map((w) => (
                          <td key={w}>{periodLabel(v, s, w)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              ))}
            </section>

            <section aria-labelledby="rounding">
              <h2 id="rounding">端数の丸め方</h2>
              <ul>
                <li>
                  総プッシュ数と使える回数は、小数点以下を切り捨てます（1回分に満たない残りは数えません）。
                </li>
                <li>
                  日数は「容量 ÷
                  1日あたりの平均使用量（週の回数 × プッシュ数 × {ML_PER_SPRAY}ml
                  ÷ 7日）」を四捨五入します。回数の切り捨て前の全量で計算するため、回数から数え直した日数とは少しずれることがあります。
                </li>
                <li>
                  期間は、{DAY_LABEL_LIMIT}日未満は日数で表します。
                  {DAY_LABEL_LIMIT}日以上は{DAYS_PER_MONTH}
                  日を1か月として四捨五入し、{MONTH_LABEL_LIMIT}
                  か月以上になる場合は、その月数を{MONTHS_PER_YEAR}
                  か月＝1年として四捨五入します。
                </li>
              </ul>
            </section>

            <section aria-labelledby="own" className="guide-cta">
              <h2 id="own">自分のボトルで確かめる</h2>
              <p>
                フレグランス手帖では、ボトルごとに容量・残量・プッシュ数・使う頻度を入れると、使い切りの予測日が表示されます。使った記録が付くと、記録をもとに計算し直します。無料・広告なしで、香水の記録は端末の中に保存されます。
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
            {"（サイト改善のため、匿名・cookielessのページ閲覧数のみ計測しています。）"}
          </p>
          <a className="textlink" href={APP_ROOT}>
            トップへ戻る
          </a>
        </footer>
      </div>
    </>
  );
}
