import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const team = searchParams.get("team");
    const origin = searchParams.get("origin");
    const search = searchParams.get("search");

    const where: any = {};

    if (status) {
      where.status = status;
    }
    if (team) {
      where.team = team;
    }
    if (origin) {
      where.origin = origin;
    }
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { mobile: { contains: search } },
        { driverCode: { contains: search, mode: "insensitive" } },
      ];
    }

    const drivers = await prisma.driver.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        pipeline: true,
      },
    });

    return NextResponse.json({ success: true, data: drivers });
  } catch (error) {
    console.error("Error fetching drivers:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch drivers" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const driver = await prisma.driver.create({
      data: {
        name: body.name,
        mobile: body.mobile,
        status: body.status || "INACTIVE",
        team: body.team,
        driverCode: body.driverCode,
        origin: body.origin || "MANUAL",
        originReference: body.originReference,
        dateOfBirth: body.dateOfBirth ? new Date(body.dateOfBirth) : null,
        drivingLicense: body.drivingLicense,
        aadharNo: body.aadharNo,
        hometown: body.hometown,
        residenceLocation: body.residenceLocation,
        sourcedBy: body.sourcedBy,
        onboardedBy: body.onboardedBy,
        remarks: body.remarks,
      },
    });

    return NextResponse.json({ success: true, data: driver }, { status: 201 });
  } catch (error: any) {
    console.error("Error creating driver:", error);
    if (error.code === "P2002") {
      return NextResponse.json(
        { success: false, error: "A driver with this mobile number already exists" },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: "Failed to create driver" },
      { status: 500 }
    );
  }
}
