import type mongoose from "mongoose";

import { Asset } from "../../../modules/assets/models/asset.model.js";
import { AssetConditionAssessment } from "../../../modules/assets/models/asset-condition-assessment.model.js";
import { MaintenanceRecord } from "../../../modules/assets/models/maintenance-record.model.js";
import { ContractorAssignment } from "../../../modules/contractors/models/contractor-assignment.model.js";
import { backfillFinance } from "../../../modules/finance/finance.backfill.js";
import { duplicateKeyOf } from "../../../modules/finance/finance.common.js";
import { ProjectExpense } from "../../../modules/finance/models/project-expense.model.js";
import { ProjectPayment } from "../../../modules/finance/models/project-payment.model.js";
import { Inspection } from "../../../modules/inspections/models/inspection.model.js";
import { CitizenIssue } from "../../../modules/issues/models/citizen-issue.model.js";
import { Milestone } from "../../../modules/projects/models/milestone.model.js";
import { ProgressReport } from "../../../modules/projects/models/progress-report.model.js";
import { Project } from "../../../modules/projects/models/project.model.js";
import { Conflict } from "../../../modules/roadsync/models/conflict.model.js";
import { CoordinationRequest } from "../../../modules/roadsync/models/coordination-request.model.js";
import { WorkRequest } from "../../../modules/roadsync/models/work-request.model.js";
import type { Geometry } from "../../../shared/database/geometry.js";
import { d } from "../helpers/dates.js";
import { lkr } from "../helpers/money.js";
import { ctxId, type DemoContext } from "./context.js";

type Id = mongoose.Types.ObjectId;
const M = 100_000_00; // LKR 100,000.00 in minor units

export const SECTOR_CODES = [
  "INF-SEC_TRANS-001",
  "INF-SEC_WATER-001",
  "INF-SEC_RENEW-001",
  "INF-SEC_TELECOM-001",
  "INF-SEC_HEALTH-001",
  "INF-SEC_EDU-001",
  "INF-SEC_IRRIG-001",
  "INF-SEC_HOUSE-001",
  "INF-SEC_WASTE-001",
  "INF-SEC_BRIDGE-001",
] as const;

type SectorCode = (typeof SECTOR_CODES)[number];

