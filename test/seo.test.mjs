// フレグランス手帖 — 検索の土台と使い切り目安ガイドのテスト(node:test・追加依存なし)。
// 前半はソースだけで走る。後半は静的書き出し(out/)の検査で、pnpm build の後に走らせる。
// out/ が無いときは skip する。ただし CI=true では skip せず失敗させる。
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, relative, sep } from "node:path";

import {
  DAYS_PER_MONTH,
  DAY_LABEL_LIMIT,
  MONTHS_PER_YEAR,
  MONTH_LABEL_LIMIT,
  humanizeDays,
} from "../lib/format.ts";
import { emptyDraft } from "../lib/model.ts";
import { ML_PER_SPRAY, daysUntilEmpty } from "../lib/suggest.ts";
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
} from "../lib/sprayGuide.ts";
import {
  OG_IMAGE,
  PAGE_PATHS,
  SITE_URL,
  SPRAY_GUIDE_PATH,
  siteUrl,
} from "../lib/site.ts";
import { THEME_INIT } from "../lib/theme.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = join(ROOT, "out");

// 公開している URL。定数の書き換えを素通りさせないため、ここは文字列で固定する。
const HOME_URL = "https://ga-project.github.io/fragrance-techo/";
const GUIDE_URL =
  "https://ga-project.github.io/fragrance-techo/guide/spray-count/";
const PUBLIC_URLS = [HOME_URL, GUIDE_URL];

test("公開 URL", () => {
  assert.equal(SITE_URL, HOME_URL);
  assert.deepEqual(
    PAGE_PATHS.map((p) => siteUrl(p)),
    PUBLIC_URLS,
  );
});

/* ---- 計算と丸め ---------------------------------------------------------- */

test("totalSprays: 切り捨て。2進小数の誤差で1回減らさない", () => {
  assert.equal(ML_PER_SPRAY, 0.1); // 以下の固定値の前提。変えたら期待値も見直す
  assert.deepEqual(
    GUIDE_VOLUMES_ML.map((v) => totalSprays(v)),
    [100, 300, 500, 750, 1000],
  );
  assert.equal(totalSprays(0.3), 3); // 0.3 / 0.1 = 2.9999999999999996
  assert.equal(totalSprays(0.39), 3);
});

test("usesPerBottle: 1回分に満たない端数は数えない", () => {
  assert.equal(usesPerBottle(50, 3), 166);
  assert.equal(usesPerBottle(10, 3), 33);
  assert.equal(usesPerBottle(30, 7), 42);
  assert.equal(usesPerBottle(75, 4), 187);
  assert.equal(usesPerBottle(100, 1), 1000);
});

test("daysPerBottle: 四捨五入。アプリの使い切り予測と同じ値", () => {
  assert.equal(daysPerBottle(50, 3, 3), 389); // 388.88…
  assert.equal(daysPerBottle(10, 1, 3), 233); // 233.33…
  assert.equal(daysPerBottle(10, 4, 7), 25);
  assert.equal(daysPerBottle(50, 3, 0), null);
  const bottle = {
    ...emptyDraft("2026-01-01"),
    volumeMl: 75,
    sprayPerUse: 2,
    usesPerWeek: 5,
  };
  assert.equal(daysPerBottle(75, 2, 5), daysUntilEmpty(bottle, "2026-01-01"));
});

test("periodLabel: 日・月・年の切り替わり", () => {
  assert.equal(periodLabel(10, 4, 7), "25日");
  assert.equal(periodLabel(10, 1, 3), "8か月");
  assert.equal(periodLabel(50, 3, 3), "1.1年");
  assert.equal(periodLabel(100, 1, 1), "19.4年");
  assert.equal(periodLabel(50, 3, 0), "—");
  assert.equal(DAY_LABEL_LIMIT, 45);
  assert.equal(guidePeriod(44), "44日");
  assert.equal(guidePeriod(45), "2か月"); // 1.5か月は切り上げ
  assert.equal(guidePeriod(344), "11か月");
  assert.equal(guidePeriod(345), "1.0年"); // 11.5か月 → 12か月 → 年表示
  assert.equal(guidePeriod(450), "1.3年"); // 15か月 = 1.25年は切り上げ
  assert.equal(guidePeriod(690), "1.9年");
  assert.equal(guidePeriod(720), "2.0年");
});

test("アプリの期間表記の区切り", () => {
  assert.equal(humanizeDays(44), "あと約44日");
  assert.equal(humanizeDays(45), "約2か月");
  assert.equal(humanizeDays(704), "約23か月");
  assert.equal(humanizeDays(705), "約2年"); // 23.5か月 → 24か月 → 年表示
});

