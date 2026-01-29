import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const source = searchParams.get("source");
    const team = searchParams.get("team");
    const search = searchParams.get("search");

    const where: any = {};

    if (status) {
      where.status = status;
    }
    if (source) {
      where.source = source;
    }
    if (team) {
      where.team = team;
    }
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { mobile: { contains: search } },
      ];
    }

    const leads = await prisma.driverLead.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, data: leads });
  } catch (error) {
    console.error("Error fetching leads:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch leads" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const lead = await prisma.driverLead.create({
      data: {
        name: body.name,
        mobile: body.mobile,
        team: body.team,
        location: body.location,
        license: body.license,
        source: body.source,
        status: body.status || "INTERESTED",
        remarks: body.remarks,
        origin: body.origin || "MANUAL",
        originReference: body.originReference,
        dataDate: body.dataDate ? new Date(body.dataDate) : null,
        callingDate: body.callingDate ? new Date(body.callingDate) : null,
      },
    });

    return NextResponse.json({ success: true, data: lead }, { status: 201 });
  } catch (error) {
    console.error("Error creating lead:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create lead" },
      { status: 500 }
    );
  }
}
