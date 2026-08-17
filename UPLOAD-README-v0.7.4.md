# BuildHq COMPLETE v0.7.4

## What this is

Single clean tree that merges **every automation deliverable through 2026-08-17**:

| Source | What it contributed |
|--------|---------------------|
| Clean---BuildHQ 0.7.3 | Type-safe base, installMode/wallType defaults, joints/templates fixes, experimental/ night-build sources |
| Local 0.7.2 COMPLETE | StructureGraph, latticeTower, Universal Help Me Build (forgeReport), Eiffel/lattice prompt path, lastNotes UI, Build plan wiring |
| This merge | All of the above under one root, version 0.7.4, engines live under `src/lib/forge/` and wired into Help Me Build |

## Upload steps (new empty GitHub + Vercel)

1. Unzip this package. Confirm `package.json` is at the top level.
2. GitHub → **New repository** (empty — no README, no license, no .gitignore).
3. Upload **every file and folder** to the **repo root** (or `git push` the whole tree).
4. Vercel → Add New Project → Import that repo.
   - Framework Preset: **Next.js**
   - Root Directory: **leave empty**
   - Build Command: `next build` (default)
5. Deploy. Wait for READY.
6. Optional: Project Settings → Deployment Protection → disable for public preview.

## Do NOT

- Do not nest this inside another folder (package.json must be at GitHub root).
- Do not mix with old messy repos (BuildHQ1, buildhq-app duplicates). Use a brand-new empty repo.
- Do not delete `experimental/` — it is excluded from the runtime build and does not cause errors.

## Quick smoke test after deploy

1. Open `/workspace`
2. Switch to Forge / Prompt mode
3. Try: `3 foot Eiffel Tower from popsicle sticks` → Generate
4. Hit **Build plan** / Help Me Build → you should see cut list + BOM + steps for the lattice
