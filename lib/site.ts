// 公開先の定義。canonical・sitemap・OGP・構造化データはここから組み立てる。
//
// これらは「どこでビルドしたか」ではなく「どこで公開しているか」を指す必要があるため、
// 配信ベースパス(NEXT_PUBLIC_BASE_PATH)からは導かない。ルート配信のローカルビルドでも
// 同じ公開 URL を指す。公開先を変えるときはこの定数を書き換える。

/** 公開 URL(末尾スラッシュ付き)。 */
export const SITE_URL = "https://ga-project.github.io/fragrance-techo/";

export const SITE_NAME = "Sillage — フレグランス手帖";

export const HOME_TITLE = "Sillage — フレグランス手帖 | 香水コレクション管理";

export const HOME_DESCRIPTION =
  "香水コレクションを写真・香調・残量で手帖のように整える、端末内で完結するフレグランス管理。今日の1本提案・重複購入ガード・使い切り予測。アカウント不要・広告なし。";

/** 使い切り目安ガイドのパス(公開ルートからの相対)。 */
export const SPRAY_GUIDE_PATH = "guide/spray-count/";

/** 使い切り目安ガイドの見出し(文節の区切り)。トップからの導線も同じ文言を使う。 */
export const SPRAY_GUIDE_HEADLINE_PARTS = [
  "香水1本は",
  "何回使える？ ",
  "容量と",
  "プッシュ数からの",
  "使い切り目安",
] as const;

/** sitemap に載せるページ(公開ルートからの相対。"" はトップ)。 */
export const PAGE_PATHS = ["", SPRAY_GUIDE_PATH] as const;

/** 公開 URL からの絶対 URL。 */
export function siteUrl(path = ""): string {
  return `${SITE_URL}${path.replace(/^\/+/, "")}`;
}

/** 共有カード画像(public/og.png)。 */
export const OG_IMAGE = {
  url: siteUrl("og.png"),
  width: 1200,
  height: 630,
  alt: "Sillage フレグランス手帖。液面の高さが違う香水瓶が並ぶ調香卓の図",
} as const;
