export function shouldReturnAvailabilityWarnings(
  hasWarnings: boolean,
  confirmWarnings: boolean,
): boolean {
  return hasWarnings && !confirmWarnings;
}
