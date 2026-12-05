import { describe, expect, it } from "vitest";
import type { Session } from "next-auth";
import { getSessionUser, hasRole, requireRole } from "@/lib/auth-guards";

function makeSession(role: "TECH_LEAD" | "DEVELOPER"): Session {
  return {
    user: {
      id: "user-1",
      name: "Teste",
      email: "teste@example.com",
      role,
    },
    expires: "2099-01-01T00:00:00.000Z",
  };
}

describe("auth guards", () => {
  it("throws 401 when session is missing", () => {
    expect(() => getSessionUser(null)).toThrowError(/não autenticado/i);
  });

  it("allows TECH_LEAD when role is permitted", () => {
    const session = makeSession("TECH_LEAD");
    expect(requireRole(session, ["TECH_LEAD"]).role).toBe("TECH_LEAD");
  });

  it("denies DEVELOPER when TECH_LEAD is required", () => {
    const session = makeSession("DEVELOPER");
    expect(() => requireRole(session, ["TECH_LEAD"])).toThrowError(/não autorizado/i);
  });

  it("hasRole returns false for missing session", () => {
    expect(hasRole(null, ["TECH_LEAD"])).toBe(false);
  });

  it("hasRole returns true for allowed role", () => {
    expect(hasRole(makeSession("DEVELOPER"), ["DEVELOPER", "TECH_LEAD"])).toBe(true);
  });
});
