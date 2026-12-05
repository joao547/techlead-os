import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface User {
    id: string;
    role: "TECH_LEAD" | "DEVELOPER";
  }

  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      role: "TECH_LEAD" | "DEVELOPER";
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: "TECH_LEAD" | "DEVELOPER";
  }
}
