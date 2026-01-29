import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { onShortageClosed } from "@/lib/automation";

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json().catch(() => ({}));

    const shortage = await prisma.driverShortage.findUnique({
      where: { id: params.id },
      include: {
        oldDriver: true,
        newDriver: true,
      },
    });

    if (!shortage) {
      return NextResponse.json(
        { success: false, error: "Shortage not found" },
        { status: 404 }
      );
    }

    if (shortage.status === "CLOSED") {
      return NextResponse.json(
        { success: false, error: "Shortage already closed" },
        { status: 400 }
      );
    }

    // Update shortage status
    const updatedShortage = await prisma.driverShortage.update({
      where: { id: params.id },
      data: {
        status: "CLOSED",
        closingDate: new Date(),
        verificationStatus: body.verificationStatus || shortage.verificationStatus,
        newDriverId: body.newDriverId || shortage.newDriverId,
        newDriverName: body.newDriverName || shortage.newDriverName,
        newDriverContact: body.newDriverContact || shortage.newDriverContact,
      },
      include: {
        oldDriver: true,
        newDriver: true,
      },
    });

    // Trigger debit evaluation
    await onShortageClosed(updatedShortage);

    return NextResponse.json({
      success: true,
      data: updatedShortage,
      message: "Shortage closed successfully",
    });
  } catch (error) {
    console.error("Error closing shortage:", error);
    return NextResponse.json(
      { success: false, error: "Failed to close shortage" },
      { status: 500 }
    );
  }
}
