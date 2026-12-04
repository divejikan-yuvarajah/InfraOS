import { createHash } from "node:crypto";

import mongoose from "mongoose";
import { categoryDef } from "@infraos/shared-types";

import { Asset } from "../../../modules/assets/models/asset.model.js";
import { aiEligibleFor, legacyTypeFor } from "../../../modules/documents/document-categories.js";
import { backfillDocuments } from "../../../modules/documents/document.backfill.js";
import { Document } from "../../../modules/documents/models/document.model.js";
import { DocumentVersion } from "../../../modules/documents/models/document-version.model.js";
import { ProjectPayment } from "../../../modules/finance/models/project-payment.model.js";
import { getDocumentStorage } from "../../../modules/inspections/evidence-storage.js";
import { Inspection } from "../../../modules/inspections/models/inspection.model.js";
import { Project } from "../../../modules/projects/models/project.model.js";
import { d } from "../helpers/dates.js";
import { makeDocx } from "../helpers/office-files.js";
import { AI_DEMO_BODIES, makePdfLines } from "./demo-ai-corpus.js";
import { ctxId, type DemoContext } from "./context.js";
import { SECTOR_CODES } from "./seed-sectors.js";
import { SHOWCASE_CODES } from "./seed-showcase.js";

type Id = mongoose.Types.ObjectId;
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

