import type { Choice } from './ussd.types';

/** A USSD message holds 182 characters; this leaves room for a notice line. */
export const MAX_SCREEN = 160;
export const BACK = '0';
export const MORE = '98';

/** Shortens long names so that a screen always fits. */
export function clip(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}.`;
}

/**
 * Splits a list into screens that fit. Numbers continue across screens
 * (1, 2, 3 | 4, 5 ...), so a number always means the same item.
 */
export function listPages(title: string, choices: Choice[]): string[] {
  const footer = `\n${MORE} Zaidi\n${BACK} Rudi`;
  const pages: string[] = [];
  let lines = '';

  choices.forEach((choice, index) => {
    const line = `\n${index + 1} ${choice.label}`;
    if (lines && (title + lines + line + footer).length > MAX_SCREEN) {
      pages.push(lines);
      lines = '';
    }
    lines += line;
  });
  pages.push(lines);

  return pages.map((body, index) => {
    const more = index < pages.length - 1 ? `\n${MORE} Zaidi` : '';
    return `${title}${body}${more}\n${BACK} Rudi`;
  });
}