test("本文の例はアプリの新規ボトルの初期値", () => {
  const draft = emptyDraft("2026-01-01");
  assert.deepEqual(exampleBottle(), {
    volumeMl: draft.volumeMl,
    spraysPerUse: draft.sprayPerUse,
    usesPerWeek: draft.usesPerWeek,
  });
});

// CI では公開と同じサブパスで build と test を行う。値が無い・違うと、サブパス込みの
// 検査が緩んだまま通ってしまう。
test(
  "CI の配信サブパスは公開 URL のパスと一致する",
  { skip: !process.env.CI && "CI 以外" },
  () => {
    assert.equal(
      process.env.NEXT_PUBLIC_BASE_PATH,
      new URL(HOME_URL).pathname.replace(/\/$/, ""),
    );
  },
);

/* ---- 静的書き出しの検査 -------------------------------------------------- */

const built = existsSync(join(OUT, "index.html"));
const outTest = (name, fn) =>
  test(name, { skip: !built && !process.env.CI && "out/ が無い" }, () => {
    assert.ok(built, "out/ がありません。先に pnpm build を実行してください");
    fn();
  });

const read = (...p) => readFileSync(join(OUT, ...p), "utf8");

/** dir 以下の全ファイル(_next は除く)。 */
function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.name === "_next") return [];
    const p = join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}
const pageHtml = (path) => read(path, "index.html");

/** <meta …> / <link …> / <a …> の属性。 */
function tags(html, name) {
  return [...html.matchAll(new RegExp(`<${name}\\s([^>]*)>`, "g"))].map((m) =>
    Object.fromEntries(
      [...m[1].matchAll(/([\w:-]+)="([^"]*)"/g)].map((a) => [a[1], a[2]]),
    ),
  );
}
const canonicals = (html) =>
  tags(html, "link")
    .filter((t) => t.rel === "canonical")
    .map((t) => t.href);
function meta(html, key) {
  return tags(html, "meta")
    .filter((t) => t.property === key || t.name === key)
    .map((t) => t.content);
}
const jsonLd = (html) =>
  [
    ...html.matchAll(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,
    ),
  ].map((m) => JSON.parse(m[1]));
const text = (fragment) =>
  fragment.replace(/<!--[\s\S]*?-->|<[^>]+>/g, "").trim();

outTest("sitemap.xml は書き出した公開ページと一致する", () => {
  const locs = [...read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (m) => m[1],
  );
  const pages = walk(OUT)
    .map((p) => relative(OUT, p).split(sep).join("/"))
    .filter((p) => /(^|\/)index\.html$/.test(p) && !p.startsWith("404/"))
    .map((p) => `${HOME_URL}${p.slice(0, -"index.html".length)}`);
  assert.deepEqual([...locs].sort(), [...PUBLIC_URLS].sort());
  assert.deepEqual(pages.sort(), [...locs].sort());
});

outTest("各ページは自分の canonical・OGP・twitter card を持つ", () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const path of PAGE_PATHS) {
    const html = pageHtml(path);
    const url = siteUrl(path);
    assert.deepEqual(canonicals(html), [url]);
    assert.deepEqual(meta(html, "og:url"), [url]);
    assert.deepEqual(meta(html, "og:image"), [OG_IMAGE.url]);
    assert.deepEqual(meta(html, "twitter:card"), ["summary_large_image"]);
    assert.deepEqual(meta(html, "twitter:image"), [OG_IMAGE.url]);
    assert.equal(meta(html, "robots").length, 0);
    titles.add(/<title>([^<]+)<\/title>/.exec(html)[1]);
    titles.add(meta(html, "og:title")[0]);
    descriptions.add(meta(html, "description")[0]);
  }
  assert.equal(titles.size, PAGE_PATHS.length * 2);
  assert.equal(descriptions.size, PAGE_PATHS.length);
});

outTest("OGP 画像は書き出しに含まれ、1200x630 の PNG", () => {
  assert.ok(OG_IMAGE.url.startsWith(SITE_URL));
  const png = readFileSync(join(OUT, OG_IMAGE.url.slice(SITE_URL.length)));
  assert.equal(png.subarray(1, 4).toString("ascii"), "PNG");
  assert.equal(png.readUInt32BE(16), OG_IMAGE.width);
  assert.equal(png.readUInt32BE(20), OG_IMAGE.height);
});