/** A tiny but structurally valid one-page PDF (real xref offsets) with a visible line of text. */
export function makePdf(line: string): Buffer {
  const safe = line.replace(/[()\\]/g, "");
  const stream = `BT /F1 14 Tf 40 700 Td (${safe}) Tj ET`;
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objs.forEach((o, i) => { offsets.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}

type Spec = {
  no: number; project?: "INF-ROAD-001" | "INF-BRIDGE-001" | "INF-WATER-001" | (typeof SHOWCASE_CODES)[number] | (typeof SECTOR_CODES)[number]; agency?: string; category: string; title: string; kind: "pdf" | "docx" | "txt" | "png"; versions?: number;
  status?: "DRAFT" | "ACTIVE" | "ARCHIVED"; sensitive?: boolean; visibility?: "INTERNAL" | "PROJECT_TEAM" | "PUBLIC"; link?: "contractor" | "payment" | "inspection" | "asset"; tags?: string[]; reference?: string; expiresInDays?: number; description?: string; lines?: string[];
};

const SPECS: Spec[] = [
  { no: 1, project: "INF-ROAD-001", category: "PROJECT_PLAN", title: "Road Upgrade Project Plan (Synthetic)", kind: "pdf", versions: 3, visibility: "PROJECT_TEAM", tags: ["plan", "road"], reference: "PLAN-RDA-001", description: "Three revisions of the project plan (Synthetic)." },
  { no: 2, project: "INF-ROAD-001", category: "ENGINEERING_DRAWING", title: "Road Cross-Section Drawing (Synthetic)", kind: "png", visibility: "PROJECT_TEAM", tags: ["drawing"] },
  { no: 3, project: "INF-ROAD-001", category: "CONTRACT", title: "Civil Works Contract (Synthetic)", kind: "pdf", sensitive: true, link: "contractor", tags: ["contract"], reference: "CNT-2026-ALPHA", description: "Restricted: contract terms (Synthetic)." },
  { no: 4, project: "INF-ROAD-001", category: "BOQ", title: "Bill of Quantities Summary (Synthetic)", kind: "txt", link: "contractor", tags: ["boq"] },
  { no: 5, project: "INF-ROAD-001", category: "PAYMENT_EVIDENCE", title: "Interim Payment Voucher (Synthetic)", kind: "pdf", link: "payment", tags: ["payment"] },
  { no: 6, project: "INF-ROAD-001", category: "INSPECTION_REPORT", title: "Site Inspection Report (Synthetic)", kind: "pdf", link: "inspection", visibility: "PROJECT_TEAM", tags: ["inspection"] },
  { no: 7, project: "INF-ROAD-001", category: "PROGRESS_REPORT", title: "Quarterly Progress Report - Draft (Synthetic)", kind: "pdf", status: "DRAFT", tags: ["progress"] },
  { no: 8, project: "INF-BRIDGE-001", category: "ENGINEERING_DRAWING", title: "Bridge Structural Notes (Synthetic)", kind: "pdf", visibility: "PROJECT_TEAM", tags: ["bridge", "design"] },
  { no: 9, project: "INF-BRIDGE-001", category: "ASSET_HANDOVER_RECORD", title: "Bridge Handover Record (Synthetic)", kind: "pdf", link: "asset", tags: ["handover"] },
  { no: 10, project: "INF-BRIDGE-001", category: "MAINTENANCE_DOCUMENT", title: "Bearing Maintenance Log - Superseded (Synthetic)", kind: "txt", status: "ARCHIVED", tags: ["maintenance"] },
  { no: 11, project: "INF-WATER-001", category: "APPROVAL_DOCUMENT", title: "Environmental Approval Letter (Synthetic)", kind: "pdf", expiresInDays: 20, tags: ["approval"], reference: "ENV-APP-77" },
  { no: 12, project: "INF-WATER-001", category: "TENDER", title: "Pipe Supply Tender Notice (Synthetic)", kind: "txt", tags: ["tender"] },
  { no: 13, agency: "DEMO_RDA", category: "GOVERNMENT_CORRESPONDENCE", title: "Ministry Circular on Road Safety (Synthetic)", kind: "txt", visibility: "PROJECT_TEAM", tags: ["circular"] },
  { no: 14, project: "INF-SHOW-001", category: "PROJECT_PLAN", title: "Kandy Ring Road Delivery Plan (Synthetic)", kind: "pdf", versions: 2, visibility: "PROJECT_TEAM", tags: ["plan", "road", "kandy"], reference: "PLAN-KDY-001" },
  { no: 15, project: "INF-SHOW-001", category: "CONTRACT", title: "Ring Road Works Contract (Synthetic)", kind: "pdf", sensitive: true, link: "contractor", tags: ["contract"], reference: "SHOW-CT-001" },
  { no: 16, project: "INF-SHOW-001", category: "ENGINEERING_DRAWING", title: "Ring Road Typical Cross-Section (Synthetic)", kind: "png", visibility: "PROJECT_TEAM", tags: ["drawing", "kandy"] },
  { no: 17, project: "INF-SHOW-001", category: "PROGRESS_REPORT", title: "October Progress Report - Draft (Synthetic)", kind: "pdf", status: "DRAFT", tags: ["progress"] },
  { no: 18, project: "INF-SHOW-002", category: "BOQ", title: "Coastal Pipeline Bill of Quantities (Synthetic)", kind: "txt", link: "contractor", tags: ["boq", "water"] },
  { no: 19, project: "INF-SHOW-002", category: "INSPECTION_REPORT", title: "Pipe-Laying Inspection Notes (Synthetic)", kind: "pdf", link: "inspection", visibility: "PROJECT_TEAM", tags: ["inspection"] },
  { no: 20, project: "INF-SHOW-003", category: "APPROVAL_DOCUMENT", title: "Grid Connection Permit (Synthetic)", kind: "pdf", expiresInDays: 12, tags: ["permit", "expiring"], reference: "PERMIT-JFN-12" },
  { no: 21, project: "INF-SHOW-003", category: "PAYMENT_EVIDENCE", title: "Transformer Advance Voucher (Synthetic)", kind: "pdf", link: "payment", tags: ["payment"] },
  { no: 22, project: "INF-SHOW-004", category: "COMPLETION_REPORT", title: "Matara Bridge Completion Report (Synthetic)", kind: "pdf", visibility: "PROJECT_TEAM", tags: ["completion", "bridge"] },
  { no: 23, project: "INF-SHOW-004", category: "MAINTENANCE_DOCUMENT", title: "Bridge Maintenance Plan, Year 1 (Synthetic)", kind: "txt", tags: ["maintenance"] },
  { no: 24, project: "INF-SHOW-005", category: "GOVERNMENT_CORRESPONDENCE", title: "Land Dispute Notice to the Divisional Secretary (Synthetic)", kind: "txt", tags: ["land", "hold"] },
  { no: 25, project: "INF-SHOW-006", category: "TENDER", title: "Community Hall Tender Notice (Synthetic)", kind: "txt", tags: ["tender"] },
  { no: 26, project: "INF-SHOW-006", category: "PROJECT_PROPOSAL", title: "Community Health Hall Proposal (Synthetic)", kind: "pdf", visibility: "PROJECT_TEAM", tags: ["proposal"] },
  { no: 27, project: "INF-ROAD-001", category: "CONTRACT", title: "Bridge Rehabilitation Works Contract (Synthetic)", kind: "pdf", tags: ["contract", "ai-demo"], reference: "CNT-RAG-001" },
  { no: 28, project: "INF-ROAD-001", category: "INSPECTION_REPORT", title: "Culvert Inspection Report (Synthetic)", kind: "txt", visibility: "PROJECT_TEAM", tags: ["inspection", "ai-demo"] },
  { no: 29, project: "INF-ROAD-001", category: "PROGRESS_REPORT", title: "Monthly Progress Report - October (Synthetic)", kind: "txt", tags: ["progress", "ai-demo"] },
  { no: 30, project: "INF-ROAD-001", category: "GOVERNMENT_CORRESPONDENCE", title: "Public Notice in English, Sinhala and Tamil (Synthetic)", kind: "txt", visibility: "PROJECT_TEAM", tags: ["notice", "ai-demo"] },
  { no: 31, project: "INF-ROAD-001", category: "OTHER", title: "Meeting Minutes with Embedded Instruction (Synthetic)", kind: "txt", tags: ["minutes", "ai-demo", "injection-test"] },
  { no: 32, project: "INF-SEC_TRANS-001", category: "PROJECT_PLAN", title: "Colombo-Kandy BRT Feasibility & Delivery Plan (Synthetic)", kind: "docx", versions: 2, visibility: "PROJECT_TEAM", tags: ["feasibility", "transport", "brt"], reference: "FEAS-BRT-001", description: "Multimodal busway feasibility study and corridor staging (Synthetic).", lines: [
    "1. Executive Summary: Priority bus rapid transit corridor linking Kadawatha to Kandy.",
    "2. Estimated Capital Outlay: LKR 1,250,000,000 (Synthetic).",
    "3. Corridor Staging: Phase 1 geometric survey completed; Phase 2 busway sub-base underway.",
    "4. Inter-Agency Coordination: Utility duct relocation scheduled ahead of kerb works.",
  ] },
  { no: 33, project: "INF-SEC_TRANS-001", category: "BUDGET_DOCUMENT", title: "BRT Corridor Annual Budget Allocation Report (Synthetic)", kind: "pdf", tags: ["budget", "transport"], reference: "BUD-BRT-2026", description: "Approved LKR allocation breakdown across civil, utility relocation, and signalization (Synthetic).", lines: [
    "INFRAOS SYNTHETIC BUDGET REPORT - INF-SEC_TRANS-001",
    "Approved Total Budget: LKR 1,250,000,000.00",
    "Civil Works & Sub-base: LKR 780,000,000.00",
    "Utility Relocation: LKR 220,000,000.00",
    "Intelligent Transit Shelters & Signals: LKR 250,000,000.00",
  ] },
  { no: 34, project: "INF-SEC_WATER-001", category: "APPROVAL_DOCUMENT", title: "Anuradhapura WTP Environmental Impact Assessment (Synthetic)", kind: "pdf", expiresInDays: 180, tags: ["environmental", "water"], reference: "EIA-NCP-2026", description: "Environmental clearance and raw-water abstraction conditions (Synthetic).", lines: [
    "ENVIRONMENTAL CLEARANCE SUMMARY (SYNTHETIC)",
    "Project: Anuradhapura North Rural Water Treatment Plant (INF-SEC_WATER-001)",
    "Condition 1: Backwash sludge drying beds shall be lined to prevent groundwater seepage.",
    "Condition 2: Minimum ecological flow maintained downstream of intake weir.",
  ] },
  { no: 35, project: "INF-SEC_RENEW-001", category: "PROJECT_PROPOSAL", title: "Mannar Wind-Solar Hybrid Technical Specification (Synthetic)", kind: "docx", visibility: "PROJECT_TEAM", tags: ["renewable", "solar", "wind", "spec"], reference: "SPEC-MNR-30MW", description: "Engineering specifications for 30 MW hybrid generation and BESS substation (Synthetic).", lines: [
    "1. Scope: 30 MW wind-solar hybrid plant with 12 MWh Lithium-Iron-Phosphate BESS.",
    "2. Grid Interface: 33 kV step-up transformer with automated frequency droop control.",
    "3. Wind Load Rating: Coastal cyclone design standard 52 m/s (Synthetic).",
  ] },
  { no: 36, project: "INF-SEC_TELECOM-001", category: "GOVERNMENT_CORRESPONDENCE", title: "Galle A2 Trenching & Utility Coordination Agreement (Synthetic)", kind: "docx", visibility: "PROJECT_TEAM", tags: ["coordination", "telecom", "water"], reference: "COORD-GAL-2026", description: "Inter-agency trenching sequence agreement between Telecom and Water boards (Synthetic).", lines: [
    "INTER-AGENCY CORRIDOR COORDINATION AGREEMENT (SYNTHETIC)",
    "Parties: Public Telecom Coordination Agency (Demo) & Demo National Water Board.",
    "Corridor: Matara Road A2, Unawatuna (Galle District).",
    "Clause 1: Water valve chamber replacement completes by 30 January 2027.",
    "Clause 2: Fiber HDPE duct trenching commences 1 February 2027 to prevent double-digging.",
  ] },
  { no: 37, project: "INF-SEC_HEALTH-001", category: "INSPECTION_REPORT", title: "Ratnapura Emergency Wing Safety Inspection Report (Synthetic)", kind: "pdf", link: "inspection", visibility: "PROJECT_TEAM", tags: ["health", "safety", "inspection"], reference: "INSP-RTN-2026", lines: [
    "SITE SAFETY & STRUCTURAL INSPECTION REPORT (SYNTHETIC)",
    "Project: Ratnapura Teaching Hospital Emergency Wing (INF-SEC_HEALTH-001)",
    "Findings: Concrete cube strength verified at 35 MPa; medical gas copper brazing passed pressure test.",
    "Action: Install additional perimeter guardrail on Level 4 stairwells prior to MEP fit-out.",
  ] },
  { no: 38, project: "INF-SEC_EDU-001", category: "PROJECT_PROPOSAL", title: "Badulla Technical College Campus Proposal (Synthetic)", kind: "docx", visibility: "PROJECT_TEAM", tags: ["education", "proposal", "uva"], reference: "PROP-BDL-2026", lines: [
    "PROJECT PROPOSAL - BADULLA SMART TECHNICAL COLLEGE (SYNTHETIC)",
    "Estimated Cost: LKR 480,000,000.00 across 12 months.",
    "Facilities: Mechatronics workshop, civil materials lab, and 150 kWp rooftop solar array.",
  ] },
  { no: 39, project: "INF-SEC_IRRIG-001", category: "PROGRESS_REPORT", title: "Polonnaruwa Canal Rehabilitation Progress Report (Synthetic)", kind: "docx", visibility: "PROJECT_TEAM", tags: ["irrigation", "agriculture", "progress"], reference: "PROG-PLN-2026", lines: [
    "MONTHLY PROGRESS REPORT - POLONNARUWA TANK CASCADE (SYNTHETIC)",
    "Physical Progress: 32% verified vs 44% contractor reported.",
    "Variance Cause: Northeast monsoon inflow delayed radial sluice gate concrete curing by 4 weeks.",
  ] },
  { no: 40, project: "INF-SEC_HOUSE-001", category: "CONTRACT", title: "Kurunegala Housing Cluster Civil Works Contract (Synthetic)", kind: "pdf", sensitive: true, link: "contractor", tags: ["housing", "contract"], reference: "SEC-CT-HOUSE-01", lines: [
    "CIVIL WORKS CONTRACT - KURUNEGALA URBAN HOUSING (SYNTHETIC)",
    "Contract Value: LKR 818,800,000.00 | Retention: 5% | Defects Liability: 365 days.",
  ] },
  { no: 41, project: "INF-SEC_WASTE-001", category: "APPROVAL_DOCUMENT", title: "Trincomalee Waste Facility Environmental Scoping (Synthetic)", kind: "docx", tags: ["waste", "environmental", "eastern"], reference: "ENV-TRC-2026", lines: [
    "ENVIRONMENTAL SCOPING & LEACHATE CONTAINMENT BRIEF (SYNTHETIC)",
    "Project: Trincomalee Integrated Solid Waste & Composting Facility (INF-SEC_WASTE-001)",
    "Requirement: 2.0 mm HDPE geomembrane liner with perimeter groundwater monitoring piezometers.",
  ] },
  { no: 42, project: "INF-SEC_BRIDGE-001", category: "COMPLETION_REPORT", title: "Batticaloa Lagoon Causeway Completion Report (Synthetic)", kind: "pdf", visibility: "PROJECT_TEAM", tags: ["bridge", "completion", "eastern"], reference: "COMP-BTC-2025", lines: [
    "COMPLETION & HANDOVER REPORT (SYNTHETIC)",
    "Project: Batticaloa Lagoon Causeway & Flood Gate Upgrade (INF-SEC_BRIDGE-001)",
    "Final Cost: LKR 1,120,000,000.00 | Commissioned: 8 December 2025.",
    "Load Test Result: Deflection within BS 5400 serviceability limits.",
  ] },
  { no: 43, project: "INF-SEC_BRIDGE-001", category: "ASSET_HANDOVER_RECORD", title: "Batticaloa Causeway Asset Passport & O&M Manual (Synthetic)", kind: "docx", link: "asset", visibility: "PROJECT_TEAM", tags: ["asset", "handover", "maintenance"], reference: "ASSET-BTC-001", lines: [
    "INFRASTRUCTURE ASSET HANDOVER & O&M MANUAL (SYNTHETIC)",
    "Asset: Batticaloa Lagoon Causeway Asset (Synthetic)",
    "Preventive Schedule: Annual tidal flood-gate seal and bearing lubrication.",
  ] },
];

function bytesFor(s: Spec, v: number): { bytes: Buffer; mime: string; ext: string } {
  const docNo = `DOC-2026-${String(900000 + s.no)}`;
  const real = AI_DEMO_BODIES[s.no];
  if (real) return real.kind === "pdf" ? { bytes: makePdfLines(real.text.split(String.fromCharCode(10))), mime: "application/pdf", ext: "pdf" } : { bytes: Buffer.from(real.text, "utf8"), mime: "text/plain", ext: "txt" };
  if (s.kind === "png") return { bytes: Buffer.concat([PNG, Buffer.from(`synthetic-${s.no}-${v}`)]), mime: "image/png", ext: "png" };
  if (s.kind === "txt") return { bytes: Buffer.from(`${s.title}\nDocument: ${docNo} | Version: ${v}\n${s.description ?? "Synthetic demonstration document for DocTrace. Not official government data."}\n`, "utf8"), mime: "text/plain", ext: "txt" };
  const bodyLines = [
    s.title,
    `Document No: ${docNo} | Version: ${v} | Category: ${s.category}`,
    ...(s.project ? [`Project Code: ${s.project}`] : []),
    ...(s.reference ? [`Reference: ${s.reference}`] : []),
    ...(s.lines ?? [s.description ?? "Synthetic infrastructure demonstration record for DocTrace preview and extraction."]),
    "Notice: Synthetic demonstration content only. Not an official government record.",
  ];
  if (s.kind === "docx") {
    return {
      bytes: makeDocx(s.title, bodyLines.slice(1)),
      mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ext: "docx",
    };
  }
  return { bytes: makePdfLines(bodyLines), mime: "application/pdf", ext: "pdf" };
}

/**
 * Synthetic DocTrace documents with tiny REAL files stored through the real provider, so preview and download work in the demo.
 * Numbers live in the reserved DOC-2026-9000nn range (idempotent, never consume the real counter). Legacy metadata-only rows and evidence rows are
 * brought to the Batch 08 shape by the same backfill the operators run. Reset removes the blobs (see reset-demo).
 */
export async function seedDemoDocuments(context: DemoContext): Promise<{ documents: number; versions: number; legacyBackfilled: number }> {
  const legacy = await backfillDocuments(true);
  const storage = getDocumentStorage();
  if (!storage) return { documents: 0, versions: 0, legacyBackfilled: legacy.updated };
  const officer = ctxId(context.users as unknown as Map<string, Id>, "AGENCY_OFFICER");
  const pm = ctxId(context.users as unknown as Map<string, Id>, "PROJECT_MANAGER");
  const alpha = context.contractors.get("SYNTH/ALPHA-001");
  let versions = 0;
  let documents = 0;
  for (const s of SPECS) {
    const projectId = s.project ? context.projects.get(s.project as never) : undefined;
    const project = projectId ? await Project.findById(projectId).select("agencyId").lean() : null;
    const agencyId = (project?.agencyId as Id | undefined) ?? (s.agency ? context.agencies.get(s.agency) : undefined);
    if (!agencyId) continue;
    const links: Record<string, Id> = {};
    if (s.link === "contractor" && alpha) links.contractorId = alpha;
    if (s.link === "payment" && projectId) { const p = await ProjectPayment.findOne({ projectId }).select("_id").lean(); if (p) links.paymentId = p._id as Id; }
    if (s.link === "inspection" && projectId) { const i = await Inspection.findOne({ projectId, status: { $ne: "CANCELLED" } }).select("_id").lean(); if (i) links.inspectionId = i._id as Id; }
    if (s.link === "asset") { const a = await Asset.findOne(projectId ? { sourceProjectId: projectId } : { name: "Demo Riverside Bridge Asset" }).select("_id").lean(); if (a) links.assetId = a._id as Id; }
    const docNo = `DOC-2026-${String(900000 + s.no)}`;
    const existing = await Document.findOne({ docNo }).select("_id").lean();
    const docId = (existing?._id as Id | undefined) ?? new mongoose.Types.ObjectId();
    const total = s.versions ?? 1;
    const verDocs: { _id: Id; no: number }[] = [];
    for (let v = 1; v <= total; v += 1) {
      const f = bytesFor(s, v);
      const ref = `doc/${docId}/v${v}/seed-${s.no}-v${v}`;
      await storage.put(ref, f.bytes, f.mime);
      const hash = createHash("sha256").update(f.bytes).digest("hex");
      const ver = await DocumentVersion.findOneAndUpdate({ documentId: docId, versionNo: v }, { $set: { storageRef: ref, fileName: `${s.title.replace(/[^A-Za-z0-9]+/g, "-").slice(0, 60)}.${f.ext}`, mimeType: f.mime, sizeBytes: f.bytes.length, contentHash: hash, uploadedBy: officer, ...(v > 1 ? { changeNote: `Revision ${v} with updated figures (Synthetic)` } : {}), activeContent: false, status: v === total ? "CURRENT" : "SUPERSEDED" } }, { upsert: true, new: true, setDefaultsOnInsert: true });
      verDocs.push({ _id: ver._id as Id, no: v });
      versions += 1;
    }
    const cur = bytesFor(s, total);
    const cat = categoryDef(s.category)!;
    const sensitive = Boolean(s.sensitive);
    const curVer = verDocs[verDocs.length - 1]!;
    const hash = createHash("sha256").update(cur.bytes).digest("hex");
    const status = s.status ?? "ACTIVE";
    await Document.findOneAndUpdate({ _id: docId }, { $set: {
      docNo, ...(projectId ? { projectId } : {}), agencyId, documentType: legacyTypeFor(s.category), category: s.category, title: s.title, ...(s.description ? { description: s.description } : {}),
      fileName: `${s.title.replace(/[^A-Za-z0-9]+/g, "-").slice(0, 60)}.${cur.ext}`, mimeType: cur.mime, sizeBytes: cur.bytes.length, contentHash: hash, uploadedBy: officer, ownerId: s.no % 2 ? officer : pm, uploadedByAgencyId: agencyId,
      currentVersionNo: total, currentVersionId: curVer._id, status, visibility: sensitive ? "INTERNAL" : s.visibility ?? cat.defaultVisibility, confidentiality: sensitive ? "SENSITIVE" : "STANDARD",
      aiProcessingAllowed: !sensitive, aiEligibleType: aiEligibleFor(cur.mime), origin: "DOCTRACE", tags: s.tags ?? [], ...(s.reference ? { reference: s.reference } : {}),
      documentDate: d("2026-05-15T04:00:00.000Z"), ...(s.expiresInDays ? { expiresAt: new Date(Date.now() + s.expiresInDays * 86_400_000) } : {}), ...links, extractedTextStatus: "NOT_STARTED", version: 0,
      ...(status === "ARCHIVED" ? { archivedAt: d("2026-08-01T04:00:00.000Z"), archivedBy: officer, archiveReason: "Replaced by the current maintenance schedule (Synthetic)" } : {}),
    } }, { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true });
    documents += 1;
  }
  return { documents, versions, legacyBackfilled: legacy.updated };
}

export const DEMO_DOCUMENT_COUNT = SPECS.length;
