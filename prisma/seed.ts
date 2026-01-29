/**
 * Database Seed Script
 *
 * Run with: npm run db:seed
 *
 * This creates sample data for development and testing.
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...\n");

  // Create sample users
  const adminUser = await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: {
      email: "admin@example.com",
      name: "Admin User",
      role: "ADMIN",
    },
  });

  console.log(`Created user: ${adminUser.email}`);

  // Create sample drivers
  const drivers = [
    {
      name: "Rajesh Kumar",
      mobile: "9876543210",
      status: "ACTIVE" as const,
      team: "Team A",
      driverCode: "DRV001",
      origin: "MANUAL" as const,
      onboardingDate: new Date("2024-01-15"),
    },
    {
      name: "Suresh Sharma",
      mobile: "9876543211",
      status: "ACTIVE" as const,
      team: "Team A",
      driverCode: "DRV002",
      origin: "MANUAL" as const,
      onboardingDate: new Date("2024-02-01"),
    },
    {
      name: "Amit Patel",
      mobile: "9876543212",
      status: "INACTIVE" as const,
      team: "Team B",
      driverCode: "DRV003",
      origin: "MANUAL" as const,
    },
    {
      name: "Vijay Singh",
      mobile: "9876543213",
      status: "ACTIVE" as const,
      team: "Team B",
      driverCode: "DRV004",
      origin: "MANUAL" as const,
      onboardingDate: new Date("2023-11-20"),
    },
    {
      name: "Manoj Verma",
      mobile: "9876543214",
      status: "BLACKLISTED" as const,
      team: "Team A",
      driverCode: "DRV005",
      origin: "MANUAL" as const,
      terminationReason: "Policy violation",
    },
  ];

  for (const driver of drivers) {
    await prisma.driver.upsert({
      where: { mobile: driver.mobile },
      update: driver,
      create: driver,
    });
  }

  console.log(`Created ${drivers.length} drivers`);

  // Create sample leads
  const leads = [
    {
      name: "Rakesh Gupta",
      mobile: "9988776655",
      source: "Work India",
      location: "Andheri",
      status: "INTERESTED" as const,
      team: "Team A",
    },
    {
      name: "Dinesh Kumar",
      mobile: "9988776656",
      source: "Apna",
      location: "Borivali",
      status: "INTERESTED" as const,
      team: "Team B",
    },
    {
      name: "Sanjay Yadav",
      mobile: "9988776657",
      source: "Referral",
      location: "Thane",
      status: "NOT_INTERESTED" as const,
      team: "Team A",
    },
    {
      name: "Kishore Mehta",
      mobile: "9988776658",
      source: "Indeed",
      location: "Navi Mumbai",
      status: "UNREACHABLE" as const,
      team: "Team B",
    },
  ];

  for (const lead of leads) {
    await prisma.driverLead.create({
      data: lead,
    });
  }

  console.log(`Created ${leads.length} leads`);

  // Create sample pipeline entries
  const pipelineEntries = [
    {
      name: "Ramesh Nair",
      mobile: "9977665544",
      team: "Team A",
      preferredHub: "Andheri Hub",
      onboardingStatus: "PENDING" as const,
      alignmentStatus: "OPEN" as const,
      source: "Walk-in",
      entryDate: new Date(),
    },
    {
      name: "Prakash Joshi",
      mobile: "9977665545",
      team: "Team B",
      preferredHub: "Thane Hub",
      onboardingStatus: "READY" as const,
      alignmentStatus: "ALIGNED" as const,
      source: "Referral",
      entryDate: new Date("2024-01-10"),
    },
  ];

  for (const entry of pipelineEntries) {
    await prisma.driverPipeline.create({
      data: entry,
    });
  }

  console.log(`Created ${pipelineEntries.length} pipeline entries`);

  // Create sample shortages
  const shortages = [
    {
      busNo: "BUS001",
      regNumber: "MH01AB1234",
      business: "B2C",
      hub: "Andheri Hub",
      status: "OPEN" as const,
      oldDriverName: "Vijay Singh",
      oldDriverContact: "9876543213",
      operator: "Operator A",
      reasonForLeaving: "Personal reasons",
      verificationStatus: "PENDING" as const,
    },
    {
      busNo: "BUS002",
      regNumber: "MH01AB5678",
      business: "B2B",
      hub: "Thane Hub",
      status: "IN_PROGRESS" as const,
      oldDriverName: "Amit Patel",
      oldDriverContact: "9876543212",
      operator: "Operator B",
      reasonForLeaving: "Better opportunity",
      verificationStatus: "SOURCED_BY_CITYFLO" as const,
    },
  ];

  for (const shortage of shortages) {
    await prisma.driverShortage.create({
      data: shortage,
    });
  }

  console.log(`Created ${shortages.length} shortages`);

  console.log("\nSeeding completed!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