outTest("構造化データ: トップは WebApplication、ガイドは Article とパンくず", () => {
  const home = jsonLd(pageHtml(""));
  assert.deepEqual(
    home.map((d) => d["@type"]),
    ["WebApplication"],
  );
  assert.equal(home[0].url, SITE_URL);
  assert.equal(home[0].isAccessibleForFree, true);
  assert.deepEqual(home[0].offers, {
    "@type": "Offer",
    price: 0,
    priceCurrency: "JPY",
  });

  const guide = jsonLd(pageHtml(SPRAY_GUIDE_PATH));
  assert.deepEqual(
    guide.map((d) => d["@type"]),
    ["Article", "BreadcrumbList"],
  );
  assert.equal(guide[0].url, siteUrl(SPRAY_GUIDE_PATH));
  assert.deepEqual(
    guide[1].itemListElement.map((i) => i.item),
    [SITE_URL, siteUrl(SPRAY_GUIDE_PATH)],
  );
});

outTest("404 は canonical・OGP・構造化データを継承しない", () => {
  for (const file of ["404.html", join("404", "index.html")]) {
    if (file !== "404.html" && !existsSync(join(OUT, file))) continue;
    const html = read(file);
    assert.deepEqual(canonicals(html), [], file);
    const social = tags(html, "meta").filter((t) =>
      /^(og|twitter):/.test(t.property ?? t.name ?? ""),
    );
    assert.deepEqual(social, [], file);
    assert.deepEqual(jsonLd(html), [], file);
    assert.ok(
      meta(html, "robots").some((c) => c.includes("noindex")),
      file,
    );
  }
});

outTest("トップのフッターとガイドは相互にたどれる", () => {
  const base = process.env.NEXT_PUBLIC_BASE_PATH;
  const home = pageHtml("");
  const footer = /<footer[\s\S]*?<\/footer>/.exec(home)?.[0] ?? "";
  const toGuide = tags(footer, "a").map((t) => t.href);
  assert.equal(toGuide.length, 1);
  assert.ok(toGuide[0].endsWith(`/${SPRAY_GUIDE_PATH}`));
  const back = tags(pageHtml(SPRAY_GUIDE_PATH), "a")
    .map((t) => t.href)
    .filter((h) => !h.startsWith("#"));
  assert.ok(back.length >= 2);
  if (base) {
    assert.equal(toGuide[0], `${base}/${SPRAY_GUIDE_PATH}`);
    for (const href of back) assert.equal(href, `${base}/`);
  }
});

outTest("ガイドの早見表は計算ロジックの値と一致する", () => {
  const html = pageHtml(SPRAY_GUIDE_PATH);
  const tables = [...html.matchAll(/<table[\s\S]*?<\/table>/g)].map((t) =>
    [
      .../<tbody[^>]*>([\s\S]*?)<\/tbody>/
        .exec(t[0])[1]
        .matchAll(/<tr[^>]*>(.*?)<\/tr>/g),
    ]
      .map((r) => [...r[1].matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/g)])
      .map((cells) => cells.map((c) => text(c[1]))),
  );
  assert.deepEqual(tables, [
    GUIDE_VOLUMES_ML.map((v) => [
      `${v}ml`,
      ...GUIDE_SPRAYS_PER_USE.map((s) => `${usesPerBottle(v, s)}回`),
    ]),
    ...GUIDE_SPRAYS_PER_USE.map((s) =>
      GUIDE_VOLUMES_ML.map((v) => [
        `${v}ml`,
        ...GUIDE_USES_PER_WEEK.map((w) => periodLabel(v, s, w)),
      ]),
    ),
  ]);
});

outTest("ガイド本文の数値は計算ロジックの値と一致する", () => {
  assert.equal(ML_PER_SPRAY, 0.1);
  const html = pageHtml(SPRAY_GUIDE_PATH);
  const body = text(/<main[\s\S]*?<\/main>/.exec(html)[0]);
  const ex = exampleBottle();
  const days = daysPerBottle(ex.volumeMl, ex.spraysPerUse, ex.usesPerWeek);
  const notes = GUIDE_VOLUMES_ML.map(
    (v) => `${v}mlは約${totalSprays(v)}プッシュ`,
  ).join("、");
  for (const expected of [
    `たとえば${ex.volumeMl}mlのボトルを1回${ex.spraysPerUse}プッシュで使うと、約${usesPerBottle(ex.volumeMl, ex.spraysPerUse)}回。週${ex.usesPerWeek}回のペースなら、使い切りまでは約${days}日（${humanizeDays(days).replace(/^あと/, "")}、表では${guidePeriod(days)}）です。`,
    `使える回数 = 容量(ml) ÷ (${ML_PER_SPRAY}ml × 1回のプッシュ数)`,
    `総プッシュ数の目安：${notes}。`,
    `このページの${ML_PER_SPRAY}mlは`,
  ]) {
    assert.ok(body.includes(expected), expected);
  }
  const rounding =
    /<section aria-labelledby="rounding"[\s\S]*?<\/section>/.exec(html)[0];
  assert.deepEqual(
    [...rounding.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => text(m[1])),
    [
      "総プッシュ数と使える回数は、小数点以下を切り捨てます（1回分に満たない残りは数えません）。",
      `日数は「容量 ÷ 1日あたりの平均使用量（週の使用回数 × プッシュ数 × ${ML_PER_SPRAY}ml ÷ 7日）」を四捨五入します。回数の切り捨て前の全量で計算するため、回数から数え直した日数とは少しずれることがあります。`,
      `表の期間は、${DAY_LABEL_LIMIT}日未満は日数で表します。${DAY_LABEL_LIMIT}日以上は${DAYS_PER_MONTH}日を1か月として四捨五入し、${MONTHS_PER_YEAR}か月以上は月数を${MONTHS_PER_YEAR}で割って年にし、小数第1位まで四捨五入します。アプリの画面は${MONTH_LABEL_LIMIT}か月未満を月で表すため、書き方が違うことがあります。`,
    ],
  );
  const description = `香水の容量と1回のプッシュ数から、使える回数と使い切りまでの期間を早見表で確認できます。1プッシュ${ML_PER_SPRAY}mlを目安にした計算です。`;
  assert.deepEqual(meta(html, "description"), [description]);
  assert.deepEqual(meta(html, "og:description"), [description]);
  assert.equal(jsonLd(html)[0].description, description);
});

