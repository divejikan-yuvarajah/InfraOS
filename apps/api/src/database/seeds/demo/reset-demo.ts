import { purgeAiForDocuments } from "../../../modules/ai/processing/demo.js";
import { AiInteraction } from "../../../modules/ai/rag/interaction.model.js";
import { Asset } from "../../../modules/assets/models/asset.model.js";
import { HazardZone } from "../../../modules/risk/models/hazard-zone.model.js";
import { MaintenanceRecord } from "../../../modules/assets/models/maintenance-record.model.js";
import { Document } from "../../../modules/documents/models/document.model.js";
import { ProgressReport } from "../../../modules/projects/models/progress-report.model.js";
import { SECTOR_CODES } from "./seed-sectors.js";
import { SHOWCASE_CODES } from "./seed-showcase.js";
import { DocumentUpload } from "../../../modules/documents/models/document-upload.model.js";
import { DocumentVersion } from "../../../modules/documents/models/document-version.model.js";
import { ProjectPayment } from "../../../modules/finance/models/project-payment.model.js";
import { User } from "../../../modules/identity/models/user.model.js";
import { AssetConditionAssessment } from "../../../modules/assets/models/asset-condition-assessment.model.js";
import { AssetConversion } from "../../../modules/assets/models/asset-conversion.model.js";
import { MaintenanceEvidence } from "../../../modules/assets/models/maintenance-evidence.model.js";
import mongoose from "mongoose";
import { InspectionEvidence } from "../../../modules/inspections/models/inspection-evidence.model.js";
import { Inspection } from "../../../modules/inspections/models/inspection.model.js";
import { ProgressVerification } from "../../../modules/inspections/models/progress-verification.model.js";
import { CitizenIssue } from "../../../modules/issues/models/citizen-issue.model.js";
import { Milestone } from "../../../modules/projects/models/milestone.model.js";
import { Project } from "../../../modules/projects/models/project.model.js";
import { RiskAssessment } from "../../../modules/risk/models/risk-assessment.model.js";
import { RiskResolution } from "../../../modules/risk/models/risk-resolution.model.js";
import { RiskRun } from "../../../modules/risk/models/risk-run.model.js";
import { ConflictRecord } from "../../../modules/roadsync/models/conflict-record.model.js";
import { Conflict } from "../../../modules/roadsync/models/conflict.model.js";
import { CoordinationRequest } from "../../../modules/roadsync/models/coordination-request.model.js";
import { WorkRequest } from "../../../modules/roadsync/models/work-request.model.js";
import { RegistrationRequest } from "../../../modules/identity/models/registration-request.model.js";
import { SystemAlert } from "../../../modules/notifications/models/system-alert.model.js";
import { Notification } from "../../../modules/notifications/models/notification.model.js";
import { Contractor } from "../../../modules/contractors/models/contractor.model.js";
import { ProjectBudgetRevision } from "../../../modules/finance/models/project-budget-revision.model.js";
import { ProjectExpense } from "../../../modules/finance/models/project-expense.model.js";
import { ContractorAssignment } from "../../../modules/contractors/models/contractor-assignment.model.js";
import { Agency } from "../../../modules/agencies/models/agency.model.js";
import {
  assertDemoSeedEnvironment,
  type SeedEnvSlice,
} from "../helpers/seed-guard.js";
import { isDemoFixtureUserEmail } from "../helpers/fixture-users.js";
import {
  DEMO_CONTRACTOR_REGS,
  DEMO_LAYER_AGENCY_CODES,
  DEMO_LIFECYCLE_PROJECT_CODES,
  DEMO_PROJECT_CODES,
  DEMO_RISK_PROJECT_CODES,
} from "./catalog.js";

