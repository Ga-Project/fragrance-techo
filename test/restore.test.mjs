// フレグランス手帖 — 「戻る」で復元した画面の読み直しのテスト(node:test・追加依存なし)。
import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";

import { STORAGE_KEY, reloadCollection } from "../lib/db.ts";
import { serializeJsonLd } from "../lib/jsonLd.ts";
import {
  onPageRestore,
  subscribeDayRefresh,
  subscribeStoredState,
} from "../lib/lifecycle.ts";
import { THEME_INIT, THEME_KEY } from "../lib/theme.ts";

const pageshow = (persisted) =>
  Object.assign(new Event("pageshow"), { persisted });
const storage = (key, storageArea) =>
  Object.assign(new Event("storage"), { key, storageArea });

test("onPageRestore: 復元の pageshow でだけ呼び、解除後は呼ばない", () => {
  const win = new EventTarget();
  let calls = 0;
  const off = onPageRestore(win, () => calls++);
  win.dispatchEvent(pageshow(false));
  assert.equal(calls, 0);
  win.dispatchEvent(pageshow(true));
  assert.equal(calls, 1);
  off();
  win.dispatchEvent(pageshow(true));
  assert.equal(calls, 1);
});

test("日付の読み直し: 復元の pageshow で読み直す", () => {
  const win = new EventTarget();
  const doc = Object.assign(new EventTarget(), { visibilityState: "hidden" });
  let calls = 0;
  const off = subscribeDayRefresh(win, doc, () => calls++);
  win.dispatchEvent(pageshow(true));
  assert.equal(calls, 1);
  win.dispatchEvent(pageshow(false));
  doc.dispatchEvent(new Event("visibilitychange")); // 隠れたままは読まない
  assert.equal(calls, 1);
  doc.visibilityState = "visible";
  doc.dispatchEvent(new Event("visibilitychange"));
  win.dispatchEvent(new Event("focus"));
  assert.equal(calls, 3);
  off();
  win.dispatchEvent(pageshow(true));
  win.dispatchEvent(new Event("focus"));
  doc.dispatchEvent(new Event("visibilitychange"));
  assert.equal(calls, 3);
});

function watchStoredState() {
  const win = new EventTarget();
  const area = {};
  const calls = { list: 0, theme: 0 };
  const off = subscribeStoredState(win, {
    listKey: STORAGE_KEY,
    themeKey: THEME_KEY,
    isOwnArea: (a) => a === area,
    reloadList: () => calls.list++,
    reloadTheme: () => calls.theme++,
  });
  return { win, area, calls, off };
}

test("記録と配色の読み直し: 復元の pageshow で両方を読み直す", () => {
  const { win, calls, off } = watchStoredState();
  win.dispatchEvent(pageshow(false));
  assert.deepEqual(calls, { list: 0, theme: 0 });
  win.dispatchEvent(pageshow(true));
  assert.deepEqual(calls, { list: 1, theme: 1 });
  off();
  win.dispatchEvent(pageshow(true));
  assert.deepEqual(calls, { list: 1, theme: 1 });
});

test("記録と配色の読み直し: storage はキーと保存先で振り分ける", () => {
  const { win, area, calls, off } = watchStoredState();
  win.dispatchEvent(storage(STORAGE_KEY, area));
  win.dispatchEvent(storage(THEME_KEY, area));
  win.dispatchEvent(storage("other", area));
  win.dispatchEvent(storage(null, {})); // 別の保存先の一括消去
  assert.deepEqual(calls, { list: 1, theme: 1 });
  win.dispatchEvent(storage(null, area));
  assert.deepEqual(calls, { list: 2, theme: 2 });
  off();
  win.dispatchEvent(storage(null, area));
  assert.deepEqual(calls, { list: 2, theme: 2 });
});

test("描画前の配色適用: 復元と別タブの変更で塗り直し、保存はしない", () => {
  const events = new EventTarget();
  const attrs = new Map();
  let saved = "dark";
  let blocked = false;
  vm.runInNewContext(THEME_INIT, {
    localStorage: {
      getItem: (k) => {
        if (blocked) throw new Error("blocked");
        return k === THEME_KEY ? saved : null;
      },
      setItem: () => assert.fail("保存してはいけない"),
    },
    document: {
      documentElement: {
        setAttribute: (k, v) => attrs.set(k, v),
        removeAttribute: (k) => attrs.delete(k),
      },
    },
    addEventListener: (type, handler) => events.addEventListener(type, handler),
  });
  assert.equal(attrs.get("data-theme"), "dark");

  saved = "light";
  events.dispatchEvent(pageshow(false));
  assert.equal(attrs.get("data-theme"), "dark");
  events.dispatchEvent(pageshow(true));
  assert.equal(attrs.get("data-theme"), "light");

  saved = null; // 選択が無ければ属性を外して OS の設定に委ねる
  events.dispatchEvent(pageshow(true));
  assert.equal(attrs.has("data-theme"), false);

  saved = "dark";
  events.dispatchEvent(storage("other"));
  assert.equal(attrs.has("data-theme"), false);
  events.dispatchEvent(storage(THEME_KEY));
  assert.equal(attrs.get("data-theme"), "dark");

  blocked = true; // 読めないときは今の配色のまま
  events.dispatchEvent(pageshow(true));
  assert.equal(attrs.get("data-theme"), "dark");
});

test("reloadCollection: 読めないときは差し替えない", () => {
  let getItem = () => null;
  globalThis.window = { localStorage: { getItem: (k) => getItem(k) } };
  try {
    const now = "2026-01-01";
    assert.deepEqual(reloadCollection(now), { replace: true, list: [] });
    getItem = () => JSON.stringify([{ id: "a", name: "x" }]);
    const ok = reloadCollection(now);
    assert.equal(ok.replace, true);
    assert.deepEqual(
      ok.list.map((f) => f.id),
      ["a"],
    );
    for (const broken of ["{", '{"not":"array"}']) {
      getItem = () => broken;
      assert.deepEqual(reloadCollection(now), { replace: false });
    }
    getItem = () => {
      throw new Error("blocked");
    };
    assert.deepEqual(reloadCollection(now), { replace: false });
  } finally {
    delete globalThis.window;
  }
});

test("serializeJsonLd: '<' を残さず、内容は変えない", () => {
  const data = { name: "</script><script>alert(1)</script>", n: 0 };
  const json = serializeJsonLd(data);
  assert.doesNotMatch(json, /</);
  assert.deepEqual(JSON.parse(json), data);
});
