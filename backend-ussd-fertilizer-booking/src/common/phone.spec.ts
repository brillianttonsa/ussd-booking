import { normalizePhone } from './phone';

describe('normalizePhone', () => {
  it.each(['0712345678', '255712345678', '+255712345678', '+255 712-345-678'])(
    'accepts %s',
    (input) => expect(normalizePhone(input)).toBe('+255712345678'),
  );

  it.each([
    '',
    '712345678',
    '0212345678',
    '07123456789',
    '+254712345678',
    null,
  ])('rejects %s', (input) => expect(normalizePhone(input)).toBeNull());
});
