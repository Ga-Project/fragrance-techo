// 「香水1本は何回使えるか」の計算(DOM 非依存・テスト可能)。
//
// 読みものページに載る数値はすべてここで作る。1プッシュの量と使い切りまでの日数は
// アプリ本体の予測(lib/suggest.ts)と同じ定義・同じ計算を使う。

import { DAYS_PER_MONTH, DAY_LABEL_LIMIT, MONTHS_PER_YEAR } from "./format.ts";
import { emptyDraft } from "./model.ts";
import { ML_PER_SPRAY, daysUntilEmpty } from "./suggest.ts";

/** 早見表に並べる容量(ml)。 */
export const GUIDE_VOLUMES_ML = [10, 30, 50, 75, 100] as const;
/** 早見表に並べる「1回のプッシュ数」。 */
export const GUIDE_SPRAYS_PER_USE = [1, 2, 3, 4] as const;
/** 早見表に並べる「週あたりの使用回数」。 */
export const GUIDE_USES_PER_WEEK = [1, 3, 5, 7] as const;

/**
 * 切り捨ての直前に足す許容誤差。0.1 は2進小数で正確に表せないため、割り切れるはずの
 * 値が 2.9999999999999996 のようになる(0.3 / 0.1)。そのまま切り捨てると1回減る。
 */
const FLOOR_TOLERANCE = 1e-9;

/** 満量のボトルから出せるプッシュ数(小数点以下は切り捨て)。 */
export function totalSprays(volumeMl: number): number {
  return Math.floor(volumeMl / ML_PER_SPRAY + FLOOR_TOLERANCE);
}

/** 満量のボトルを使える回数。1回分に満たない端数は数えない(切り捨て)。 */
export function usesPerBottle(volumeMl: number, spraysPerUse: number): number {
  return Math.floor(totalSprays(volumeMl) / spraysPerUse + FLOOR_TOLERANCE);
}

/** 満量・使用記録なしのボトルが空になるまでの日数(アプリの使い切り予測と同じ)。 */
export function daysPerBottle(
  volumeMl: number,
  spraysPerUse: number,
  usesPerWeek: number,
): number | null {
  const today = "2000-01-01"; // 使用記録が無いボトルの予測は日付に依存しない
  return daysUntilEmpty(
    {
      ...emptyDraft(today),
      volumeMl,
      remainingPct: 100,
      sprayPerUse: spraysPerUse,
      usesPerWeek,
      wearLog: [],
    },
    today,
  );
}

/**
 * 日数の、読みもの向けの表記。列どうしを比べやすいように、1年以上は年(小数第1位)で
 * そろえる。「およそ」であることは表の見出しで示すので「約」は付けない。
 * 日数の区切り(DAY_LABEL_LIMIT)と1か月の日数はアプリの表記と同じ。
 */
export function guidePeriod(days: number | null): string {
  if (days === null || !Number.isFinite(days)) return "—";
  if (days <= 0) return "まもなく";
  if (days < DAY_LABEL_LIMIT) return `${days}日`;
  const months = Math.round(days / DAYS_PER_MONTH);
  if (months < MONTHS_PER_YEAR) return `${months}か月`;
  // 先に10倍してから割る(月数÷12を直接丸めると、2進小数の誤差が丸めに出る)。
  const tenths = Math.round((months * 10) / MONTHS_PER_YEAR);
  return `${(tenths / 10).toFixed(1)}年`;
}

/** 満量のボトルを使い切るまでの期間の表記。 */
export function periodLabel(
  volumeMl: number,
  spraysPerUse: number,
  usesPerWeek: number,
): string {
  return guidePeriod(daysPerBottle(volumeMl, spraysPerUse, usesPerWeek));
}

/** アプリで新しいボトルを迎えるときの初期値。本文の例に使う。 */
export function exampleBottle(): {
  volumeMl: number;
  spraysPerUse: number;
  usesPerWeek: number;
} {
  const draft = emptyDraft("2000-01-01");
  return {
    volumeMl: draft.volumeMl,
    spraysPerUse: draft.sprayPerUse,
    usesPerWeek: draft.usesPerWeek,
  };
}
