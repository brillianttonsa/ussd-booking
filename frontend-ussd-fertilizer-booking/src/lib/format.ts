/** 72000 -> "TZS 72,000" */
export function money(value: number): string {
  return `TZS ${value.toLocaleString('en-US')}`
}

/** Short numbers for a chart axis: 1500000 -> "1.5M", 20000 -> "20K" */
export function compact(value: number): string {
  if (value >= 1_000_000) return `${value / 1_000_000}M`
  if (value >= 10_000) return `${value / 1_000}K`
  return value.toLocaleString('en-US')
}

/** +255754000111 -> "0754 000 111", the way people write it. */
export function phone(value: string): string {
  return value.replace(/^\+255(\d{3})(\d{3})(\d{3})$/, '0$1 $2 $3')
}