/** DocTrace demo rows: seeded documents (reserved DOC-2026-9000nn range) with their versions and GridFS blobs, including the project-less correspondence. */
async function removeDocTraceDemo(demoProjectIds: mongoose.Types.ObjectId[]): Promise<void> {
  const docs = await Document.find({ $or: [{ docNo: /^DOC-2026-9000\d\d$/ }, { projectId: { $in: demoProjectIds }, origin: "DOCTRACE" }] }).select("_id").lean();
  const ids = docs.map((x) => x._id);
  const db = mongoose.connection.db;
  if (db && ids.length) {
    const files = db.collection("documents.files");
    const chunks = db.collection("documents.chunks");
    for (const id of ids) for (const f of await files.find({ filename: { $regex: `^doc/${String(id)}/` } }).toArray()) { await chunks.deleteMany({ files_id: f._id }); await files.deleteOne({ _id: f._id }); }
  }
  if (ids.length) {
    const ai = await purgeAiForDocuments(ids);
    if (ai.vectorsUnconfirmed > 0) console.warn(`WARNING: vectors for ${ai.vectorsUnconfirmed} demo document(s) could not be removed from Qdrant (AI service unreachable). Re-run the reset when it is up, or delete the collection manually.`);
    await DocumentVersion.collection.deleteMany({ documentId: { $in: ids } });
    await DocumentUpload.deleteMany({ documentId: { $in: ids } });
    await Document.deleteMany({ _id: { $in: ids } });
  }
}

