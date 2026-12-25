import { prisma } from "./prisma";
import type { EmailOtpStore } from "./email-otp";

export const prismaEmailOtpStore: EmailOtpStore = {
  async findUserByEmail(email) {
    const user = await prisma.user.findUnique({
      where: { email },
      include: { brand: { select: { name: true } } },
    });
    if (!user) return null;
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      brandId: user.brandId,
      brandName: user.brand?.name ?? null,
      emailVerified: user.emailVerified,
    };
  },

  async invalidateUnusedOtps(email, now) {
    await prisma.emailOtp.updateMany({
      where: {
        email,
        consumedAt: null,
      },
      data: {
        consumedAt: now,
      },
    });
  },

  async createOtp(data) {
    return prisma.emailOtp.create({
      data: {
        email: data.email,
        codeHash: data.codeHash,
        expiresAt: data.expiresAt,
      },
    });
  },

  async findLatestActiveOtp(email, now) {
    return prisma.emailOtp.findFirst({
      where: {
        email,
        consumedAt: null,
        expiresAt: { gt: now },
      },
      orderBy: { createdAt: "desc" },
    });
  },

  async incrementAttempts(id, nextAttempts, now) {
    await prisma.emailOtp.update({
      where: { id },
      data: {
        attempts: nextAttempts,
        ...(nextAttempts >= 5 ? { consumedAt: now } : {}),
      },
    });
  },

  async consumeOtp(id, maxAttempts, now) {
    const res = await prisma.emailOtp.updateMany({
      where: {
        id,
        consumedAt: null,
        expiresAt: { gt: now },
        attempts: { lt: maxAttempts },
      },
      data: {
        consumedAt: now,
      },
    });
    return res.count === 1;
  },

  async markUserEmailVerified(userId, now) {
    await prisma.user.update({
      where: {
        id: userId,
        emailVerified: null,
      },
      data: {
        emailVerified: now,
      },
    });
  },
};
