import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const alignmentStatus = searchParams.get("alignmentStatus");
    const onboardingStatus = searchParams.get("onboardingStatus");
    const team = searchParams.get("team");
    const search = searchParams.get("search");

    const where: any = {};

    if (alignmentStatus) {
      where.alignmentStatus = alignmentStatus;
    }
    if (onboardingStatus) {
      where.onboardingStatus = onboardingStatus;
    }
    if (team) {
      where.team = team;
    }
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { mobile: { contains: search } },
        { driver: { name: { contains: search, mode: "insensitive" } } },
      ];
    }

    const pipeline = await prisma.driverPipeline.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        driver: true,
      },
    });

    return NextResponse.json({ success: true, data: pipeline });
  } catch (error) {
    console.error("Error fetching pipeline:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch pipeline" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Check if driver with this mobile exists
    let driverId = null;
    if (body.mobile) {
      const existingDriver = await prisma.driver.findUnique({
        where: { mobile: body.mobile },
      });

      if (existingDriver) {
        driverId = existingDriver.id;
      } else {
        // Create inactive driver
        const newDriver = await prisma.driver.create({
          data: {
            name: body.name,
            mobile: body.mobile,
            status: "INACTIVE",
            team: body.team,
            origin: "SYSTEM",
            originReference: "pipeline-entry",
          },
        });
        driverId = newDriver.id;
      }
    }

    const pipeline = await prisma.driverPipeline.create({
      data: {
        driverId,
        name: body.name,
        mobile: body.mobile,
        team: body.team,
        alignmentStatus: body.alignmentStatus || "OPEN",
        onboardingStatus: body.onboardingStatus || "PENDING",
        preferredHub: body.preferredHub,
        location: body.location,
        source: body.source,
        remarks: body.remarks,
        entryDate: new Date(),
        origin: body.origin || "MANUAL",
        originReference: body.originReference,
      },
      include: {
        driver: true,
      },
    });

    return NextResponse.json({ success: true, data: pipeline }, { status: 201 });
  } catch (error: any) {
    console.error("Error creating pipeline entry:", error);
    if (error.code === "P2002") {
      return NextResponse.json(
        { success: false, error: "A pipeline entry for this driver already exists" },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: "Failed to create pipeline entry" },
      { status: 500 }
    );
  }
}
