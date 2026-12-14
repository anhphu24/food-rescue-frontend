import type { Page } from './types';

/** Read every API page without silently dropping records beyond the first page. */
export async function collectPages<T>(fetchPage: (page: number) => Promise<Page<T>>, maxPages = 50): Promise<T[]> {
  const items: T[] = [];
  for (let page = 1; page <= maxPages; page++) {
    const response = await fetchPage(page);
    items.push(...response.results);
    if (!response.next) return items;
  }
  throw new Error('件数が多いため、すべてのデータを取得できませんでした。');
}

/** Keep detail requests bounded even when the list spans several pages. */
export async function mapInBatches<T, U>(items: T[], load: (item: T) => Promise<U>, batchSize = 8): Promise<U[]> {
  const results: U[] = [];
  for (let index = 0; index < items.length; index += batchSize) {
    results.push(...await Promise.all(items.slice(index, index + batchSize).map(load)));
  }
  return results;
}
