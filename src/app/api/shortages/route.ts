import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const verificationStatus = searchParams.get("verificationStatus");
    const hub = searchParams.get("hub");
    const operator = searchParams.get("operator");
    const search = searchParams.get("search");

    const where: any = {};

    if (status) {
      where.status = status;
    }
    if (verificationStatus) {
      where.verificationStatus = verificationStatus;
    }
    if (hub) {
      where.hub = hub;
    }
    if (operator) {
      where.operator = operator;
    }
    if (search) {
      where.OR = [
        { busNo: { contains: search, mode: "insensitive" } },
        { regNumber: { contains: search, mode: "insensitive" } },
        { oldDriverName: { contains: search, mode: "insensitive" } },
        { newDriverName: { contains: search, mode: "insensitive" } },
      ];
    }

    const shortages = await prisma.driverShortage.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        oldDriver: true,
        newDriver: true,
        debitLogs: true,
      },
    });

    return NextResponse.json({ success: true, data: shortages });
  } catch (error) {
    console.error("Error fetching shortages:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch shortages" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Try to find old driver by mobile
    let oldDriverId = null;
    if (body.oldDriverContact) {
      const oldDriver = await prisma.driver.findUnique({
        where: { mobile: body.oldDriverContact },
      });
      if (oldDriver) {
        oldDriverId = oldDriver.id;
      }
    }

    const shortage = await prisma.driverShortage.create({
      data: {
        busNo: body.busNo,
        regNumber: body.regNumber,
        business: body.business,
        type: body.type,
        status: body.status || "OPEN",
        assignedTo: body.assignedTo,
        oldDriverId,
        oldDriverName: body.oldDriverName,
        oldDriverContact: body.oldDriverContact,
        oldDriverRemarks: body.oldDriverRemarks,
        hub: body.hub,
        priority: body.priority,
        baseLocation: body.baseLocation,
        currentRoute: body.currentRoute,
        routeLaunch: body.routeLaunch,
        startDate: body.startDate ? new Date(body.startDate) : new Date(),
        reasonForLeaving: body.reasonForLeaving,
        reasonDescription: body.reasonDescription,
        operator: body.operator,
        verificationStatus: body.verificationStatus || "PENDING",
        origin: body.origin || "MANUAL",
        originReference: body.originReference,
      },
      include: {
        oldDriver: true,
        newDriver: true,
      },
    });

    return NextResponse.json({ success: true, data: shortage }, { status: 201 });
  } catch (error) {
    console.error("Error creating shortage:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create shortage" },
      { status: 500 }
    );
  }
}
