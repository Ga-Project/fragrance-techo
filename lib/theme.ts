// 配色の保存キーと、描画前に適用するスクリプト。

/** 利用者が選んだ配色の保存キー。 */
export const THEME_KEY = "fragrance-techo:theme";

// 保存済みテーマを描画前に適用して初期フラッシュを避ける。全ページ共通。
// 「戻る」で復元されたページ(bfcache)と、開いたままの読みものページは、あとから
// 変わった選択を描き直さないと追随できないため、pageshow と storage でも適用する。
// 選択が無いときは data-theme を外し、OS の設定に委ねる(理由は
// components/HomeApp.tsx の applyTheme のコメント参照)。読めないときは何も変えない。
// 保存はしない。
export const THEME_INIT = `(function(){var k=${JSON.stringify(THEME_KEY)};function a(){try{var t=localStorage.getItem(k),r=document.documentElement;if(t==="light"||t==="dark"){r.setAttribute("data-theme",t);}else{r.removeAttribute("data-theme");}}catch(e){}}a();addEventListener("pageshow",function(e){if(e.persisted)a();});addEventListener("storage",function(e){if(e.key===null||e.key===k)a();});})();`;
