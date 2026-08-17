# Experimental / Night-build sources (not live in the UI yet)

These files are the 2-day automation work (mm-based StructureGraph, Universal Help Me Build report, etc.).

They are kept here so nothing is lost. They are **excluded from the Next.js build** so the app still runs.

## Contents
- `structure/` — mm StructureGraph, latticeTower, graphToInstances
- `forge/forgeReport.ts` — Universal Help Me Build (cut list, joins, BOM, role-ordered steps)
- `catalog/materials.ts` — material profiles used by the report
- `types/structure.ts` — types for the above
- `smoke-test.ts` — standalone smoke test entry

## How they will be used later
Port into the live inches + catalog system under `forge/` and `src/lib/forge/`, then wire into Help Me Build UI.

Do not import these from `src/` until the port is done.
