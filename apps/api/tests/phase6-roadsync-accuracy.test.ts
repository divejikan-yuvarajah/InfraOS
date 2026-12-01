import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { Agency } from "../src/modules/agencies/models/agency.model.js";
import {
  collect,
  prioritizePairs,
  type PairResult,
  type SourceItem,
  type SubjectInput,
} from "../src/modules/roadsync/detection.service.js";
import { WorkRequest } from "../src/modules/roadsync/models/work-request.model.js";
import { clearCoreCollections, startIsolatedMongo, stopIsolatedMongo } from "./helpers/mongo-memory.js";
import { dates, fixtures, id, point } from "./helpers/domain-fixtures.js";

function makePair(opts: {
  id: string;
  distanceMeters: number;
  isCandidate?: boolean;
  priority?: string;
  isEmergency?: boolean;
  spatialRelation?: PairResult["spatial"]["relation"];
}): PairResult {
  const item: SourceItem = {
    type: "work_request",
    id: opts.id,
    agencyId: "a1",
    infrastructureType: "ROAD",
    workType: "ROAD_EXCAVATION",
    status: "SUBMITTED",
    ref: `WR-${opts.id.slice(-4)}`,
    title: "road excavation",
    start: dates.start,
    end: dates.end,
    workingHours: "day",
    isEmergency: opts.isEmergency ?? false,
    geometry: point as never,
    updatedAt: dates.start,
    detail: { priority: opts.priority ?? "NORMAL" },
  };
  return {
    item,
    spatial: {
      relation: opts.spatialRelation ?? "nearby",
      distanceMeters: opts.distanceMeters,
      sharedLengthMeters: 0,
      sharedAreaSqm: 0,
      sharedPctOfA: 0,
      sharedPctOfB: 0,
      closestPoints: null,
      exact: true,
    },
    temporal: {
      applicable: true,
      relation: "partial_overlap",
      overlapDays: 10,
      gapDays: 0,
      overlapStart: dates.start.toISOString(),
      overlapEnd: dates.end.toISOString(),
      containedBy: null,
      overlapPctOfA: 50,
      overlapPctOfB: 50,
      workingHoursClash: true,
      shift: null,
      reason: null,
    },
    isCandidate: opts.isCandidate ?? true,
  };
}

describe("Phase 6 Part B: RoadSync detection accuracy & partial scan visibility", { timeout: 60_000 }, () => {
  beforeAll(async () => {
    await startIsolatedMongo();
    await WorkRequest.syncIndexes();
  }, 300_000);

  afterAll(async () => {
    await stopIsolatedMongo();
  });

  beforeEach(async () => {
    await clearCoreCollections();
  });

  it("produces identical, deterministic results when under the cap regardless of input order", () => {
    const a = makePair({ id: "000000000000000000000001", distanceMeters: 15, priority: "LOW" });
    const b = makePair({ id: "000000000000000000000002", distanceMeters: 5, priority: "NORMAL" });
    const c = makePair({ id: "000000000000000000000003", distanceMeters: 5, priority: "CRITICAL" });

    const r1 = prioritizePairs([a, b, c], 10);
    const r2 = prioritizePairs([c, a, b], 10);
    expect(r1.sliced).toBe(false);
    expect(r1.kept.map((x) => x.item.id)).toEqual([
      "000000000000000000000002",
      "000000000000000000000003",
      "000000000000000000000001",
    ]);
    expect(r2.kept.map((x) => x.item.id)).toEqual(r1.kept.map((x) => x.item.id));
  });

  it("keeps critical and emergency candidates when over the cap instead of dropping them for closer low-priority items", () => {
    const lowClose1 = makePair({ id: "000000000000000000000001", distanceMeters: 1, priority: "LOW" });
    const lowClose2 = makePair({ id: "000000000000000000000002", distanceMeters: 2, priority: "NORMAL" });
    const nonCandClose = makePair({ id: "000000000000000000000003", distanceMeters: 0, isCandidate: false });
    const criticalFar = makePair({ id: "000000000000000000000004", distanceMeters: 200, priority: "CRITICAL" });
    const emergencyFar = makePair({ id: "000000000000000000000005", distanceMeters: 250, isEmergency: true });

    const res = prioritizePairs([lowClose1, lowClose2, nonCandClose, criticalFar, emergencyFar], 2);
    expect(res.sliced).toBe(true);
    expect(res.kept.map((x) => x.item.id)).toEqual([
      "000000000000000000000004",
      "000000000000000000000005",
    ]);
  });

  it("sets scanCoverage.partial accurately on complete scans, candidate-capped scans, and source-capped scans", async () => {
    const agency = await Agency.create({ code: "RS_ACC", name: "RoadSync Agency", type: "DEPARTMENT", status: "ACTIVE" });
    const projectId = id();
    for (let i = 0; i < 4; i++) {
      await WorkRequest.create(
        fixtures.WorkRequest({
          projectId,
          agencyId: agency._id,
          status: "SUBMITTED",
          priority: i === 3 ? "CRITICAL" : "NORMAL",
          geometry: { type: "Point", coordinates: [79.86 + i * 0.0001, 6.92] },
        }).toObject(),
      );
    }

    const subject: SubjectInput = {
      id: null,
      agencyId: agency._id.toString(),
      projectId: null,
      geometry: point as never,
      bufferMeters: 0,
      schedule: { start: dates.start, end: dates.end, workingHours: "day", flexibleDays: 0, isEmergency: false },
      infrastructureType: "ROAD",
      workType: "ROAD_RESURFACING",
      priority: "NORMAL",
    };

    // 1. Under caps: partial = false
    const full = await collect(subject, 500, 10);
    expect(full.truncated).toBe(false);
    expect(full.scanCoverage).toEqual({ partial: false, scanned: 4, available: 4 });

    // 2. Over candidate cap: partial = true, capReason = candidate_cap, critical kept
    const candCapped = await collect(subject, 500, 2);
    expect(candCapped.truncated).toBe(true);
    expect(candCapped.scanCoverage).toEqual({
      partial: true,
      scanned: 2,
      available: 4,
      capReason: "candidate_cap",
    });
    expect(candCapped.pairs.some((p) => p.item.detail.priority === "CRITICAL")).toBe(true);

    // 3. Over source fetch cap: partial = true, capReason = source_fetch_cap
    const srcCapped = await collect(subject, 500, 10, { sourceFetchCap: 2 });
    expect(srcCapped.truncated).toBe(true);
    expect(srcCapped.scanCoverage.partial).toBe(true);
    expect(srcCapped.scanCoverage.scanned).toBe(2);
    expect(srcCapped.scanCoverage.available).toBe(4);
    expect(srcCapped.scanCoverage.capReason).toBe("source_fetch_cap");
  });
});
