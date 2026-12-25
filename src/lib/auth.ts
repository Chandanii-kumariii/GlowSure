import type { NextAuthOptions } from "next-auth";
import { getServerSession } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { prisma } from "./prisma";
import { verifyPassword } from "./crypto";
import { verifyEmailOtpWithStore } from "./email-otp";
import { prismaEmailOtpStore } from "./email-otp-prisma";
import type { AppUserRole } from "@/types/next-auth";

const providers: NextAuthOptions["providers"] = [
  CredentialsProvider({
    name: "Brand or Admin Email",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials) {
      const email = credentials?.email?.trim().toLowerCase();
      const password = credentials?.password;
      if (!email || !password) return null;

      const user = await prisma.user.findUnique({
        where: { email },
        include: { brand: true },
      });

      if (!user || !user.passwordHash) {
        return null;
      }

      if (!verifyPassword(password, user.passwordHash)) {
        return null;
      }

      return {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role as AppUserRole,
        brandId: user.brandId,
        brandName: user.brand?.name ?? null,
      };
    },
  }),
  CredentialsProvider({
    id: "email-otp",
    name: "Brand Email OTP",
    credentials: {
      email: { label: "Email", type: "email" },
      otp: { label: "6-digit OTP", type: "text" },
    },
    async authorize(credentials) {
      const email = credentials?.email?.trim().toLowerCase();
      const otp = credentials?.otp?.trim();
      if (!email || !otp) return null;

      const verifiedUser = await verifyEmailOtpWithStore(
        prismaEmailOtpStore,
        email,
        otp
      );
      if (!verifiedUser) {
        return null;
      }

      return {
        id: verifiedUser.id,
        email: verifiedUser.email,
        name: verifiedUser.name,
        role: verifiedUser.role as AppUserRole,
        brandId: verifiedUser.brandId,
        brandName: verifiedUser.brandName,
      };
    },
  }),
];

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  providers.push(
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    })
  );
}

export const authOptions: NextAuthOptions = {
  providers,
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 7,
  },
  secret: (() => {
    const configured = process.env.NEXTAUTH_SECRET?.trim();
    if (configured) return configured;

    if (
      process.env.NODE_ENV === "production" &&
      process.env.NEXT_PHASE !== "phase-production-build"
    ) {
      throw new Error(
        "NEXTAUTH_SECRET environment variable is required in production."
      );
    }

    const g = globalThis as { __glowsureDevAuthSecret?: string };
    if (!g.__glowsureDevAuthSecret) {
      g.__glowsureDevAuthSecret = globalThis.crypto.randomUUID();
    }
    return g.__glowsureDevAuthSecret;
  })(),
  pages: {
    signIn: "/dashboard",
  },
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google" && user.email) {
        const email = user.email.toLowerCase();
        const existing = await prisma.user.findUnique({
          where: { email },
          include: { brand: true },
        });
        if (!existing) {
          // Google login is optional; provisioned users or new brand accounts default to BRAND
          const created = await prisma.user.create({
            data: {
              email,
              name: user.name || email.split("@")[0],
              image: user.image,
              role: "BRAND",
            },
          });
          user.id = created.id;
          user.role = "BRAND";
          user.brandId = null;
          user.brandName = null;
        } else {
          user.id = existing.id;
          user.role = existing.role as AppUserRole;
          user.brandId = existing.brandId;
          user.brandName = existing.brand?.name ?? null;
        }
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.brandId = user.brandId;
        token.brandName = user.brandName;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.role = token.role;
        session.user.brandId = token.brandId;
        session.user.brandName = token.brandName;
      }
      return session;
    },
  },
};

export function getAuthSession() {
  return getServerSession(authOptions);
}

export function isGoogleAuthEnabled(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}
