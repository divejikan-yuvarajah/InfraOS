# INFRAOS V2 — GIS Interaction & Cartographic System (Phase 04)

**Date:** 2026-12-02  
**Engine:** MapLibre GL JS (existing integration preserved — zero new map SDKs).

---

## 1. Cartographic Palette (Civic Atlas Light & Dark Basemaps)

| Layer / Feature State | Light Basemap Stroke / Fill | Dark Basemap Stroke / Fill | Secondary Visual Cue (Never Color-Only) |
|---|---|---|---|
| **Active Project Corridor / Point** | `#FF5B00` (INFRAOS Orange) | `#FF9A62` (Warm Amber-Orange) | Solid line / crisp 2px white/slate halo |
| **Work Request Corridor** | `#1D4ED8` (Civic Blue) | `#60A5FA` (Sky Blue) | Dashed stroke (`[4, 2]`) + category badge |
| **Detected Conflict Overlap** | `#8C1F28` (Maroon Danger) | `#F87171` (Coral Danger) | Double-stroke highlight + warning icon in legend |
| **Completed / Verified Asset** | `#166B30` (Civic Green) | `#4ADE80` (Emerald) | Solid thin stroke + checkmark in inspector |
| **Hovered Feature** | +1.5px stroke width + `HoverCard` tooltip | +1.5px stroke width + `HoverCard` tooltip | Pointer cursor; does not hijack current selection |
| **Selected Feature** | High-contrast outer halo (`3px`) | High-contrast outer halo (`3px`) | Synchronized with `FeatureDrawer` / `BottomSheet` |

## 2. Interaction & State Rules
- **Selection vs. Hover:** Hovering displays lightweight `HoverCard`; clicking locks `Selection` (with `OverlapChooser` when multiple features intersect) and opens `FeatureDrawer`.
- **Camera Stability:** Closing `FeatureDrawer` never resets camera center or zoom.
- **Capped Coverage Honesty:** When viewport results hit API caps, display explicit `DataHealth` / coverage badge; never imply full national coverage.
- **Keyboard & Mobile Accessibility:** `SearchBox` + `CommandPalette` (`Ctrl+K`) provide keyboard-accessible record selection; mobile `390px`/`320px` provides `BottomSheet` snap points + list fallback.
