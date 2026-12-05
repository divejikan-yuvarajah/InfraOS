"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  ActivityIcon,
  AlertTriangleIcon,
  Building2Icon,
  LayersIcon,
  PackageIcon,
  ShieldAlertIcon,
} from "lucide-react";

import { featureBounds, LAYER_KEYS, summarize, type LayerData, type LayerKey, type MapFeature } from "@/lib/inframap/inframap";
import type { InframapCopy } from "@/lib/inframap/inframap-copy";
import type { CameraRequest } from "@/components/inframap/inframap-map";

type Selection = { layer: LayerKey; id: string };

type Props = {
  data: Partial<Record<LayerKey, LayerData>>;
  shown: Record<LayerKey, boolean>;
  available: Record<LayerKey, boolean>;
  copy: InframapCopy;
  selected: Selection | null;
  activeAgencyIds: readonly string[];
  onSelectFeature: (sel: Selection, title: string, geometry: MapFeature["geometry"] | null) => void;
  onToggleAgency: (agencyId: string) => void;
  onToggleLayer: (layer: LayerKey) => void;
  onCamera: (req: Omit<CameraRequest, "key">) => void;
};

const str = (p: Record<string, unknown>, k: string): string | null =>
  typeof p[k] === "string" && p[k] ? (p[k] as string) : null;

const num = (p: Record<string, unknown>, k: string): number | null =>
  typeof p[k] === "number" && Number.isFinite(p[k]) ? (p[k] as number) : null;

const labelize = (raw: string): string =>
  raw
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

