# INFRAOS V2 — Final Performance Report

**Date:** 2026-12-03  
**Measurement Configuration:** Built production Next.js `16.4.6` server (`next start -p 3054 -H 127.0.0.1`), Chrome Headless (`--headless=new`, `1440×900`, `768×1024`, `390×844`), isolated local `MongoMemoryReplSet` API (`127.0.0.1:4054`), warm local loopback network.  
**Disclaimer:** These are **local laboratory measurements** (`NavigationTiming` + `PaintTiming` + `ResourceTiming`), **not** real-user field Core Web Vitals (CrUX/RUM). `INP` is not inferred from TBT.

---

## 1. Production-Mode Local Measurements (`next start`)

| Route | DOMContentLoaded | Load | FCP | JS Transfer | Horizontal Overflow? | Notes |
|---|---:|---:|---:|---:|:---:|---|
| `/` (Protected Landing) | `1820 ms` | `1951 ms` | `1828 ms` | `358 KB` | No | Cold first route hit; includes landing bundle |
| `/login` (Protected Auth) | `129 ms` | `887 ms` | `112 ms` | `10 KB` | No | Minimal incremental JS |
| `/portal` (Civic Connect) | `123 ms` | `207 ms` | `368 ms` | `17 KB` | No | Lightweight public portal |
| `/portal/map` (Public Map) | `89 ms` | `90 ms` | `104 ms` | `294 KB` | No | Dynamic `maplibre-gl` lazy boundary preserved |
| `/portal/report` (Wizard) | `77 ms` | `148 ms` | `176 ms` | `4 KB` | No | Low-bandwidth citizen form |
| `/dashboard` (1440 / 768 / 390) | `54 / 16 / 19 ms` | `106 / 33 / 32 ms` | `88 / 36 / 40 ms` | `74 KB` | No | Production preview gate active on HTTP `localhost` |
| `/projects` | `32 ms` | `62 ms` | `56 ms` | `46 KB` | No | — |
| `/roadsync` | `34 ms` | `70 ms` | `56 ms` | `79 KB` | No | — |
| `/inframap` | `34 ms` | `78 ms` | `60 ms` | `102 KB` | No | MapLibre lazy-loaded on mount |
| `/finance` | `35 ms` | `58 ms` | `56 ms` | `39 KB` | No | — |
| `/risk` | `38 ms` | `78 ms` | `68 ms` | `36 KB` | No | — |
| `/copilot` | `25 ms` | `48 ms` | `56 ms` | `5 KB` | No | — |
| `/admin/roles` & `/admin/system` | `27 / 35 ms` | `51 / 76 ms` | `48 / 68 ms` | `7 / 8 KB` | No | Zero polling overhead |

---

## 2. Production Build & GIS / API / AI Performance Hygiene
- **Production Build (`next build --webpack`):** Compiled in `70s`, TypeScript `31.2s`, `108/108` routes generated in `5.1s`, `0` new npm dependencies added across Phases 06–07.
- **GIS Optimization:** `maplibre-gl` remains dynamically imported (`void import("maplibre-gl")`) in `portal-map-client.tsx` and `inframap`, with proper `map.remove()` cleanup on unmount and no silent geometry simplification of conflict evidence.
- **API & AI Lifecycle:** Pagination enforced across registers; no new polling intervals introduced; AI service (`apps/ai-service`) executes 97 pytest tests in `5.96s` against isolated in-memory stores with fail-closed timeouts and clean unavailable states when `AI_BASE_URL` is unset.
