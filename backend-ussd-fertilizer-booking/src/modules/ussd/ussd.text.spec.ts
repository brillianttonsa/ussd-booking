import { shortDate } from '../../common/text';
import { clip, listPages, MAX_SCREEN } from './ussd.text';

describe('USSD text', () => {
  const choices = Array.from({ length: 12 }, (_, i) => ({
    id: String(i),
    label: `Duka la Pembejeo namba ${i + 1}`,
  }));

  it('splits long lists into screens that fit, without losing items', () => {
    const pages = listPages('Chagua duka', choices);
    expect(pages.length).toBeGreaterThan(1);
    pages.forEach((page) =>
      expect(page.length).toBeLessThanOrEqual(MAX_SCREEN),
    );
    choices.forEach((choice, i) =>
      expect(pages.join('\n').split('\n')).toContain(
        `${i + 1} ${choice.label}`,
      ),
    );
  });

  it('offers "more" on every screen except the last', () => {
    const pages = listPages('Chagua duka', choices);
    pages
      .slice(0, -1)
      .forEach((page) => expect(page).toContain('\n98 Zaidi\n0 Rudi'));
    expect(pages.at(-1)).not.toContain('98 Zaidi');
  });

  it('shortens long names', () => {
    expect(clip('Mbolea', 10)).toBe('Mbolea');
    expect(clip('Mbolea Kiganjani', 10)).toBe('Mbolea Ki.');
  });

  it('shows dates in Tanzanian time', () => {
    expect(shortDate(new Date('2026-12-31T22:05:00Z'))).toBe('01/01 01:05');
  });
});