type SectorProject = {
  code: SectorCode;
  title: string;
  description: string;
  type: "ROAD" | "WATER" | "ELECTRICITY" | "TELECOM" | "DRAINAGE" | "BRIDGE" | "BUILDING" | "PUBLIC_FACILITY";
  agency: string;
  status: "ACTIVE" | "APPROVED" | "UNDER_REVIEW" | "DELAYED" | "SUBMITTED" | "COMPLETED";
  contractor?: string;
  budget: number;
  phys: number;
  start: string;
  end: string;
  actualEnd?: string;
  loc: { province: string; district: string; locality: string; roadName?: string };
  geometry: Geometry;
  risk?: number;
  reported?: number;
  contractRef?: string;
  milestones: { title: string; status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" | "DELAYED"; progress: number; start: string; end: string; actualStart?: string; actualEnd?: string }[];
};

const SECTOR_PROJECTS: SectorProject[] = [
  {
    code: "INF-SEC_TRANS-001",
    title: "Colombo-Kandy Multimodal Bus Rapid Transit Corridor (Synthetic)",
    description: "Priority bus lanes, multimodal transfer hubs, and smart signalization along the Western-Central corridor (Synthetic).",
    type: "ROAD",
    agency: "DEMO_RDA",
    status: "ACTIVE",
    contractor: "SYNTH/ALPHA-001",
    budget: 12_500 * M,
    phys: 54,
    reported: 54,
    start: "2026-01-15",
    end: "2027-06-30",
    contractRef: "SEC-CT-TRANS-01",
    loc: { province: "Western Province", district: "Gampaha", locality: "Kadawatha", roadName: "Kandy Road A1" },
    geometry: { type: "LineString", coordinates: [[79.9482, 7.0016], [80.0211, 7.0652], [80.1145, 7.1204]] },
    milestones: [
      { title: "Corridor geometric survey and right-of-way clearance", status: "COMPLETED", progress: 100, start: "2026-01-15", end: "2026-04-15", actualStart: "2026-01-16", actualEnd: "2026-04-12" },
      { title: "Dedicated busway sub-base and kerb construction", status: "IN_PROGRESS", progress: 60, start: "2026-04-16", end: "2026-12-20", actualStart: "2026-04-18" },
      { title: "Intelligent transit shelters and signal integration", status: "NOT_STARTED", progress: 0, start: "2026-12-21", end: "2027-06-30" },
    ],
  },
  {
    code: "INF-SEC_WATER-001",
    title: "Anuradhapura North Rural Water Treatment Plant (Synthetic)",
    description: "25 MLD water treatment facility and treated-water transmission mains serving northern rural divisions (Synthetic).",
    type: "WATER",
    agency: "DEMO_WATER",
    status: "ACTIVE",
    contractor: "SYNTH/BETA-001",
    budget: 6_400 * M,
    phys: 48,
    reported: 48,
    start: "2026-02-01",
    end: "2027-04-30",
    contractRef: "SEC-CT-WATER-01",
    loc: { province: "North Central Province", district: "Anuradhapura", locality: "Medawachchiya", roadName: "Jaffna Highway A9" },
    geometry: { type: "Point", coordinates: [80.4932, 8.5389] },
    milestones: [
      { title: "Intake weir and raw water pumping station", status: "COMPLETED", progress: 100, start: "2026-02-01", end: "2026-05-30", actualStart: "2026-02-03", actualEnd: "2026-05-26" },
      { title: "Clarifier tanks and rapid sand filters", status: "IN_PROGRESS", progress: 45, start: "2026-06-01", end: "2026-12-31", actualStart: "2026-06-04" },
      { title: "Distribution trunk mains and testing", status: "NOT_STARTED", progress: 0, start: "2027-01-01", end: "2027-04-30" },
    ],
  },
  {
    code: "INF-SEC_RENEW-001",
    title: "Mannar Wind-Solar Hybrid Microgrid & Substation (Synthetic)",
    description: "30 MW renewable hybrid generation tie-in, battery energy storage, and 33kV feeder bay (Synthetic).",
    type: "ELECTRICITY",
    agency: "DEMO_ELEC",
    status: "ACTIVE",
    contractor: "SYNTH/GAMMA-001",
    budget: 9_800 * M,
    phys: 38,
    reported: 38,
    start: "2026-03-01",
    end: "2027-05-31",
    contractRef: "SEC-CT-RENEW-01",
    loc: { province: "Northern Province", district: "Mannar", locality: "Nadukuda", roadName: "Talaimannar Road A14" },
    geometry: { type: "Point", coordinates: [79.8124, 9.0355] },
    milestones: [
      { title: "Geotechnical foundation and array piling", status: "COMPLETED", progress: 100, start: "2026-03-01", end: "2026-06-15", actualStart: "2026-03-03", actualEnd: "2026-06-12" },
      { title: "Inverter stations and BESS container installation", status: "IN_PROGRESS", progress: 35, start: "2026-06-16", end: "2027-01-31", actualStart: "2026-06-20" },
      { title: "Grid synchronization and protection commissioning", status: "NOT_STARTED", progress: 0, start: "2027-02-01", end: "2027-05-31" },
    ],
  },
  {
    code: "INF-SEC_TELECOM-001",
    title: "Galle-Matara Fiber Optic Backbone Ducting (Synthetic)",
    description: "Underground HDPE multi-duct fiber trenching connecting southern municipal nodes and schools (Synthetic).",
    type: "TELECOM",
    agency: "AGENCY_DEMO_TELECOM",
    status: "APPROVED",
    contractor: "SYNTH/GAMMA-001",
    budget: 3_100 * M,
    phys: 10,
    reported: 10,
    start: "2026-10-01",
    end: "2027-06-15",
    contractRef: "SEC-CT-TELECOM-01",
    loc: { province: "Southern Province", district: "Galle", locality: "Unawatuna", roadName: "Matara Road A2" },
    geometry: { type: "LineString", coordinates: [[80.2210, 6.0329], [80.2495, 6.0101], [80.2788, 5.9945]] },
    milestones: [
      { title: "Route utility scan and duct permit approvals", status: "COMPLETED", progress: 100, start: "2026-10-01", end: "2026-11-15", actualStart: "2026-10-02", actualEnd: "2026-11-12" },
      { title: "Trenching and HDPE sub-duct laying", status: "IN_PROGRESS", progress: 15, start: "2026-11-16", end: "2027-03-31", actualStart: "2026-11-18" },
    ],
  },
  {
    code: "INF-SEC_HEALTH-001",
    title: "Ratnapura Teaching Hospital Emergency Wing (Synthetic)",
    description: "Four-storey trauma and intensive care clinical block with medical gas plant and backup power (Synthetic).",
    type: "PUBLIC_FACILITY",
    agency: "AGENCY_DEMO_LOCAL",
    status: "ACTIVE",
    contractor: "SYNTH/BETA-001",
    budget: 7_200 * M,
    phys: 65,
    reported: 65,
    start: "2025-11-01",
    end: "2027-02-28",
    contractRef: "SEC-CT-HEALTH-01",
    loc: { province: "Sabaragamuwa Province", district: "Ratnapura", locality: "New Town", roadName: "Hospital Road" },
    geometry: { type: "Point", coordinates: [80.3992, 6.6828] },
    milestones: [
      { title: "Reinforced concrete superstructure (4 floors)", status: "COMPLETED", progress: 100, start: "2025-11-01", end: "2026-05-30", actualStart: "2025-11-05", actualEnd: "2026-05-28" },
      { title: "MEP, medical gas piping, and HVAC fit-out", status: "IN_PROGRESS", progress: 50, start: "2026-06-01", end: "2026-12-30", actualStart: "2026-06-03" },
    ],
  },
  {
    code: "INF-SEC_EDU-001",
    title: "Badulla District Smart Technical College Campus (Synthetic)",
    description: "Vocational engineering workshops, digital laboratories, and solar-roofed lecture block (Synthetic).",
    type: "BUILDING",
    agency: "AGENCY_DEMO_PLANNING",
    status: "UNDER_REVIEW",
    budget: 4_800 * M,
    phys: 0,
    start: "2027-01-15",
    end: "2028-01-31",
    loc: { province: "Uva Province", district: "Badulla", locality: "Passara Road", roadName: "College Avenue" },
    geometry: { type: "Point", coordinates: [81.0550, 6.9934] },
    milestones: [
      { title: "Detailed architectural and structural tender package", status: "NOT_STARTED", progress: 0, start: "2027-01-15", end: "2027-03-31" },
    ],
  },
  {
    code: "INF-SEC_IRRIG-001",
    title: "Polonnaruwa Tank Cascade & Canal Rehabilitation (Synthetic)",
    description: "Desilting, sluice-gate automation, and concrete canal lining for 1,400 hectares of paddy agriculture (Synthetic).",
    type: "DRAINAGE",
    agency: "AGENCY_DEMO_DRAINAGE",
    status: "DELAYED",
    contractor: "SYNTH/ALPHA-001",
    budget: 5_300 * M,
    phys: 32,
    reported: 44,
    risk: 74,
    start: "2025-10-01",
    end: "2026-10-30",
    contractRef: "SEC-CT-IRRIG-01",
    loc: { province: "North Central Province", district: "Polonnaruwa", locality: "Hingurakgoda", roadName: "Canal Bund Road" },
    geometry: { type: "LineString", coordinates: [[80.9612, 8.0391], [80.9885, 8.0214]] },
    milestones: [
      { title: "Bund strengthening and silt excavation", status: "COMPLETED", progress: 100, start: "2025-10-01", end: "2026-02-28", actualStart: "2025-10-03", actualEnd: "2026-03-10" },
      { title: "Automated radial sluice gates and lining", status: "DELAYED", progress: 25, start: "2026-03-01", end: "2026-08-30", actualStart: "2026-03-15" },
    ],
  },
  {
    code: "INF-SEC_HOUSE-001",
    title: "Kurunegala Affordable Urban Housing Cluster (Synthetic)",
    description: "120 climate-resilient low-rise housing units with shared rainwater harvesting and stormwater drains (Synthetic).",
    type: "BUILDING",
    agency: "AGENCY_DEMO_LOCAL",
    status: "ACTIVE",
    contractor: "SYNTH/ALPHA-001",
    budget: 8_900 * M,
    phys: 41,
    reported: 41,
    start: "2026-02-10",
    end: "2027-08-30",
    contractRef: "SEC-CT-HOUSE-01",
    loc: { province: "North Western Province", district: "Kurunegala", locality: "Malkaduwawa", roadName: "Negombo Road" },
    geometry: { type: "Point", coordinates: [80.3623, 7.4729] },
    milestones: [
      { title: "Site grading, internal roads, and drainage", status: "COMPLETED", progress: 100, start: "2026-02-10", end: "2026-05-20", actualStart: "2026-02-12", actualEnd: "2026-05-18" },
      { title: "Block A & B masonry and roof trusses", status: "IN_PROGRESS", progress: 40, start: "2026-05-21", end: "2027-01-30", actualStart: "2026-05-25" },
    ],
  },
  {
    code: "INF-SEC_WASTE-001",
    title: "Trincomalee Integrated Solid Waste & Composting Facility (Synthetic)",
    description: "Sanitary leachate-lined cells, organic windrow composting bay, and material recovery sorting hall (Synthetic).",
    type: "PUBLIC_FACILITY",
    agency: "AGENCY_DEMO_LOCAL",
    status: "SUBMITTED",
    budget: 4_100 * M,
    phys: 0,
    start: "2027-02-01",
    end: "2028-02-28",
    loc: { province: "Eastern Province", district: "Trincomalee", locality: "Kappalthurai", roadName: "Kandy-Trinco Road A6" },
    geometry: { type: "Point", coordinates: [81.1842, 8.5692] },
    milestones: [
      { title: "Leachate containment liner and perimeter bund", status: "NOT_STARTED", progress: 0, start: "2027-02-01", end: "2027-05-30" },
    ],
  },
  {
    code: "INF-SEC_BRIDGE-001",
    title: "Batticaloa Lagoon Causeway & Flood Gate Upgrade (Synthetic)",
    description: "Pre-stressed concrete lagoon causeway deck widening with tidal flood relief culverts (Synthetic).",
    type: "BRIDGE",
    agency: "DEMO_RDA",
    status: "COMPLETED",
    contractor: "SYNTH/ALPHA-001",
    budget: 11_200 * M,
    phys: 100,
    reported: 100,
    start: "2024-06-01",
    end: "2025-11-30",
    actualEnd: "2025-12-08",
    contractRef: "SEC-CT-BRIDGE-01",
    loc: { province: "Eastern Province", district: "Batticaloa", locality: "Kallady", roadName: "Kallady Causeway A4" },
    geometry: { type: "Point", coordinates: [81.7088, 7.7170] },
    milestones: [
      { title: "Piling and causeway piers", status: "COMPLETED", progress: 100, start: "2024-06-01", end: "2024-12-20", actualStart: "2024-06-03", actualEnd: "2024-12-18" },
      { title: "Deck girders, flood gates, and surfacing", status: "COMPLETED", progress: 100, start: "2024-12-21", end: "2025-11-30", actualStart: "2025-01-05", actualEnd: "2025-12-08" },
    ],
  },
];

const SEC_PAYMENTS: { no: string; code: SectorCode; type: "ADVANCE" | "INTERIM" | "FINAL"; amount: number; status: "PAID" | "APPROVED" | "PENDING"; invoice: string; date: string; paidAt?: string; ref?: string }[] = [
  { no: "PAY-DEMO-SEC-01", code: "INF-SEC_TRANS-001", type: "ADVANCE", amount: 1_500 * M, status: "PAID", invoice: "SEC-INV-001", date: "2026-02-01", paidAt: "2026-02-08", ref: "SEC-CHQ-001" },
  { no: "PAY-DEMO-SEC-02", code: "INF-SEC_TRANS-001", type: "INTERIM", amount: 2_200 * M, status: "PAID", invoice: "SEC-INV-002", date: "2026-06-15", paidAt: "2026-06-22", ref: "SEC-CHQ-002" },
  { no: "PAY-DEMO-SEC-03", code: "INF-SEC_WATER-001", type: "INTERIM", amount: 1_100 * M, status: "PAID", invoice: "SEC-INV-003", date: "2026-06-20", paidAt: "2026-06-27", ref: "SEC-CHQ-003" },
  { no: "PAY-DEMO-SEC-04", code: "INF-SEC_RENEW-001", type: "ADVANCE", amount: 1_450 * M, status: "PAID", invoice: "SEC-INV-004", date: "2026-03-18", paidAt: "2026-03-25", ref: "SEC-CHQ-004" },
  { no: "PAY-DEMO-SEC-05", code: "INF-SEC_HEALTH-001", type: "INTERIM", amount: 1_800 * M, status: "APPROVED", invoice: "SEC-INV-005", date: "2026-09-10" },
  { no: "PAY-DEMO-SEC-06", code: "INF-SEC_HOUSE-001", type: "INTERIM", amount: 950 * M, status: "PENDING", invoice: "SEC-INV-006", date: "2026-11-05" },
  { no: "PAY-DEMO-SEC-07", code: "INF-SEC_BRIDGE-001", type: "FINAL", amount: 4_800 * M, status: "PAID", invoice: "SEC-INV-007", date: "2025-12-12", paidAt: "2025-12-20", ref: "SEC-CHQ-005" },
];

const SEC_EXPENSES: { no: string; code: SectorCode; category: "CIVIL_WORKS" | "MATERIALS" | "EQUIPMENT" | "UTILITY_RELOCATION"; description: string; amount: number; status: "VERIFIED" | "PENDING_VERIFICATION"; supplier: string; ref: string; date: string }[] = [
  { no: "EXP-DEMO-SEC-01", code: "INF-SEC_TRANS-001", category: "UTILITY_RELOCATION", description: "Busway utility duct relocation (Synthetic)", amount: 340 * M, status: "VERIFIED", supplier: "Synthetic Utility Works", ref: "SEC-VCH-001", date: "2026-04-20" },
  { no: "EXP-DEMO-SEC-02", code: "INF-SEC_WATER-001", category: "MATERIALS", description: "Filter media and clarifier valves (Synthetic)", amount: 420 * M, status: "VERIFIED", supplier: "Synthetic Hydro Supply", ref: "SEC-VCH-002", date: "2026-07-12" },
  { no: "EXP-DEMO-SEC-03", code: "INF-SEC_RENEW-001", category: "EQUIPMENT", description: "Solar mounting frames and cabling (Synthetic)", amount: 580 * M, status: "PENDING_VERIFICATION", supplier: "Synthetic Solar Tech", ref: "SEC-VCH-003", date: "2026-08-28" },
  { no: "EXP-DEMO-SEC-04", code: "INF-SEC_HEALTH-001", category: "CIVIL_WORKS", description: "Clinical block structural concrete (Synthetic)", amount: 610 * M, status: "VERIFIED", supplier: "Synthetic Concrete Ltd", ref: "SEC-VCH-004", date: "2026-05-15" },
];

const SEC_INSPECTIONS: { no: string; code: SectorCode; type: "QUALITY" | "SAFETY" | "PROGRESS_VERIFICATION" | "MILESTONE"; status: "VERIFIED" | "SCHEDULED" | "IN_PROGRESS" | "SUBMITTED"; date: string; priority: "NORMAL" | "HIGH" | "URGENT"; purpose: string }[] = [
  { no: "INS-2026-900201", code: "INF-SEC_TRANS-001", type: "QUALITY", status: "VERIFIED", date: "2026-08-14T04:00:00.000Z", priority: "HIGH", purpose: "Busway sub-base compaction verification (Synthetic)" },
  { no: "INS-2026-900202", code: "INF-SEC_IRRIG-001", type: "PROGRESS_VERIFICATION", status: "SUBMITTED", date: "2026-10-18T04:00:00.000Z", priority: "URGENT", purpose: "Verify sluice-gate installation progress (Synthetic)" },
  { no: "INS-2026-900203", code: "INF-SEC_HEALTH-001", type: "SAFETY", status: "IN_PROGRESS", date: "2026-11-28T04:00:00.000Z", priority: "HIGH", purpose: "Hospital wing scaffolding and fire safety check (Synthetic)" },
  { no: "INS-2026-900204", code: "INF-SEC_RENEW-001", type: "MILESTONE", status: "SCHEDULED", date: "2026-12-14T04:00:00.000Z", priority: "NORMAL", purpose: "BESS foundation and earthing milestone check (Synthetic)" },
];

export async function seedDemoSectors(context: DemoContext): Promise<{
  projects: number;
  milestones: number;
  assignments: number;
  payments: number;
  expenses: number;
  inspections: number;
  workRequests: number;
}> {
  const pm = ctxId(context.users as unknown as Map<string, Id>, "PROJECT_MANAGER");
  const officer = ctxId(context.users as unknown as Map<string, Id>, "AGENCY_OFFICER");
  const finance = ctxId(context.users as unknown as Map<string, Id>, "FINANCE_OFFICER");
  const inspector = ctxId(context.users as unknown as Map<string, Id>, "INSPECTOR");
  const citizen = ctxId(context.users as unknown as Map<string, Id>, "CITIZEN");

  const ids = new Map<SectorCode, Id>();
  let milestones = 0;
  let assignments = 0;

  for (const p of SECTOR_PROJECTS) {
    const agencyId = ctxId(context.agencies, p.agency);
    const contractorId = p.contractor ? ctxId(context.contractors, p.contractor) : null;
    const doc = await Project.findOneAndUpdate(
      { projectCode: p.code },
      {
        $set: {
          title: p.title,
          description: p.description,
          projectType: p.type,
          agencyId,
          status: p.status,
          ...(contractorId ? { contractorId } : {}),
          location: { ...p.loc, description: p.description },
          geometry: p.geometry,
          budget: lkr(p.budget),
          startDate: d(`${p.start}T00:00:00.000Z`),
          plannedEndDate: d(`${p.end}T00:00:00.000Z`),
          ...(p.actualEnd ? { actualEndDate: d(`${p.actualEnd}T00:00:00.000Z`) } : {}),
          physicalProgress: p.phys,
          ...(p.risk !== undefined ? { riskScore: p.risk } : {}),
          createdBy: pm,
          managerId: pm,
        },
        $setOnInsert: { projectCode: p.code },
      },
      { upsert: true, new: true, runValidators: true },
    );
    ids.set(p.code, doc._id);
    context.projects.set(p.code as never, doc._id);

    for (const m of p.milestones) {
      await Milestone.findOneAndUpdate(
        { projectId: doc._id, title: m.title },
        {
          $set: {
            status: m.status,
            progress: m.progress,
            plannedStart: d(`${m.start}T00:00:00.000Z`),
            plannedEnd: d(`${m.end}T00:00:00.000Z`),
            ...(m.actualStart ? { actualStart: d(`${m.actualStart}T00:00:00.000Z`) } : {}),
            ...(m.actualEnd ? { actualEnd: d(`${m.actualEnd}T00:00:00.000Z`) } : {}),
          },
          $setOnInsert: { projectId: doc._id, title: m.title },
        },
        { upsert: true, new: true, runValidators: true },
      );
      milestones += 1;
    }

    if (contractorId && p.contractRef) {
      const assignStatus = p.status === "COMPLETED" ? "ENDED" : "ACTIVE";
      await ContractorAssignment.findOneAndUpdate(
        { projectId: doc._id, contractorId, startDate: d(`${p.start}T00:00:00.000Z`) },
        {
          $set: {
            agencyId,
            role: "PRIMARY",
            status: assignStatus,
            assignedBy: pm,
            contractReference: p.contractRef,
            contractValue: { amountMinor: Math.round(p.budget * 0.92), currency: "LKR" },
            ...(assignStatus === "ENDED" && p.actualEnd
              ? { endDate: d(`${p.actualEnd}T00:00:00.000Z`), endedBy: pm, endReason: "Works completed and handed over (synthetic)." }
              : {}),
          },
          $setOnInsert: { projectId: doc._id, contractorId, startDate: d(`${p.start}T00:00:00.000Z`) },
        },
        { upsert: true, new: true },
      );
      assignments += 1;
    }

    if (p.reported !== undefined && !(await ProgressReport.exists({ projectId: doc._id }))) {
      await ProgressReport.create({
        projectId: doc._id,
        sequence: 1,
        reportedPercent: p.reported,
        previousPercent: 0,
        note: "Synthetic sector progress report for demonstration.",
        reporterUserId: pm,
        reportedAt: d("2026-10-20T06:00:00.000Z"),
      });
    }
  }

  await backfillFinance(true, [...ids.values()]);

  for (const p of SEC_PAYMENTS) {
    const projectId = ids.get(p.code)!;
    const proj = SECTOR_PROJECTS.find((x) => x.code === p.code)!;
    const agencyId = ctxId(context.agencies, proj.agency);
    const contractorId = ctxId(context.contractors, proj.contractor!);
    const assignment = await ContractorAssignment.findOne({ projectId, contractorId }).select("_id").lean();
    const decided = p.status !== "PENDING";
    await ProjectPayment.findOneAndUpdate(
      { paymentNo: p.no },
      {
        $set: {
          projectId,
          agencyId,
          contractorId,
          ...(assignment ? { assignmentId: assignment._id } : {}),
          amount: lkr(p.amount),
          paymentType: p.type,
          status: p.status,
          invoiceReference: p.invoice,
          description: "Synthetic sector payment record",
          date: d(`${p.date}T00:00:00.000Z`),
          requestedAt: d(`${p.date}T00:00:00.000Z`),
          createdBy: pm,
          dupActive: true,
          ...(decided ? { decidedAt: d(`${p.date}T12:00:00.000Z`), approvedBy: finance } : {}),
          ...(p.paidAt ? { paidAt: d(`${p.paidAt}T00:00:00.000Z`), paidBy: finance, paymentReference: p.ref } : {}),
        },
        $setOnInsert: { paymentNo: p.no },
      },
      { upsert: true },
    );
  }

  for (const e of SEC_EXPENSES) {
    const projectId = ids.get(e.code)!;
    const proj = SECTOR_PROJECTS.find((x) => x.code === e.code)!;
    await ProjectExpense.findOneAndUpdate(
      { expenseNo: e.no },
      {
        $set: {
          projectId,
          agencyId: ctxId(context.agencies, proj.agency),
          category: e.category,
          description: e.description,
          expenseDate: d(`${e.date}T00:00:00.000Z`),
          amount: lkr(e.amount),
          supplierName: e.supplier,
          supportingRef: e.ref,
          status: e.status,
          duplicateKey: duplicateKeyOf(String(projectId), e.supplier, e.ref, e.amount),
          dupActive: true,
          createdBy: pm,
          submittedAt: d(`${e.date}T06:00:00.000Z`),
          ...(e.status === "VERIFIED" ? { verifiedBy: finance, verifiedAt: d(`${e.date}T12:00:00.000Z`) } : {}),
        },
        $setOnInsert: { expenseNo: e.no },
      },
      { upsert: true },
    );
  }

  for (const [, projectId] of ids) {
    const p = await Project.findById(projectId).select("budget").lean();
    const paid = (await ProjectPayment.aggregate<{ s: number }>([{ $match: { projectId, status: "PAID" } }, { $group: { _id: null, s: { $sum: "$amount.amountMinor" } } }]))[0]?.s ?? 0;
    const bp = p && p.budget.amountMinor > 0 ? Number((BigInt(paid) * 10000n) / BigInt(p.budget.amountMinor)) : 0;
    await Project.updateOne({ _id: projectId }, { $set: { financialProgress: Math.min(100, bp / 100) } }, { timestamps: false });
  }

  for (const ins of SEC_INSPECTIONS) {
    const projectId = ids.get(ins.code)!;
    const proj = SECTOR_PROJECTS.find((x) => x.code === ins.code)!;
    const date = d(ins.date);
    await Inspection.findOneAndUpdate(
      { inspectionNo: ins.no },
      {
        $set: {
          projectId,
          agencyId: ctxId(context.agencies, proj.agency),
          inspectorId: inspector,
          inspectionDate: date,
          inspectionType: ins.type,
          purpose: ins.purpose,
          priority: ins.priority,
          durationMinutes: 120,
          status: ins.status,
          scheduledBy: pm,
          assignmentHistory: [{ inspectorId: inspector, assignedBy: pm, assignedAt: new Date(date.getTime() - 7 * 86_400_000) }],
          notes: "Synthetic sector inspection.",
          version: 1,
          contractorIdsAtInspection: [],
          ...(ins.status === "IN_PROGRESS" ? { startedAt: date } : {}),
        },
        $setOnInsert: { inspectionNo: ins.no },
      },
      { upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
  }

  // Batticaloa completed bridge asset + condition assessment + maintenance
  const bridgeProjId = ids.get("INF-SEC_BRIDGE-001")!;
  const rdaAgency = ctxId(context.agencies, "DEMO_RDA");
  const bridgeAsset = await Asset.findOneAndUpdate(
    { assetNo: "AST-2026-900201" },
    {
      $set: {
        name: "Batticaloa Lagoon Causeway Asset (Synthetic)",
        sourceProjectId: bridgeProjId,
        origin: "PROJECT",
        assetType: "BRIDGE",
        agencyId: rdaAgency,
        constructionAgencyId: rdaAgency,
        location: { province: "Eastern Province", district: "Batticaloa", locality: "Kallady", roadName: "Kallady Causeway A4", description: "Completed causeway asset (Synthetic)." },
        geometry: { type: "Point", coordinates: [81.7088, 7.7170] },
        condition: "GOOD",
        operationalStatus: "IN_SERVICE",
        monitoringIntervalDays: 180,
        commissionedAt: d("2025-12-08T00:00:00.000Z"),
      },
      $setOnInsert: { assetNo: "AST-2026-900201" },
    },
    { upsert: true, new: true },
  );
  if (!(await AssetConditionAssessment.exists({ assetId: bridgeAsset._id }))) {
    await AssetConditionAssessment.create({
      assetId: bridgeAsset._id,
      agencyId: rdaAgency,
      assessedBy: officer,
      assessedAt: d("2026-06-10T00:00:00.000Z"),
      condition: "GOOD",
      basis: "MANUAL_ENTRY",
      status: "ACTIVE",
      observations: "Post-handover structural and flood-gate check (Synthetic).",
      issues: [],
      maintenanceRefs: [],
    });
  }
  await MaintenanceRecord.findOneAndUpdate(
    { maintenanceNo: "MNT-2026-900201" },
    {
      $set: {
        assetId: bridgeAsset._id,
        agencyId: rdaAgency,
        title: "Annual tidal flood-gate lubrication (Synthetic)",
        maintenanceType: "PREVENTIVE",
        priority: "NORMAL",
        origin: "PLANNED",
        status: "SCHEDULED",
        scheduledDate: d("2026-12-18T00:00:00.000Z"),
        requestedAt: d("2026-10-01T00:00:00.000Z"),
        requestedBy: pm,
        description: "Preventive grease and seal inspection on Kallady tidal gates (Synthetic).",
        version: 0,
      },
      $setOnInsert: { maintenanceNo: "MNT-2026-900201" },
    },
    { upsert: true },
  );

  // Galle Southern Corridor Work Requests + Conflict + Coordination
  const telecomId = ids.get("INF-SEC_TELECOM-001")!;
  const telecomAgency = ctxId(context.agencies, "AGENCY_DEMO_TELECOM");
  const waterAgency = ctxId(context.agencies, "DEMO_WATER");
  const wrTelecom = await WorkRequest.findOneAndUpdate(
    { projectId: telecomId, agencyId: telecomAgency, workType: "TELECOM_CABLE_WORK", plannedStart: d("2026-12-10T00:00:00.000Z") },
    {
      $set: {
        status: "PLANNED",
        priority: "HIGH",
        plannedEnd: d("2027-02-20T00:00:00.000Z"),
        geometry: { type: "LineString", coordinates: [[80.2210, 6.0329], [80.2495, 6.0101]] },
      },
      $setOnInsert: { projectId: telecomId, agencyId: telecomAgency, workType: "TELECOM_CABLE_WORK", plannedStart: d("2026-12-10T00:00:00.000Z") },
    },
    { upsert: true, new: true },
  );
  const wrWaterGalle = await WorkRequest.findOneAndUpdate(
    { projectId: telecomId, agencyId: waterAgency, workType: "PIPELINE_INSTALLATION", plannedStart: d("2026-12-15T00:00:00.000Z") },
    {
      $set: {
        status: "APPROVED",
        priority: "HIGH",
        plannedEnd: d("2027-01-30T00:00:00.000Z"),
        geometry: { type: "LineString", coordinates: [[80.2225, 6.0315], [80.2480, 6.0112]] },
      },
      $setOnInsert: { projectId: telecomId, agencyId: waterAgency, workType: "PIPELINE_INSTALLATION", plannedStart: d("2026-12-15T00:00:00.000Z") },
    },
    { upsert: true, new: true },
  );

  const aHex = wrTelecom._id.toHexString();
  const bHex = wrWaterGalle._id.toHexString();
  const pairKey = aHex < bHex ? `${aHex}:${bHex}` : `${bHex}:${aHex}`;
  let galleConflict = await Conflict.findOne({ activePairKey: pairKey });
  if (!galleConflict) {
    galleConflict = await Conflict.create({
      workRequestA: wrTelecom._id,
      workRequestB: wrWaterGalle._id,
      conflictType: "GEOGRAPHIC_OVERLAP",
      distance: 25,
      scheduleOverlap: true,
      severity: "HIGH",
      status: "COORDINATION_PENDING",
    });
  }
  if (!(await CoordinationRequest.exists({ conflictId: galleConflict._id }))) {
    await CoordinationRequest.create({
      conflictId: galleConflict._id,
      fromAgency: telecomAgency,
      toAgency: waterAgency,
      status: "PENDING",
      message: "[DEMO] Coordinate trenching sequence after water valve replacement along A2 Unawatuna (Synthetic).",
    });
  }

  // Regional Citizen Issues across Ratnapura & Trincomalee
  for (const ci of [
    { district: "Ratnapura", locality: "New Town", coords: [80.3992, 6.6828], agency: "AGENCY_DEMO_LOCAL", category: "DRAINAGE" as const, priority: "HIGH" as const, status: "IN_PROGRESS" as const, text: "Storm drain silt buildup near hospital access gate (Synthetic)" },
    { district: "Trincomalee", locality: "Kappalthurai", coords: [81.1842, 8.5692], agency: "DEMO_RDA", category: "ROAD_DAMAGE" as const, priority: "NORMAL" as const, status: "SUBMITTED" as const, text: "Shoulder erosion along A6 approach road (Synthetic)" },
  ]) {
    await CitizenIssue.findOneAndUpdate(
      { citizenId: citizen, category: ci.category, description: ci.text },
      {
        $set: {
          location: { province: "Island-wide", district: ci.district, locality: ci.locality, description: ci.text },
          geometry: { type: "Point", coordinates: ci.coords },
          assignedAgency: ctxId(context.agencies, ci.agency),
          status: ci.status,
          priority: ci.priority,
        },
        $setOnInsert: { citizenId: citizen, category: ci.category, description: ci.text },
      },
      { upsert: true, runValidators: true },
    );
  }

  return {
    projects: SECTOR_PROJECTS.length,
    milestones,
    assignments,
    payments: SEC_PAYMENTS.length,
    expenses: SEC_EXPENSES.length,
    inspections: SEC_INSPECTIONS.length,
    workRequests: 2,
  };
}