export async function resetDemoData(seedEnv: SeedEnvSlice): Promise<void> {
  assertDemoSeedEnvironment(seedEnv);

  const demoUsers = await User.find({
    email: { $regex: /@infraos-demo\.invalid$/i },
  }).select("_id email");
  const demoUserIds = demoUsers.map((u) => u._id);

  for (const user of demoUsers) {
    if (!isDemoFixtureUserEmail(user.email)) {
      throw new Error("Refusing reset: unexpected user email pattern");
    }
  }

  const demoProjects = await Project.find({
    projectCode: {
      $in: [
        ...DEMO_PROJECT_CODES,
        ...DEMO_LIFECYCLE_PROJECT_CODES,
        ...DEMO_RISK_PROJECT_CODES,
        ...SHOWCASE_CODES,
        ...SECTOR_CODES,
        "INF-REV-001",
        "INF-REV-002",
      ],
    },
  }).select("_id");
  const demoProjectIds = demoProjects.map((p) => p._id);

  if (demoUserIds.length > 0) {
    await AiInteraction.deleteMany({ userId: { $in: demoUserIds } });
    await CitizenIssue.deleteMany({ citizenId: { $in: demoUserIds } });
  }

  const demoAssets = await Asset.find({
    sourceProjectId: { $in: demoProjectIds },
  }).select("_id");
  const demoAssetIds = demoAssets.map((a) => a._id);
  if (demoAssetIds.length > 0) {
    // Maintenance photos (GridFS), their rows, the append-only assessment ledger and conversions go before the assets they point at.
    const maint = (await MaintenanceRecord.find({ assetId: { $in: demoAssetIds } }).select("_id").lean()).map((m) => String(m._id));
    const gridDb = mongoose.connection.db;
    if (gridDb && maint.length) {
      const files = gridDb.collection("inspectionEvidence.files");
      const chunks = gridDb.collection("inspectionEvidence.chunks");
      for (const id of maint) for (const f of await files.find({ filename: { $regex: `^mnt/${id}/` } }).toArray()) { await chunks.deleteMany({ files_id: f._id }); await files.deleteOne({ _id: f._id }); }
    }
    await MaintenanceEvidence.deleteMany({ assetId: { $in: demoAssetIds } });
    await AssetConditionAssessment.collection.deleteMany({ assetId: { $in: demoAssetIds } });
    await MaintenanceRecord.deleteMany({ assetId: { $in: demoAssetIds } });
    await Asset.deleteMany({ _id: { $in: demoAssetIds } });
  }

  // Demo hazard zones are identified only by the isDemo flag and the DEMO source kind; imported datasets are never touched.
  await HazardZone.deleteMany({ isDemo: true, "source.kind": "DEMO" });

  // Assignments of demo projects belong to the demo only; audit rows stay (append-only).
  if (demoProjectIds.length > 0) {
    // The budget ledger is append-only through the model, so the reset clears it natively; expenses and payments are ordinary rows.
    await ProjectBudgetRevision.collection.deleteMany({ projectId: { $in: demoProjectIds } });
    await ProgressReport.collection.deleteMany({ projectId: { $in: demoProjectIds } }); // append-only through the model, so cleared natively
    await ProjectExpense.deleteMany({ projectId: { $in: demoProjectIds } });
  }
  if (demoProjectIds.length > 0) await ContractorAssignment.deleteMany({ projectId: { $in: demoProjectIds } });

  if (demoProjectIds.length > 0) {
    await RiskAssessment.deleteMany({ projectId: { $in: demoProjectIds } });
    await RiskResolution.deleteMany({ projectId: { $in: demoProjectIds } });
    await RiskRun.deleteMany({});
    await ConflictRecord.deleteMany({
      $or: [
        { conflictNo: "RSC-2026-900001" },
        { aId: { $in: demoProjectIds } },
        { bId: { $in: demoProjectIds } },
      ],
    });
    // Evidence bytes (GridFS), evidence rows and the append-only verification ledger go before the inspections they point at.
    const inspectionIds = (await Inspection.find({ projectId: { $in: demoProjectIds } }).select("_id").lean()).map((i) => String(i._id));
    const db = mongoose.connection.db;
    if (db && inspectionIds.length) {
      const files = db.collection("inspectionEvidence.files");
      const chunks = db.collection("inspectionEvidence.chunks");
      for (const id of inspectionIds) {
        for (const f of await files.find({ filename: { $regex: `^ins/${id}/` } }).toArray()) {
          await chunks.deleteMany({ files_id: f._id });
          await files.deleteOne({ _id: f._id });
        }
      }
    }
    await InspectionEvidence.deleteMany({ projectId: { $in: demoProjectIds } });
    await ProgressVerification.collection.deleteMany({ projectId: { $in: demoProjectIds } });
    await AssetConversion.deleteMany({ projectId: { $in: demoProjectIds } });
    await Inspection.deleteMany({ projectId: { $in: demoProjectIds } });
    await removeDocTraceDemo(demoProjectIds);
    await Document.deleteMany({ projectId: { $in: demoProjectIds } });
    await ProjectPayment.deleteMany({ projectId: { $in: demoProjectIds } });
    const demoWorkRequestIds = (await WorkRequest.find({ projectId: { $in: demoProjectIds } }).select("_id").lean()).map((w) => w._id);
    if (demoWorkRequestIds.length > 0) {
      const demoConflicts = await Conflict.find({
        $or: [{ workRequestA: { $in: demoWorkRequestIds } }, { workRequestB: { $in: demoWorkRequestIds } }],
      }).select("_id").lean();
      const demoConflictIds = demoConflicts.map((c) => c._id);
      if (demoConflictIds.length > 0) {
        await CoordinationRequest.deleteMany({ conflictId: { $in: demoConflictIds } });
        await Conflict.deleteMany({ _id: { $in: demoConflictIds } });
      }
    }
    await WorkRequest.deleteMany({ projectId: { $in: demoProjectIds } });
    await Milestone.deleteMany({ projectId: { $in: demoProjectIds } });
    await Project.deleteMany({ _id: { $in: demoProjectIds } });
  }

  await RegistrationRequest.deleteMany({ referenceCode: /^REG-DEMO-/ });
  await SystemAlert.deleteMany({ dedupeKey: /^demo:alert:/ });
  await Notification.deleteMany({ dedupeKey: /^demo:notice:/ });

  await Contractor.deleteMany({
    registrationNumber: { $in: [...DEMO_CONTRACTOR_REGS] },
  });

  if (demoUserIds.length > 0) {
    await User.deleteMany({ _id: { $in: demoUserIds } });
  }

  await Agency.deleteMany({
    code: { $in: [...DEMO_LAYER_AGENCY_CODES] },
  });
}
