/**
 * Excel Data Import Script
 *
 * This script imports data from Excel files into the UDOP database.
 * Run with: npm run import:excel -- <path-to-excel-file>
 *
 * Expected sheets and their mappings:
 * - Driver_Details_From_IO → drivers
 * - Active_Driver_List → drivers (merge by mobile)
 * - Core_Driver → drivers (merge by mobile/ID)
 * - Active Drivers → drivers (merge)
 * - Sourcing_Master → driver_leads
 * - Pipeline → driver_pipeline
 * - Driver_Shortages → driver_shortages
 * - Driver alignment → driver_alignments
 */

import * as XLSX from "xlsx";
import { PrismaClient } from "@prisma/client";
import * as path from "path";

const prisma = new PrismaClient();

interface ImportStats {
  sheet: string;
  total: number;
  imported: number;
  updated: number;
  errors: number;
}

function parseDate(value: any): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;

  // Excel serial date number
  if (typeof value === "number") {
    const date = XLSX.SSF.parse_date_code(value);
    if (date) {
      return new Date(date.y, date.m - 1, date.d);
    }
  }

  // String date
  if (typeof value === "string") {
    const parsed = new Date(value);
    if (!isNaN(parsed.getTime())) {
      return parsed;
    }
  }

  return null;
}

function cleanMobile(mobile: any): string {
  if (!mobile) return "";
  const str = String(mobile).replace(/\D/g, "");
  // Remove country code if present
  if (str.length > 10 && str.startsWith("91")) {
    return str.slice(-10);
  }
  return str.slice(-10);
}

async function importDrivers(
  rows: any[],
  sheetName: string
): Promise<ImportStats> {
  const stats: ImportStats = {
    sheet: sheetName,
    total: rows.length,
    imported: 0,
    updated: 0,
    errors: 0,
  };

  for (const row of rows) {
    try {
      const mobile = cleanMobile(row["Mobile"] || row["Contact"] || row["Phone"]);
      if (!mobile || mobile.length !== 10) {
        stats.errors++;
        continue;
      }

      const name = row["Name"] || row["Driver Name"] || row["DriverName"];
      if (!name) {
        stats.errors++;
        continue;
      }

      const existingDriver = await prisma.driver.findUnique({
        where: { mobile },
      });

      const driverData = {
        name,
        mobile,
        driverCode: row["Driver Code"] || row["DriverCode"] || row["ID"],
        status: mapDriverStatus(row["Status"] || row["Working Status"]),
        workingStatus: row["Working Status"],
        team: row["Team"],
        dateOfBirth: parseDate(row["DOB"] || row["Date of Birth"]),
        age: parseInt(row["Age"]) || null,
        drivingLicense: row["DL"] || row["Driving License"] || row["License"],
        badgeNo: row["Badge No"] || row["Badge"],
        dlIssueDate: parseDate(row["DL Issue Date"]),
        dlExpiryDate: parseDate(row["DL Expiry Date"]),
        aadharNo: row["Aadhar"] || row["Aadhar No"],
        relativeName: row["Relative Name"] || row["Emergency Contact Name"],
        relativeContact: row["Relative Contact"] || row["Emergency Contact"],
        hometown: row["Hometown"] || row["Native Place"],
        yearsOfDriving: parseInt(row["Experience"]) || null,
        residenceLocation: row["Residence"] || row["Address"],
        onboardingDate: parseDate(row["Onboarding Date"] || row["DOJ"]),
        sourcedBy: row["Sourced By"],
        onboardedBy: row["Onboarded By"],
        softSkillSession: row["Soft Skill"],
        medicalCheckup: row["Medical"],
        pcc: row["PCC"],
        uniformStatus: row["Uniform"],
        leaveStatus: row["Leave Status"],
        leaveFrom: parseDate(row["Leave From"]),
        leaveTo: parseDate(row["Leave To"]),
        dateOfLeaving: parseDate(row["DOL"] || row["Date of Leaving"]),
        terminationReason: row["Termination Reason"] || row["Reason for Leaving"],
        remarks: row["Remarks"] || row["Comments"],
        origin: "IMPORT" as const,
        originReference: sheetName,
      };

      if (existingDriver) {
        await prisma.driver.update({
          where: { mobile },
          data: driverData,
        });
        stats.updated++;
      } else {
        await prisma.driver.create({
          data: driverData,
        });
        stats.imported++;
      }
    } catch (error) {
      console.error("Error importing driver:", error);
      stats.errors++;
    }
  }

  return stats;
}

