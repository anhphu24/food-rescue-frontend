/** Present API decimal strings without changing their stored values. */
export const formatYen = (value: string | number | null | undefined): string =>
  value == null ? '—' : Number(value).toLocaleString('ja-JP', { maximumFractionDigits: 2 });

export const formatKg = (value: string | number | null | undefined): string =>
  value == null ? '—' : Number(value).toLocaleString('ja-JP', { maximumFractionDigits: 6 });

export const formatPercent = (value: string | number): string =>
  Number(value).toLocaleString('ja-JP', { maximumFractionDigits: 2 });
