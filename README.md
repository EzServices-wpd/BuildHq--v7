
# BuildHq 0.7.4 — Full Merge

**Everything from automations through 2026-08-17, fully wired.**

## What's included

- **Closet designer** — parametric 3D, drag shelves/uprights, joints, nesting, install modes, window framing BOM
- **Forge (Material Universe)** — real-product catalog, freehand place/drag, prompt → design, dream chips
- **StructureGraph + latticeTower** — true-scale lattice / Eiffel Tower prompts → discrete catalog instances
- **Universal Help Me Build** — any Forge canvas (prompt or freehand) gets feasibility, cut list, BOM, role-ordered assembly steps
- **Automation type fixes** from Clean---BuildHQ 0.7.3 (installMode/wallType, forgeInstances defaults, joints)
- **experimental/** — night-build StructureGraph report (richer graph-native types; reference only, not required for UI)

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000 → /workspace

## Deploy (new empty repo)

1. Create a **new empty** GitHub repository (no README, no .gitignore).
2. Upload **all files from this package to the repo ROOT** (package.json must sit at root).
3. Vercel → Import Project → select the repo → Framework: Next.js → Root Directory: leave blank → Deploy.
4. Disable SSO / Deployment Protection if you want public access.

## Version

0.7.4 — Clean 0.7.3 base + 0.7.2 advanced engines fully wired into `src/`.
