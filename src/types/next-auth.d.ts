import type { DefaultSession } from "next-auth";

export type AppUserRole = "BRAND" | "ADMIN";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: AppUserRole;
      brandId: string | null;
      brandName: string | null;
    } & DefaultSession["user"];
  }

  interface User {
    id: string;
    role: AppUserRole;
    brandId: string | null;
    brandName: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: AppUserRole;
    brandId: string | null;
    brandName: string | null;
  }
}
