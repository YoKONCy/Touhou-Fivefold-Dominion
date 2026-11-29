export const EMBER_LIFETIME_ROUNDS = 2;
const MAX_EMBERS_PER_STACK = 5;

/** 同一队火鼠重访某格会刷新该格，只保留最近的五个离开格。 */
export function recordEmber<T extends { sourceId: string; key: string }>(marks: readonly T[], newest: T): T[] {
  const own = marks.filter(mark => mark.sourceId === newest.sourceId && mark.key !== newest.key);
  own.push(newest);
  return [...marks.filter(mark => mark.sourceId !== newest.sourceId), ...own.slice(-MAX_EMBERS_PER_STACK)];
}
