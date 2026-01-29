import { prisma } from "./prisma";
import type {
  DriverLead,
  DriverPipeline,
  DriverShortage,
  Driver,
} from "@prisma/client";

/**
 * Rule 1: Lead → Pipeline
 * When: lead.status = INTERESTED AND no driver with same mobile exists
 * Action: Create inactive driver + pipeline record
 */
export async function onLeadInterested(lead: DriverLead) {
  // Check if driver with this mobile already exists
  const existingDriver = await prisma.driver.findUnique({
    where: { mobile: lead.mobile },
  });

  if (!existingDriver) {
    // Create new inactive driver
    const driver = await prisma.driver.create({
      data: {
        name: lead.name,
        mobile: lead.mobile,
        status: "INACTIVE",
        team: lead.team,
        origin: "SYSTEM",
        originReference: "lead-conversion",
      },
    });

    // Create pipeline entry linked to the driver
    await prisma.driverPipeline.create({
      data: {
        driverId: driver.id,
        name: lead.name,
        mobile: lead.mobile,
        team: lead.team,
        source: lead.source,
        location: lead.location,
        entryDate: new Date(),
        origin: "SYSTEM",
        originReference: `lead-${lead.id}`,
      },
    });
  } else {
    // Driver exists, check if pipeline entry exists
    const existingPipeline = await prisma.driverPipeline.findUnique({
      where: { driverId: existingDriver.id },
    });

    if (!existingPipeline) {
      // Create pipeline entry for existing driver
      await prisma.driverPipeline.create({
        data: {
          driverId: existingDriver.id,
          name: lead.name,
          mobile: lead.mobile,
          team: lead.team,
          source: lead.source,
          location: lead.location,
          entryDate: new Date(),
          origin: "SYSTEM",
          originReference: `lead-${lead.id}`,
        },
      });
    }
  }

  // Update lead status
  await prisma.driverLead.update({
    where: { id: lead.id },
    data: { status: "SENT_TO_PIPELINE" },
  });

  console.log(`Lead ${lead.id} (${lead.name}) sent to pipeline`);
}

/**
 * Rule 2: Pipeline → Active Driver
 * When: pipeline.onboardingStatus = ONBOARDED
 * Action: Set driver.status = ACTIVE
 */
export async function onPipelineOnboarded(
  pipeline: DriverPipeline & { driver?: Driver | null }
) {
  if (pipeline.driverId) {
    await prisma.driver.update({
      where: { id: pipeline.driverId },
      data: {
        status: "ACTIVE",
        onboardingDate: new Date(),
      },
    });

    console.log(`Driver ${pipeline.driverId} activated via pipeline onboarding`);
  }
}

/**
 * Rule 3: Shortage → Debit Evaluation
 * When: shortage.status = CLOSED AND verificationStatus = SOURCED_BY_CITYFLO
 * Action: Evaluate debit and create log
 */
export async function onShortageClosed(
  shortage: DriverShortage & {
    oldDriver?: Driver | null;
    newDriver?: Driver | null;
  }
) {
  // Only evaluate debit if sourced by Cityflo
  if (shortage.verificationStatus !== "SOURCED_BY_CITYFLO") {
    console.log(
      `Shortage ${shortage.id} closed but verification status is ${shortage.verificationStatus}, skipping debit evaluation`
    );
    return;
  }

  // Check if there's a new driver assigned
  if (!shortage.newDriverId && !shortage.newDriverName) {
    console.log(
      `Shortage ${shortage.id} closed but no new driver assigned, skipping debit evaluation`
    );
    return;
  }

  // Check for recent debit on same reg number (within 39 days)
  const thirtyNineDaysAgo = new Date(Date.now() - 39 * 24 * 60 * 60 * 1000);

  const recentDebit = await prisma.operatorDebitLog.findFirst({
    where: {
      regNumber: shortage.regNumber,
      debitDecision: "DEBIT_APPLICABLE",
      debitDate: {
        gte: thirtyNineDaysAgo,
      },
    },
    orderBy: {
      debitDate: "desc",
    },
  });

  let debitDecision: "DEBIT_APPLICABLE" | "DEBIT_ALREADY_DONE" = recentDebit
    ? "DEBIT_ALREADY_DONE"
    : "DEBIT_APPLICABLE";

  let debitReason = recentDebit
    ? `Debit already applied on ${recentDebit.debitDate?.toISOString().split("T")[0]} (within 39 days)`
    : "New debit applicable - no recent debit found for this vehicle";

  // Create debit log entry
  await prisma.operatorDebitLog.create({
    data: {
      shortageId: shortage.id,
      logDate: new Date(),
      busNo: shortage.busNo,
      regNumber: shortage.regNumber,
      business: shortage.business,
      operator: shortage.operator,
      currentRoute: shortage.currentRoute,
      oldDriverName: shortage.oldDriver?.name || shortage.oldDriverName,
      oldDriverContact: shortage.oldDriver?.mobile || shortage.oldDriverContact,
      newDriverName: shortage.newDriver?.name || shortage.newDriverName,
      newDriverContact: shortage.newDriver?.mobile || shortage.newDriverContact,
      debitDecision,
      debitReason,
      debitDate: debitDecision === "DEBIT_APPLICABLE" ? new Date() : null,
    },
  });

  // Update shortage with debit status
  await prisma.driverShortage.update({
    where: { id: shortage.id },
    data: { debitStatus: debitDecision },
  });

  console.log(
    `Shortage ${shortage.id} debit evaluation: ${debitDecision} - ${debitReason}`
  );
}

/**
 * Utility: Check if a lead can be sent to pipeline
 */
export async function canSendToPipeline(leadId: string): Promise<{
  canSend: boolean;
  reason?: string;
}> {
  const lead = await prisma.driverLead.findUnique({
    where: { id: leadId },
  });

  if (!lead) {
    return { canSend: false, reason: "Lead not found" };
  }

  if (lead.status !== "INTERESTED") {
    return {
      canSend: false,
      reason: `Lead status is ${lead.status}, must be INTERESTED`,
    };
  }

  return { canSend: true };
}

/**
 * Utility: Get driver onboarding status summary
 */
export async function getOnboardingStatusSummary(driverId: string) {
  const driver = await prisma.driver.findUnique({
    where: { id: driverId },
    include: {
      pipeline: true,
    },
  });

  if (!driver) {
    return null;
  }

  return {
    driverId: driver.id,
    name: driver.name,
    status: driver.status,
    hasPipeline: !!driver.pipeline,
    pipelineStatus: driver.pipeline?.onboardingStatus || null,
    alignmentStatus: driver.pipeline?.alignmentStatus || null,
    onboardingDate: driver.onboardingDate,
  };
}
