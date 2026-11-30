export function fieldA11y(errors: Record<string, string>, name: string) {
  const message = errors[name];
  return {
    'aria-invalid': message ? (true as const) : undefined,
    'aria-describedby': message ? `${name}-error` : undefined,
  };
}
