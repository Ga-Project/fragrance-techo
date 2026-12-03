// フレグランス手帖 — 検索の土台と使い切り目安ガイドのテスト(node:test・追加依存なし)。
// 前半はソースだけで走る。後半は静的書き出し(out/)の検査で、pnpm build の後に走らせる。
// out/ が無いときは skip する。ただし CI=true では skip せず失敗させる。
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, relative } from "node:path";

import { humanizeDays } from "../lib/format.ts";
import { emptyDraft } from "../lib/model.ts";
import { ML_PER_SPRAY, daysUntilEmpty } from "../lib/suggest.ts";
import {
  GUIDE_SPRAYS_PER_USE,
  GUIDE_USES_PER_WEEK,
  GUIDE_VOLUMES_ML,
  daysPerBottle,
  exampleBottle,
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

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = join(ROOT, "out");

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
  assert.equal(periodLabel(10, 4, 7), "約25日");
  assert.equal(periodLabel(50, 3, 3), "約13か月");
  assert.equal(periodLabel(100, 1, 1), "約19年");
  assert.equal(periodLabel(50, 3, 0), "—");
  assert.equal(humanizeDays(44), "あと約44日");
  assert.equal(humanizeDays(45), "約2か月"); // 1.5か月は切り上げ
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

/* ---- ビルド時に処理する CSS ---------------------------------------------- */

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (["node_modules", ".next", "out", ".git"].includes(e.name)) return [];
    const p = join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

// pnpm-workspace.yaml で postcss の advisory を無視している根拠。崩れたら無視を見直す。
test("ビルド時に処理する CSS は自作の globals.css だけ", () => {
  const files = walk(ROOT).map((p) => relative(ROOT, p));
  assert.deepEqual(
    files.filter((f) => /\.(css|scss|sass|less)$/.test(f)),
    [join("app", "globals.css")],
  );
  assert.deepEqual(
    files.filter((f) => /(^|\/)(\.postcssrc|postcss\.config)/.test(f)),
    [],
  );
  const css = readFileSync(join(ROOT, "app", "globals.css"), "utf8");
  assert.doesNotMatch(css, /sourceMappingURL|@import/);
  const imports = files
    .filter((f) => /\.(ts|tsx)$/.test(f))
    .flatMap((f) =>
      [
        ...readFileSync(join(ROOT, f), "utf8").matchAll(
          /(?:import|from)\s*\(?\s*["']([^"']+\.(?:css|scss|sass|less))["']/g,
        ),
      ].map((m) => `${f}: ${m[1]}`),
    );
  assert.deepEqual(imports, [`${join("app", "layout.tsx")}: ./globals.css`]);
});

/* ---- 静的書き出しの検査 -------------------------------------------------- */

const built = existsSync(join(OUT, "index.html"));
const outTest = (name, fn) =>
  test(name, { skip: !built && !process.env.CI && "out/ が無い" }, () => {
    assert.ok(built, "out/ がありません。先に pnpm build を実行してください");
    fn();
  });

const read = (...p) => readFileSync(join(OUT, ...p), "utf8");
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

outTest("sitemap.xml は公開する全ページを載せる", () => {
  const locs = [...read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (m) => m[1],
  );
  assert.deepEqual(
    locs,
    PAGE_PATHS.map((p) => siteUrl(p)),
  );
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
    [.../<tbody>([\s\S]*?)<\/tbody>/.exec(t[0])[1].matchAll(/<tr>(.*?)<\/tr>/g)]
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
