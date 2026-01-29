import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const [
      totalDrivers,
      activeDrivers,
      inactiveDrivers,
      totalLeads,
      interestedLeads,
      pipelineCount,
      pendingPipeline,
      openShortages,
      closedShortages,
    ] = await Promise.all([
      prisma.driver.count(),
      prisma.driver.count({ where: { status: "ACTIVE" } }),
      prisma.driver.count({ where: { status: "INACTIVE" } }),
      prisma.driverLead.count(),
      prisma.driverLead.count({ where: { status: "INTERESTED" } }),
      prisma.driverPipeline.count(),
      prisma.driverPipeline.count({ where: { onboardingStatus: "PENDING" } }),
      prisma.driverShortage.count({ where: { status: "OPEN" } }),
      prisma.driverShortage.count({ where: { status: "CLOSED" } }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        totalDrivers,
        activeDrivers,
        inactiveDrivers,
        totalLeads,
        interestedLeads,
        pipelineCount,
        pendingPipeline,
        openShortages,
        closedShortages,
      },
    });
  } catch (error) {
    console.error("Error fetching stats:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch stats" },
      { status: 500 }
    );
  }
}
