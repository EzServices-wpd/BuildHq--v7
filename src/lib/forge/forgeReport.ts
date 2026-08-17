/**
 * Universal Help Me Build — Forge path.
 * Any canvas with forgeInstances gets a real report for THAT structure:
 * feasibility, linear cut list, BOM (packs + joins), ordered assembly steps.
 */

import type {
  AssemblyStep,
  BomItem,
  BuildReport,
  CutListItem,
  DesignJson,
  ForgeInstance,
} from "@/types/project";
import { getCatalogItem } from "./catalog";
import { buildForgeBom } from "./bom";
import { toPrimitive } from "./geometry";

function roleOf(inst: ForgeInstance & { role?: string }): string {
  return (inst as { role?: string }).role ?? "member";
}

function groupByRole(instances: ForgeInstance[]) {
  const map = new Map<string, ForgeInstance[]>();
  for (const inst of instances) {
    const r = roleOf(inst);
    const list = map.get(r) ?? [];
    list.push(inst);
    map.set(r, list);
  }
  return map;
}

function forgeFeasibility(
  instances: ForgeInstance[],
  primaryId: string | null
): BuildReport["feasibility"] {
  const issues: BuildReport["feasibility"]["issues"] = [];

  if (instances.length === 0) {
    return {
      status: "critical",
      summary: "No Forge pieces on the canvas — generate or place a structure first.",
      issues: [
        {
          severity: "critical",
          message: "Empty structure",
          suggestion:
            "Use Prompt (e.g. “3 foot Eiffel Tower from popsicle sticks”) or freehand place pieces.",
        },
      ],
    };
  }

  if (instances.length > 400) {
    issues.push({
      severity: "warning",
      message: `${instances.length} pieces — complex build`,
      suggestion:
        "Work bay-by-bay. Dry-fit each level before glue. Consider a shorter height for a first build.",
    });
  }

  const primary = primaryId ? getCatalogItem(primaryId) : null;
  const join =
    (primary?.preferredJoins && primary.preferredJoins[0]) || "glue";

  if (join === "glue") {
    issues.push({
      severity: "info",
      message: "Primary join method: glue",
      suggestion:
        "Use wood glue or multi-purpose craft glue. Clamp or hold 30–60s per joint. Full cure overnight before handling roughly.",
    });
  } else if (join === "tape") {
    issues.push({
      severity: "info",
      message: "Primary join method: tape",
      suggestion: "Prefer structural tape or overlapping wraps. Reinforce critical nodes with glue if possible.",
    });
  } else if (join === "solvent") {
    issues.push({
      severity: "info",
      message: "Primary join method: solvent cement",
      suggestion: "PVC cement is permanent — dry-fit everything first.",
    });
  }

  const ys = instances.map((i) => i.position.y);
  const height = Math.max(...ys) - Math.min(...ys);
  if (height > 48) {
    issues.push({
      severity: "warning",
      message: `Tall structure (~${height.toFixed(0)}" span)`,
      suggestion:
        "Build on a flat surface. Consider a wider base or temporary props while glue sets.",
    });
  }

  const cutCount = instances.filter((i) => i.cutLength != null).length;
  if (cutCount > 0) {
    issues.push({
      severity: "info",
      message: `${cutCount} pieces use custom cut lengths`,
      suggestion: "Mark cut lengths on stock before cutting. One wrong cut wastes a whole stick.",
    });
  }

  const status =
    issues.some((i) => i.severity === "critical")
      ? "critical"
      : issues.some((i) => i.severity === "warning")
        ? "warnings"
        : "ok";

  const matName = primary?.name ?? "selected material";
  return {
    status,
    summary:
      status === "ok"
        ? `Ready to build · ${instances.length} pieces · ${matName}`
        : status === "warnings"
          ? `Buildable with care · ${instances.length} pieces · ${matName}`
          : `Cannot build yet · fix issues above`,
    issues,
  };
}

