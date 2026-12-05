import type { Session } from "next-auth";

export type AppRole = "TECH_LEAD" | "DEVELOPER";

export class AuthError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "AuthError";
    this.status = status;
  }
}

export function getSessionUser(session: Session | null): Session["user"] {
  if (!session?.user?.id || !session.user.role) {
    throw new AuthError("Não autenticado.", 401);
  }
  return session.user;
}

export function requireRole(session: Session | null, allowedRoles: AppRole[]) {
  const user = getSessionUser(session);
  if (!allowedRoles.includes(user.role as AppRole)) {
    throw new AuthError("Acesso não autorizado.", 403);
  }
  return user;
}

export function hasRole(session: Session | null, allowedRoles: AppRole[]): boolean {
  const role = session?.user?.role as AppRole | undefined;
  return !!role && allowedRoles.includes(role);
}
