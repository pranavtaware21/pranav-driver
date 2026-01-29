import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { onLeadInterested } from "@/lib/automation";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const lead = await prisma.driverLead.findUnique({
      where: { id: params.id },
    });

    if (!lead) {
      return NextResponse.json(
        { success: false, error: "Lead not found" },
        { status: 404 }
      );
    }

    if (lead.status !== "INTERESTED") {
      return NextResponse.json(
        { success: false, error: "Only interested leads can be sent to pipeline" },
        { status: 400 }
      );
    }

    // Use automation to convert lead to pipeline
    await onLeadInterested(lead);

    return NextResponse.json({
      success: true,
      message: "Lead sent to pipeline successfully",
    });
  } catch (error) {
    console.error("Error sending lead to pipeline:", error);
    return NextResponse.json(
      { success: false, error: "Failed to send lead to pipeline" },
      { status: 500 }
    );
  }
}