/** Linear cut list — one row per distinct cut length per material */
function forgeCutList(instances: ForgeInstance[]): CutListItem[] {
  const key = (catalogId: string, len: number) =>
    `${catalogId}::${Math.round(len * 100) / 100}`;

  const groups = new Map<
    string,
    { catalogId: string; length: number; count: number }
  >();

  for (const inst of instances) {
    const item = getCatalogItem(inst.catalogId);
    if (!item) continue;
    const stock = item.dims.length ?? toPrimitive(item).length;
    const len = inst.cutLength ?? stock;
    const k = key(inst.catalogId, len);
    const g = groups.get(k) ?? {
      catalogId: inst.catalogId,
      length: len,
      count: 0,
    };
    g.count += 1;
    groups.set(k, g);
  }

  const rows: CutListItem[] = [];
  let idx = 1;
  for (const g of groups.values()) {
    const item = getCatalogItem(g.catalogId);
    if (!item) continue;
    const prim = toPrimitive(item, g.length);
    const stock = item.dims.length ?? prim.length;
    const isCut = Math.abs(g.length - stock) > 0.05;
    rows.push({
      partId: `forge-cut-${idx++}`,
      name: isCut
        ? `${item.name} @ ${g.length.toFixed(2)}"`
        : `${item.name} (full stock)`,
      quantity: g.count,
      lengthIn: Math.max(0.1, g.length),
      widthIn: Math.max(0.05, prim.width || prim.radius || 0.5),
      thicknessIn: Math.max(0.05, prim.height || prim.radius || 0.1),
      material: "solid_pine", // schema requires MaterialType; label is in name
      grainDirection: "length",
      notes: isCut
        ? `Cut from ${stock}" stock · ${item.formFactor}`
        : `Use full ${stock}" piece · ${item.formFactor}`,
    });
  }

  return rows.sort((a, b) => b.lengthIn - a.lengthIn);
}

