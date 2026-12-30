/** True when PostgreSQL rejected a row because a unique value already exists. */
export function isUniqueViolation(error: unknown): boolean {
  // Drizzle wraps the driver error, so the PostgreSQL code can be on `cause`.
  const candidate = error as { code?: string; cause?: { code?: string } };
  return candidate?.code === '23505' || candidate?.cause?.code === '23505';
}
