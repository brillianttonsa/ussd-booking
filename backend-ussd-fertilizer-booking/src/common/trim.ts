import { Transform } from 'class-transformer';

/** DTO decorator: trims and collapses repeated spaces before validation. */
export function Trim() {
  return Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value,
  );
}