outTest("アイコンはベースパス込みで指す", () => {
  const base = process.env.NEXT_PUBLIC_BASE_PATH;
  assert.ok(existsSync(join(OUT, "icon.svg")));
  for (const file of walk(OUT).filter((p) => p.endsWith(".html"))) {
    const html = readFileSync(file, "utf8");
    const icons = tags(html, "link")
      .filter((t) => t.rel === "icon" || t.rel === "apple-touch-icon")
      .map((t) => t.href);
    assert.equal(icons.length, 2, file);
    for (const href of icons) {
      assert.match(href, /^\/(.*\/)?icon\.svg$/, file);
      if (base) assert.equal(href, `${base}/icon.svg`, file);
    }
  }
});

outTest("manifest はベースパス込みで指す", () => {
  const base = process.env.NEXT_PUBLIC_BASE_PATH;
  assert.ok(existsSync(join(OUT, "manifest.webmanifest")));
  for (const file of walk(OUT).filter((p) => p.endsWith(".html"))) {
    const html = readFileSync(file, "utf8");
    const manifests = tags(html, "link")
      .filter((t) => t.rel === "manifest")
      .map((t) => t.href);
    assert.equal(manifests.length, 1, file);
    assert.match(manifests[0], /^\/(.*\/)?manifest\.webmanifest$/, file);
    assert.equal(manifests[0], `${base || ""}/manifest.webmanifest`, file);
  }
});

outTest("全ページで、body の最初の script が描画前の配色適用", () => {
  for (const file of walk(OUT).filter((p) => p.endsWith(".html"))) {
    const html = readFileSync(file, "utf8");
    const body = html.slice(html.search(/<body[\s>]/));
    const first = /<script([^>]*)>([\s\S]*?)<\/script>/.exec(body);
    assert.ok(first, file);
    assert.equal(first[1], "", file); // async や src が付くと描画前に走らない
    assert.ok(first[2].startsWith(THEME_INIT), file);
  }
});

outTest("ガイドの早見表の見出し・caption・data-label", () => {
  const tables = [
    ...pageHtml(SPRAY_GUIDE_PATH).matchAll(/<table[\s\S]*?<\/table>/g),
  ].map(([t]) => ({
    caption: text(/<caption[^>]*>([\s\S]*?)<\/caption>/.exec(t)[1]),
    head: [
      .../<thead[^>]*>([\s\S]*?)<\/thead>/
        .exec(t)[1]
        .matchAll(/<th\s[^>]*>([\s\S]*?)<\/th>/g),
    ].map((m) => text(m[1])),
    labels: [...t.matchAll(/<tr[^>]*>(.*?)<\/tr>/g)]
      .map((r) =>
        [...r[1].matchAll(/<td[^>]*\sdata-label="([^"]*)"/g)].map((m) => m[1]),
      )
      .filter((labels) => labels.length > 0),
  }));
  const expected = (caption, columns) => ({
    caption,
    head: ["容量", ...columns],
    labels: GUIDE_VOLUMES_ML.map(() => columns),
  });
  assert.deepEqual(tables, [
    expected(
      "1本で使える回数（満量から。列は1回のプッシュ数）",
      GUIDE_SPRAYS_PER_USE.map((s) => `${s}プッシュ`),
    ),
    ...GUIDE_SPRAYS_PER_USE.map((s) =>
      expected(
        `1回${s}プッシュの場合（期間はおよそ）`,
        GUIDE_USES_PER_WEEK.map((w) => `週${w}回`),
      ),
    ),
  ]);
});
