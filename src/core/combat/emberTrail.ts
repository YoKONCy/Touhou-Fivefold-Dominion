export const EMBER_LIFETIME_ROUNDS = 2;

/** 同一队火鼠再次离开某格时刷新该格，其他余烬各自到期消退。 */
export function recordEmber<T extends { sourceId: string; key: string }>(marks: readonly T[], newest: T): T[] {
  const remaining = marks.filter(mark => mark.sourceId !== newest.sourceId || mark.key !== newest.key);
  return [...remaining, newest];
}
