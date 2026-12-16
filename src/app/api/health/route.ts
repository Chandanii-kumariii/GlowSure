import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const brandsRegistered = await prisma.brand.count();
    return NextResponse.json({
      status: "ok",
      service: "glowsure-trust-layer",
      database: "postgresql-prisma",
      brandsRegistered,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Health check error:", error);
    return NextResponse.json({ status: "error" }, { status: 500 });
  }
}