function forgeBomItems(
  instances: ForgeInstance[],
  primaryId: string | null
): BomItem[] {
  const forge = buildForgeBom(instances, primaryId);
  const items: BomItem[] = forge.lines.map((line) => ({
    name: line.name,
    quantity: Math.max(1, line.packsNeeded),
    unit: line.unitsPerPack > 1 ? "packs" : "ea",
    materialHint: line.catalogId,
    searchTerms: line.searchQuery ? [line.searchQuery] : undefined,
    estimatedSize:
      line.cutLengths.length > 0
        ? `cuts: ${line.cutLengths
            .slice(0, 6)
            .map((c) => `${c}"`)
            .join(", ")}`
        : undefined,
    notes:
      line.notes ||
      `${line.quantityPieces} pieces · ${line.unitsPerPack}/pack`,
  }));

  // Join supplies
  const primary = primaryId ? getCatalogItem(primaryId) : null;
  const join =
    (primary?.preferredJoins && primary.preferredJoins[0]) || "glue";
  if (instances.length > 0) {
    if (join === "glue") {
      items.push({
        name: "Wood / craft glue",
        quantity: 1,
        unit: "bottle",
        searchTerms: ["wood glue craft", "Titebond"],
        notes: "For node joints and splices",
      });
    } else if (join === "tape") {
      items.push({
        name: "Structural / packing tape",
        quantity: 1,
        unit: "roll",
        searchTerms: ["packing tape heavy duty"],
      });
    } else if (join === "solvent") {
      items.push({
        name: "PVC cement + primer",
        quantity: 1,
        unit: "set",
        searchTerms: ["PVC cement primer"],
      });
    } else if (join === "cable_tie") {
      items.push({
        name: "Cable ties",
        quantity: Math.ceil(instances.length / 4),
        unit: "ea",
        searchTerms: ["zip ties assortment"],
      });
    }
  }

  return items;
}

function forgeInstructions(
  instances: ForgeInstance[],
  primaryId: string | null
): AssemblyStep[] {
  const primary = primaryId ? getCatalogItem(primaryId) : null;
  const mat = primary?.name ?? "pieces";
  const join =
    (primary?.preferredJoins && primary.preferredJoins[0]) || "glue";
  const byRole = groupByRole(instances);
  const steps: AssemblyStep[] = [];
  let n = 1;

  steps.push({
    step: n++,
    title: "Lay out and mark",
    description: `Print or view the cut list. Group ${mat} by length. Mark each cut on the stock before you start.`,
    tips: "A fine pencil mark and a stop block keep lengths consistent.",
    diagram: "layout",
  });

  const cutOnes = instances.filter((i) => i.cutLength != null);
  if (cutOnes.length > 0) {
    steps.push({
      step: n++,
      title: "Cut stock to length",
      description: `Make ${cutOnes.length} custom cuts per the cut list. Keep full-length pieces separate.`,
      tips: "Cut the longest pieces first so offcuts can feed shorter cuts when possible.",
      diagram: "generic",
    });
  }

  const order: { role: string; title: string; tip: string }[] = [
    {
      role: "base",
      title: "Assemble the base ring",
      tip: "Square the base on a flat table — everything above inherits this alignment.",
    },
    {
      role: "leg",
      title: "Raise the legs (bay by bay)",
      tip: "Work one level at a time. Let glue tack before adding the next bay.",
    },
    {
      role: "ring",
      title: "Install horizontal rings",
      tip: "Rings lock leg spacing. Check diagonal measurements for square.",
    },
    {
      role: "brace",
      title: "Add X-bracing / diagonals",
      tip: "Braces take shear. Seat both ends fully before the joint sets.",
    },
    {
      role: "rail",
      title: "Platform / cross rails",
      tip: "These stabilize mid-height — useful while you climb to the tip.",
    },
    {
      role: "splice",
      title: "Reinforce splices",
      tip: "Overlap splices with glue on both faces; optional sister stick for critical legs.",
    },
    {
      role: "tip",
      title: "Finish the tip / finial",
      tip: "Light pressure only — the tip is decorative and easy to snap.",
    },
  ];

  for (const o of order) {
    const group = byRole.get(o.role);
    if (!group || group.length === 0) continue;
    steps.push({
      step: n++,
      title: o.title,
      description: `Place and ${join} ${group.length} ${o.role} member(s). Match the 3D model positions as closely as you can.`,
      partsUsed: group.slice(0, 8).map((g) => g.id),
      tips: o.tip,
      diagram: o.role === "leg" ? "uprights" : "fasteners",
    });
  }

  // If graph roles never arrived, sequence by height bands
  const onlyMember =
    byRole.size <= 1 && (byRole.has("member") || byRole.size === 0);
  if (onlyMember && instances.length > 0) {
    const sorted = [...instances].sort((a, b) => a.position.y - b.position.y);
    const bands = 4;
    const bandSize = Math.ceil(sorted.length / bands);
    const titles = [
      "Build the base layer",
      "Add the lower structure",
      "Add the upper structure",
      "Finish the top",
    ];
    for (let b = 0; b < bands; b++) {
      const slice = sorted.slice(b * bandSize, (b + 1) * bandSize);
      if (!slice.length) continue;
      steps.push({
        step: n++,
        title: titles[b] ?? `Layer ${b + 1}`,
        description: `Place and ${join} ${slice.length} piece(s) in this height band, matching the 3D model.`,
        tips: b === 0 ? "Keep the base square and flat." : "Dry-fit before glue.",
        diagram: b === 0 ? "layout" : "generic",
      });
    }
  }

  // Catch-all for uncategorized members
  const known = new Set(order.map((o) => o.role));
  let other = 0;
  for (const [role, group] of byRole) {
    if (known.has(role)) continue;
    other += group.length;
  }
  if (other > 0) {
    steps.push({
      step: n++,
      title: "Place remaining members",
      description: `Add ${other} remaining piece(s) using the 3D model as reference. Prefer ${join} at every node.`,
      diagram: "generic",
    });
  }

  steps.push({
    step: n++,
    title: "Cure and check",
    description: `Let ${join} joints cure fully before moving the model. Sight down the legs for twist; adjust gently while still green if needed.`,
    tips: "Overnight cure for glue. Photo the model against a ruler to verify scale.",
    diagram: "finish",
  });

  return steps.map((s, i) => ({ ...s, step: i + 1 }));
}

/**
 * Full BuildReport for the current Forge canvas.
 */
export function buildForgeReport(design: DesignJson): BuildReport {
  const instances = design.forgeInstances ?? [];
  const primaryId = design.forge?.primaryMaterialId ?? null;

  return {
    feasibility: forgeFeasibility(instances, primaryId),
    cutList: forgeCutList(instances),
    bom: forgeBomItems(instances, primaryId),
    instructions: forgeInstructions(instances, primaryId),
    generatedAt: new Date().toISOString(),
  };
}

/** True when Help Me Build should use the Forge engine */
export function isForgeDesign(design: DesignJson): boolean {
  const mode = design.forge?.mode;
  const hasInstances = (design.forgeInstances?.length ?? 0) > 0;
  return hasInstances || mode === "freehand" || mode === "prompt";
}
