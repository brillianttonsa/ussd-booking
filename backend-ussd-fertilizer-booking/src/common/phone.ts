import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { Matches } from 'class-validator';

/**
 * Converts any common way of writing a Tanzanian mobile number
 * (0712345678, 255712345678, +255 712 345 678) to +255712345678.
 * One stored format means the same person always matches their own records.
 * Returns null when the number is not a Tanzanian mobile number.
 */
export function normalizePhone(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const match = /^(?:\+?255|0)([67]\d{8})$/.exec(value.replace(/[\s-]/g, ''));
  return match ? `+255${match[1]}` : null;
}

/** DTO decorator: normalises the phone number, then rejects invalid ones. */
export function IsTanzanianPhone() {
  return applyDecorators(
    Transform(({ value }: { value: unknown }) => normalizePhone(value)),
    Matches(/^\+255[67]\d{8}$/, {
      message: 'phone must be a Tanzanian mobile number, e.g. 0712345678',
    }),
  );
}
