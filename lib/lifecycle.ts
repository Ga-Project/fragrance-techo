// 画面が「戻ってきた」ときの読み直しの購読(DOM の型に依存しすぎない・テスト可能)。
//
// ブラウザの「戻る」で bfcache から復元されたページは、スクリプトを実行し直さず、
// 止まった時点の状態のまま現れる。persisted が true の pageshow で読み直す。

type Unsubscribe = () => void;

function listen(
  target: EventTarget,
  type: string,
  handler: (e: Event) => void,
): Unsubscribe {
  target.addEventListener(type, handler);
  return () => target.removeEventListener(type, handler);
}

function all(...subscriptions: Unsubscribe[]): Unsubscribe {
  return () => {
    for (const unsubscribe of subscriptions) unsubscribe();
  };
}

/** bfcache から復元されたときだけ呼ぶ(通常の読み込みの pageshow では呼ばない)。 */
export function onPageRestore(
  target: EventTarget,
  handler: () => void,
): Unsubscribe {
  return listen(target, "pageshow", (e) => {
    if ((e as Event & { persisted?: boolean }).persisted) handler();
  });
}

/** 「いま」の日付を読み直すきっかけ(可視化・フォーカス・復元)。 */
export function subscribeDayRefresh(
  win: EventTarget,
  doc: EventTarget & { readonly visibilityState: string },
  refresh: () => void,
): Unsubscribe {
  return all(
    listen(doc, "visibilitychange", () => {
      if (doc.visibilityState === "visible") refresh();
    }),
    listen(win, "focus", () => refresh()),
    onPageRestore(win, refresh),
  );
}

/**
 * 保存されている記録と配色を読み直すきっかけ(別タブの書き換え・復元)。
 * 復元されたページには止まっていた間の storage イベントが届くとは限らないため、
 * 復元では両方を読み直す。
 */
export function subscribeStoredState(
  win: EventTarget,
  options: {
    listKey: string;
    themeKey: string;
    /** その storage イベントがこのアプリの保存先のものか。 */
    isOwnArea: (area: unknown) => boolean;
    reloadList: () => void;
    reloadTheme: () => void;
  },
): Unsubscribe {
  const { listKey, themeKey, isOwnArea, reloadList, reloadTheme } = options;
  return all(
    listen(win, "storage", (event) => {
      const e = event as Event & { key?: string | null; storageArea?: unknown };
      if (e.storageArea && !isOwnArea(e.storageArea)) return;
      // key === null はサイトデータの一括消去(clear)。両方を読み直す。
      if (e.key === null || e.key === listKey) reloadList();
      if (e.key === null || e.key === themeKey) reloadTheme();
    }),
    onPageRestore(win, () => {
      reloadList();
      reloadTheme();
    }),
  );
}
