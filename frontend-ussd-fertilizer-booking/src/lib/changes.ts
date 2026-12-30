/**
 * Returns only the fields that differ from the original. Matters for stock:
 * if a seller edits just the price, sending the old quantity as well would
 * undo orders that farmers placed while the form was open.
 */
export function changedFields<T extends object>(
  original: T,
  edited: T,
): Partial<T> {
  const entries = Object.entries(edited).filter(
    ([key, value]) => original[key as keyof T] !== value,
  )
  return Object.fromEntries(entries) as Partial<T>
}
