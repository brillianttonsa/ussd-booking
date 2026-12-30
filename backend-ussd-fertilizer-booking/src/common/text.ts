/** 72000 -> "72,000" */
export function money(value: number): string {
  return value.toLocaleString('en-US');
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Dar_es_Salaam',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** Tanzanian time, e.g. "31/12 14:05". */
export function shortDate(date: Date): string {
  return dateFormat.format(date).replace(',', '');
}
