import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const operator = searchParams.get("operator");
    const debitDecision = searchParams.get("debitDecision");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    const where: any = {};

    if (operator) {
      where.operator = operator;
    }
    if (debitDecision) {
      where.debitDecision = debitDecision;
    }
    if (startDate || endDate) {
      where.logDate = {};
      if (startDate) {
        where.logDate.gte = new Date(startDate);
      }
      if (endDate) {
        where.logDate.lte = new Date(endDate);
      }
    }

    const logs = await prisma.operatorDebitLog.findMany({
      where,
      orderBy: { logDate: "desc" },
      include: {
        shortage: true,
      },
    });

    return NextResponse.json({ success: true, data: logs });
  } catch (error) {
    console.error("Error fetching debit logs:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch debit logs" },
      { status: 500 }
    );
  }
}
