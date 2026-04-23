/**
 * Deterministic date formatters — avoid `toLocaleDateString(locale, ...)` in SSR'd
 * client components because Node's ICU and V8's ICU disagree on minor whitespace in
 * locale output (e.g. zh-TW's "日 星期四" vs "日星期四"), which causes React
 * hydration mismatches.
 */

const WEEKDAYS_ZH = ['日', '一', '二', '三', '四', '五', '六'] as const;
const MONTHS_EN_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

/** "2026年4月23日 星期四" */
export const formatDateZhTW = (d: Date): string =>
  `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 星期${WEEKDAYS_ZH[d.getDay()]}`;

/** "Apr 23" — en-US month-short + day-numeric */
export const formatDateEnShort = (d: Date): string =>
  `${MONTHS_EN_SHORT[d.getMonth()]} ${d.getDate()}`;
