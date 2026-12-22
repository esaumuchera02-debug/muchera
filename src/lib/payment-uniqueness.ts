/** True when PostgreSQL rejected an insert/update because a unique constraint or index matched. */
export function isUniqueConstraintViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "23505";
}