async function importLeads(
  rows: any[],
  sheetName: string
): Promise<ImportStats> {
  const stats: ImportStats = {
    sheet: sheetName,
    total: rows.length,
    imported: 0,
    updated: 0,
    errors: 0,
  };

  for (const row of rows) {
    try {
      const mobile = cleanMobile(row["Mobile"] || row["Contact"] || row["Phone"]);
      if (!mobile || mobile.length !== 10) {
        stats.errors++;
        continue;
      }

      const name = row["Name"] || row["Candidate Name"];
      if (!name) {
        stats.errors++;
        continue;
      }

      await prisma.driverLead.create({
        data: {
          name,
          mobile,
          team: row["Team"],
          location: row["Location"] || row["Area"],
          license: row["License"] || row["DL"],
          source: row["Source"] || row["Platform"],
          status: mapLeadStatus(row["Status"]),
          remarks: row["Remarks"] || row["Comments"],
          callingDate: parseDate(row["Calling Date"]),
          followUp1Date: parseDate(row["Follow Up 1"]),
          followUp1Remarks: row["Follow Up 1 Remarks"],
          followUp2Date: parseDate(row["Follow Up 2"]),
          followUp2Remarks: row["Follow Up 2 Remarks"],
          dataDate: parseDate(row["Data Date"]),
          origin: "IMPORT" as const,
          originReference: sheetName,
        },
      });
      stats.imported++;
    } catch (error) {
      console.error("Error importing lead:", error);
      stats.errors++;
    }
  }

  return stats;
}

async function importPipeline(
  rows: any[],
  sheetName: string
): Promise<ImportStats> {
  const stats: ImportStats = {
    sheet: sheetName,
    total: rows.length,
    imported: 0,
    updated: 0,
    errors: 0,
  };

  for (const row of rows) {
    try {
      const mobile = cleanMobile(row["Mobile"] || row["Contact"]);
      const name = row["Name"] || row["Driver Name"];

      if (!name) {
        stats.errors++;
        continue;
      }

      // Try to find existing driver
      let driverId = null;
      if (mobile && mobile.length === 10) {
        const driver = await prisma.driver.findUnique({
          where: { mobile },
        });
        driverId = driver?.id;
      }

      await prisma.driverPipeline.create({
        data: {
          driverId,
          name,
          mobile,
          team: row["Team"],
          alignmentStatus: mapAlignmentStatus(row["Alignment Status"]),
          onboardingStatus: mapOnboardingStatus(row["Onboarding Status"] || row["Status"]),
          preferredHub: row["Preferred Hub"] || row["Hub"],
          location: row["Location"],
          source: row["Source"],
          remarks: row["Remarks"],
          entryDate: parseDate(row["Entry Date"]),
          alignmentDate: parseDate(row["Alignment Date"]),
          origin: "IMPORT" as const,
          originReference: sheetName,
        },
      });
      stats.imported++;
    } catch (error) {
      console.error("Error importing pipeline:", error);
      stats.errors++;
    }
  }

  return stats;
}

async function importShortages(
  rows: any[],
  sheetName: string
): Promise<ImportStats> {
  const stats: ImportStats = {
    sheet: sheetName,
    total: rows.length,
    imported: 0,
    updated: 0,
    errors: 0,
  };

  for (const row of rows) {
    try {
      // Try to find old driver
      let oldDriverId = null;
      const oldDriverContact = cleanMobile(row["Old Driver Contact"]);
      if (oldDriverContact && oldDriverContact.length === 10) {
        const driver = await prisma.driver.findUnique({
          where: { mobile: oldDriverContact },
        });
        oldDriverId = driver?.id;
      }

      // Try to find new driver
      let newDriverId = null;
      const newDriverContact = cleanMobile(row["New Driver Contact"]);
      if (newDriverContact && newDriverContact.length === 10) {
        const driver = await prisma.driver.findUnique({
          where: { mobile: newDriverContact },
        });
        newDriverId = driver?.id;
      }

      await prisma.driverShortage.create({
        data: {
          busNo: row["Bus No"],
          regNumber: row["Reg Number"] || row["Registration"],
          business: row["Business"],
          type: row["Type"],
          status: mapShortageStatus(row["Status"]),
          assignedTo: row["Assigned To"],
          oldDriverId,
          oldDriverName: row["Old Driver Name"] || row["Old Driver"],
          oldDriverContact,
          oldDriverRemarks: row["Old Driver Remarks"],
          newDriverId,
          newDriverName: row["New Driver Name"] || row["New Driver"],
          newDriverContact,
          hub: row["Hub"],
          priority: row["Priority"],
          baseLocation: row["Base Location"],
          currentRoute: row["Current Route"] || row["Route"],
          startDate: parseDate(row["Start Date"]),
          endDate: parseDate(row["End Date"]),
          reasonForLeaving: row["Reason for Leaving"] || row["Reason"],
          operator: row["Operator"],
          verificationStatus: mapVerificationStatus(row["Verification Status"]),
          closingDate: parseDate(row["Closing Date"]),
          origin: "IMPORT" as const,
          originReference: sheetName,
        },
      });
      stats.imported++;
    } catch (error) {
      console.error("Error importing shortage:", error);
      stats.errors++;
    }
  }

  return stats;
}

