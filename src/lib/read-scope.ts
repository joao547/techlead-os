// Read-scope helpers shared by dashboard and daily pages.
// Role rules: TECH_LEAD sees all; DEVELOPER sees only their own member data.

// Valid nil UUID used as sentinel so UUID-typed queries return no rows instead of erroring.
export const NO_MEMBER_ID = "00000000-0000-0000-0000-000000000000";

export type MemberIdFilter = { id?: string };
export type TeamMemberIdFilter = { teamMemberId?: string };

/** Prisma where fragment for daily entries visible to the current user. */
export function dailyScopeWhere(canManage: boolean, ownMemberId: string | null | undefined): TeamMemberIdFilter {
  if (canManage) return {};
  return { teamMemberId: ownMemberId ?? NO_MEMBER_ID };
}

/** Prisma where fragment for team members visible to the current user. */
export function memberScopeWhere(canManage: boolean, ownMemberId: string | null | undefined): MemberIdFilter {
  if (canManage) return {};
  return { id: ownMemberId ?? NO_MEMBER_ID };
}

/** Selected member filter on daily screen: DEVELOPER is always forced to own member. */
export function resolveSelectedMemberId(
  canManage: boolean,
  requestedMemberId: string | undefined,
  ownMemberId: string | null | undefined,
): string | undefined {
  if (canManage) return requestedMemberId;
  return ownMemberId ?? undefined;
}

/** Restricts a member list to what the current user can see. */
export function filterMembersForScope<T extends { id: string }>(
  members: T[],
  canManage: boolean,
  ownMemberId: string | null | undefined,
): T[] {
  if (canManage) return members;
  if (!ownMemberId) return [];
  return members.filter((m) => m.id === ownMemberId);
}
