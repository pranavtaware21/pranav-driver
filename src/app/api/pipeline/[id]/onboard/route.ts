import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { onPipelineOnboarded } from "@/lib/automation";

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const pipeline = await prisma.driverPipeline.findUnique({
      where: { id: params.id },
      include: { driver: true },
    });

    if (!pipeline) {
      return NextResponse.json(
        { success: false, error: "Pipeline entry not found" },
        { status: 404 }
      );
    }

    if (pipeline.onboardingStatus === "ONBOARDED") {
      return NextResponse.json(
        { success: false, error: "Already onboarded" },
        { status: 400 }
      );
    }

    // Update pipeline status
    const updatedPipeline = await prisma.driverPipeline.update({
      where: { id: params.id },
      data: {
        onboardingStatus: "ONBOARDED",
        alignmentStatus: "CLOSED",
      },
      include: { driver: true },
    });

    // Trigger automation to activate driver
    await onPipelineOnboarded(updatedPipeline);

    return NextResponse.json({
      success: true,
      data: updatedPipeline,
      message: "Driver onboarded successfully",
    });
  } catch (error) {
    console.error("Error onboarding driver:", error);
    return NextResponse.json(
      { success: false, error: "Failed to onboard driver" },
      { status: 500 }
    );
  }
}
