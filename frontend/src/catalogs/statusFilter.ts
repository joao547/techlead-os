export const PROJECT_STATUS_FILTERS = ['ACTIVE', 'ARCHIVED'] as const;
export const ASSIGNEE_STATUS_FILTERS = ['ACTIVE', 'INACTIVE'] as const;

export function readStatusFilter(
  params: URLSearchParams,
  allowed: readonly string[],
): string {
  const status = params.get('status');
  return status && allowed.includes(status) ? status : '';
}

export function withStatusFilter(
  params: URLSearchParams,
  status: string,
): URLSearchParams {
  const next = new URLSearchParams(params);
  if (status) {
    next.set('status', status);
  } else {
    next.delete('status');
  }
  return next;
}
