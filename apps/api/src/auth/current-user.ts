export interface CurrentUser {
  id: string | null;
  role: string | null;
}

/**
 * The only place that says who is making a request. Everyone shares one
 * password for now, so there is no identity or role to report.
 */
export function currentUser(): CurrentUser {
  return { id: null, role: null };
}