function mapDriverStatus(status: string | undefined): "ACTIVE" | "INACTIVE" | "BLACKLISTED" {
  if (!status) return "INACTIVE";
  const s = status.toLowerCase();
  if (s.includes("active") && !s.includes("inactive")) return "ACTIVE";
  if (s.includes("blacklist")) return "BLACKLISTED";
  return "INACTIVE";
}

function mapLeadStatus(status: string | undefined): "INTERESTED" | "NOT_INTERESTED" | "UNREACHABLE" | "SENT_TO_PIPELINE" | "CONVERTED_TO_DRIVER" {
  if (!status) return "INTERESTED";
  const s = status.toLowerCase();
  if (s.includes("not interested")) return "NOT_INTERESTED";
  if (s.includes("unreachable") || s.includes("rnr")) return "UNREACHABLE";
  if (s.includes("pipeline")) return "SENT_TO_PIPELINE";
  if (s.includes("converted")) return "CONVERTED_TO_DRIVER";
  return "INTERESTED";
}

function mapAlignmentStatus(status: string | undefined): "OPEN" | "ALIGNED" | "CLOSED" {
  if (!status) return "OPEN";
  const s = status.toLowerCase();
  if (s.includes("aligned")) return "ALIGNED";
  if (s.includes("closed")) return "CLOSED";
  return "OPEN";
}

function mapOnboardingStatus(status: string | undefined): "PENDING" | "READY" | "ONBOARDED" | "DROPPED" {
  if (!status) return "PENDING";
  const s = status.toLowerCase();
  if (s.includes("onboarded")) return "ONBOARDED";
  if (s.includes("ready")) return "READY";
  if (s.includes("dropped") || s.includes("rejected")) return "DROPPED";
  return "PENDING";
}

function mapShortageStatus(status: string | undefined): "OPEN" | "IN_PROGRESS" | "CLOSED" {
  if (!status) return "OPEN";
  const s = status.toLowerCase();
  if (s.includes("closed")) return "CLOSED";
  if (s.includes("progress")) return "IN_PROGRESS";
  return "OPEN";
}

function mapVerificationStatus(status: string | undefined): "PENDING" | "SOURCED_BY_CITYFLO" | "SOURCED_BY_OPERATOR" | "OLD_ONBOARDED_DRIVER" | "REPLACEMENT_PROVIDED" {
  if (!status) return "PENDING";
  const s = status.toLowerCase();
  if (s.includes("cityflo")) return "SOURCED_BY_CITYFLO";
  if (s.includes("operator")) return "SOURCED_BY_OPERATOR";
  if (s.includes("old") && s.includes("driver")) return "OLD_ONBOARDED_DRIVER";
  if (s.includes("replacement")) return "REPLACEMENT_PROVIDED";
  return "PENDING";
}

async function main() {
  const filePath = process.argv[2];

  if (!filePath) {
    console.error("Usage: npm run import:excel -- <path-to-excel-file>");
    process.exit(1);
  }

  console.log(`\nImporting data from: ${filePath}\n`);

  const workbook = XLSX.readFile(path.resolve(filePath));
  const allStats: ImportStats[] = [];

  for (const sheetName of workbook.SheetNames) {
    console.log(`Processing sheet: ${sheetName}`);

    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(sheet);

    if (rows.length === 0) {
      console.log(`  Skipping empty sheet`);
      continue;
    }

    let stats: ImportStats;

    // Determine import type based on sheet name
    const lowerName = sheetName.toLowerCase();
    if (
      lowerName.includes("driver_detail") ||
      lowerName.includes("active_driver") ||
      lowerName.includes("core_driver") ||
      lowerName.includes("active drivers")
    ) {
      stats = await importDrivers(rows, sheetName);
    } else if (lowerName.includes("sourcing") || lowerName.includes("lead")) {
      stats = await importLeads(rows, sheetName);
    } else if (lowerName.includes("pipeline")) {
      stats = await importPipeline(rows, sheetName);
    } else if (lowerName.includes("shortage")) {
      stats = await importShortages(rows, sheetName);
    } else {
      console.log(`  Unknown sheet type, skipping`);
      continue;
    }

    allStats.push(stats);
    console.log(
      `  Imported: ${stats.imported}, Updated: ${stats.updated}, Errors: ${stats.errors}`
    );
  }

  console.log("\n=== Import Summary ===\n");
  console.log("Sheet".padEnd(30) + "Total".padEnd(10) + "Imported".padEnd(10) + "Updated".padEnd(10) + "Errors");
  console.log("-".repeat(70));
  for (const stats of allStats) {
    console.log(
      stats.sheet.padEnd(30) +
        String(stats.total).padEnd(10) +
        String(stats.imported).padEnd(10) +
        String(stats.updated).padEnd(10) +
        String(stats.errors)
    );
  }

  await prisma.$disconnect();
}

main().catch((error) => {
  console.error("Import failed:", error);
  prisma.$disconnect();
  process.exit(1);
});