export function InframapIntelligencePanels({
  data,
  shown,
  available,
  copy,
  selected,
  activeAgencyIds,
  onSelectFeature,
  onToggleAgency,
  onToggleLayer,
  onCamera,
}: Props) {
  const overview = useMemo(() => {
    const byLayer = LAYER_KEYS.filter((k) => available[k]).map((k) => {
      const col = data[k];
      const count = shown[k] ? (col?.features.length ?? 0) : 0;
      return { key: k, label: copy.layers[k], count, on: shown[k], total: col?.total };
    });
    const totalLoaded = byLayer.reduce((acc, row) => acc + row.count, 0);
    const activeCount = byLayer.filter((r) => r.on).length;
    return { byLayer, totalLoaded, activeCount };
  }, [data, shown, available, copy]);

  const projectDist = useMemo(() => {
    const features = data.projects?.features ?? [];
    const counts = new Map<string, number>();
    for (const f of features) {
      const status = str(f.properties, "status") ?? "UNKNOWN";
      counts.set(status, (counts.get(status) ?? 0) + 1);
    }
    const items = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    const max = items[0]?.[1] ?? 1;
    return { total: features.length, items, max };
  }, [data.projects]);

  const activeConflicts = useMemo(() => {
    const features = data.conflicts?.features ?? [];
    return [...features]
      .sort((a, b) => (num(b.properties, "score") ?? 0) - (num(a.properties, "score") ?? 0))
      .slice(0, 6)
      .map((f) => {
        const info = summarize("conflicts", f.properties);
        return {
          feature: f,
          id: info?.id ?? str(f.properties, "id") ?? "",
          title: info?.title ?? str(f.properties, "conflictNo") ?? "Conflict",
          band: str(f.properties, "band") ?? "MEDIUM",
          status: str(f.properties, "status") ?? "OPEN",
          score: num(f.properties, "score"),
        };
      })
      .filter((x) => Boolean(x.id));
  }, [data.conflicts]);

  const riskZones = useMemo(() => {
    const features = data.risks?.features ?? [];
    return features
      .slice(0, 6)
      .map((f) => {
        const info = summarize("risks", f.properties);
        return {
          feature: f,
          id: info?.id ?? str(f.properties, "id") ?? "",
          title: info?.title ?? "Risk zone",
          subtitle: info?.subtitle ?? str(f.properties, "hazardType") ?? "",
          level: info?.status ?? str(f.properties, "level") ?? str(f.properties, "riskBand") ?? "MODERATE",
        };
      })
      .filter((x) => Boolean(x.id));
  }, [data.risks]);

  const agencies = useMemo(() => {
    const map = new Map<string, { id: string; name: string; count: number }>();
    for (const layer of LAYER_KEYS) {
      if (!shown[layer]) continue;
      for (const f of data[layer]?.features ?? []) {
        const id = str(f.properties, "agencyId");
        const name = str(f.properties, "agencyName");
        if (!id && !name) continue;
        const key = id ?? name!;
        const existing = map.get(key);
        if (existing) existing.count += 1;
        else map.set(key, { id: key, name: name ?? key, count: 1 });
      }
    }
    return [...map.values()].sort((a, b) => b.count - a.count).slice(0, 6);
  }, [data, shown]);

  const assetLocations = useMemo(() => {
    const combined: Array<{ layer: "assets" | "utilities"; feature: MapFeature }> = [
      ...(data.assets?.features ?? []).map((feature) => ({ layer: "assets" as const, feature })),
      ...(data.utilities?.features ?? []).map((feature) => ({ layer: "utilities" as const, feature })),
    ];
    const conditions = new Map<string, number>();
    for (const item of combined) {
      const cond = str(item.feature.properties, "condition") ?? "UNKNOWN";
      conditions.set(cond, (conditions.get(cond) ?? 0) + 1);
    }
    const items = combined.slice(0, 5).map(({ layer, feature }) => {
      const info = summarize(layer, feature.properties);
      return {
        layer,
        feature,
        id: info?.id ?? str(feature.properties, "id") ?? "",
        title: info?.title ?? str(feature.properties, "name") ?? "Asset",
        type: info?.subtitle ?? str(feature.properties, "assetType") ?? layer,
        condition: info?.status ?? str(feature.properties, "condition") ?? "FAIR",
      };
    }).filter((x) => Boolean(x.id));
    return {
      total: combined.length,
      conditions: [...conditions.entries()].sort((a, b) => b[1] - a[1]),
      items,
    };
  }, [data.assets, data.utilities]);

  const focusFeature = (layer: LayerKey, id: string, title: string, geometry: MapFeature["geometry"] | null) => {
    onSelectFeature({ layer, id }, title, geometry);
    const bounds = geometry ? featureBounds(geometry) : null;
    if (bounds) onCamera({ bounds, maxZoom: 16 });
  };

  return (
    <div className="im-intel-stack" aria-label="Spatial Intelligence Sections">
      <details className="im-fdetails" open>
        <summary>
          <span className="im-intel-sum">
            <LayersIcon aria-hidden="true" />
            Infrastructure Overview
          </span>
          <small className="im-count">{overview.totalLoaded}</small>
        </summary>
        <div className="im-intel-body">
          <p className="im-intel-meta">
            {overview.activeCount} active layers · {overview.totalLoaded} features in viewport
          </p>
          <div className="im-intel-grid">
            {overview.byLayer.map((row) => (
              <button
                key={row.key}
                type="button"
                className="im-intel-stat"
                data-on={row.on}
                onClick={() => onToggleLayer(row.key)}
                title={`Toggle ${row.label}`}
              >
                <span>{row.label}</span>
                <strong>{row.count}</strong>
              </button>
            ))}
          </div>
        </div>
      </details>

      {available.projects ? (
        <details className="im-fdetails">
          <summary>
            <span className="im-intel-sum">
              <ActivityIcon aria-hidden="true" />
              Project Distribution
            </span>
            <small className="im-count">{projectDist.total}</small>
          </summary>
          <div className="im-intel-body">
            {projectDist.items.length === 0 ? (
              <p className="im-intel-empty">Enable Projects layer to view status distribution.</p>
            ) : (
              <ul className="im-intel-bars">
                {projectDist.items.map(([status, count]) => (
                  <li key={status}>
                    <div className="im-intel-bar-head">
                      <span>{labelize(status)}</span>
                      <span>{count}</span>
                    </div>
                    <div className="im-intel-bar-track" aria-hidden="true">
                      <span style={{ width: `${Math.round((count / projectDist.max) * 100)}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </details>
      ) : null}

      {available.conflicts ? (
        <details className="im-fdetails">
          <summary>
            <span className="im-intel-sum">
              <AlertTriangleIcon aria-hidden="true" />
              Active Conflicts
            </span>
            <small className="im-count">{data.conflicts?.features.length ?? 0}</small>
          </summary>
          <div className="im-intel-body">
            {activeConflicts.length === 0 ? (
              <p className="im-intel-empty">No conflicts in the current viewport.</p>
            ) : (
              <ul className="im-intel-list">
                {activeConflicts.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      className="im-item"
                      aria-pressed={selected?.layer === "conflicts" && selected.id === c.id}
                      onClick={() => focusFeature("conflicts", c.id, c.title, c.feature.geometry)}
                    >
                      <span>
                        <strong>{c.title}</strong>
                        <small className="im-intel-sub">{labelize(c.band)} · {labelize(c.status)}</small>
                      </span>
                      {c.score !== null ? <small>Score {c.score}</small> : null}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/roadsync/conflicts" className="im-intel-link">
              Open RoadSync Conflicts →
            </Link>
          </div>
        </details>
      ) : null}

      {available.risks ? (
        <details className="im-fdetails">
          <summary>
            <span className="im-intel-sum">
              <ShieldAlertIcon aria-hidden="true" />
              Risk Zones
            </span>
            <small className="im-count">{data.risks?.features.length ?? 0}</small>
          </summary>
          <div className="im-intel-body">
            {riskZones.length === 0 ? (
              <p className="im-intel-empty">Enable Risk Intelligence layer to inspect hazard zones.</p>
            ) : (
              <ul className="im-intel-list">
                {riskZones.map((r) => (
                  <li key={r.id}>
                    <button
                      type="button"
                      className="im-item"
                      aria-pressed={selected?.layer === "risks" && selected.id === r.id}
                      onClick={() => focusFeature("risks", r.id, r.title, r.feature.geometry)}
                    >
                      <span>
                        <strong>{r.title}</strong>
                        {r.subtitle ? <small className="im-intel-sub">{labelize(r.subtitle)}</small> : null}
                      </span>
                      <small>{labelize(r.level)}</small>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </details>
      ) : null}

      <details className="im-fdetails">
        <summary>
          <span className="im-intel-sum">
            <Building2Icon aria-hidden="true" />
            Agency-wise Infrastructure
          </span>
          <small className="im-count">{agencies.length}</small>
        </summary>
        <div className="im-intel-body">
          {agencies.length === 0 ? (
            <p className="im-intel-empty">No agency-attributed features in view.</p>
          ) : (
            <ul className="im-intel-list">
              {agencies.map((ag) => {
                const active = activeAgencyIds.includes(ag.id);
                return (
                  <li key={ag.id}>
                    <button
                      type="button"
                      className="im-item"
                      aria-pressed={active}
                      onClick={() => onToggleAgency(ag.id)}
                    >
                      <span>
                        <strong>{ag.name}</strong>
                        <small className="im-intel-sub">{active ? "Filtered" : "Click to filter"}</small>
                      </span>
                      <small>{ag.count}</small>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </details>

      {available.assets || available.utilities ? (
        <details className="im-fdetails">
          <summary>
            <span className="im-intel-sum">
              <PackageIcon aria-hidden="true" />
              Asset Locations
            </span>
            <small className="im-count">{assetLocations.total}</small>
          </summary>
          <div className="im-intel-body">
            {assetLocations.conditions.length > 0 ? (
              <div className="im-chipset" aria-label="Asset condition counts">
                {assetLocations.conditions.map(([cond, count]) => (
                  <span key={cond} className="im-intel-pill">
                    {labelize(cond)}: <strong>{count}</strong>
                  </span>
                ))}
              </div>
            ) : null}
            {assetLocations.items.length === 0 ? (
              <p className="im-intel-empty">Enable Assets or Utilities layer to inspect locations.</p>
            ) : (
              <ul className="im-intel-list">
                {assetLocations.items.map((a) => (
                  <li key={`${a.layer}-${a.id}`}>
                    <button
                      type="button"
                      className="im-item"
                      aria-pressed={selected?.layer === a.layer && selected.id === a.id}
                      onClick={() => focusFeature(a.layer, a.id, a.title, a.feature.geometry)}
                    >
                      <span>
                        <strong>{a.title}</strong>
                        <small className="im-intel-sub">{labelize(a.type)}</small>
                      </span>
                      <small>{labelize(a.condition)}</small>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </details>
      ) : null}
    </div>
  );
}
